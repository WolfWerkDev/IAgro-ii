import { useEffect, useReducer, useRef, useState } from 'react';
import { mensajeDeError } from '../api/client.js';
import { enviarConsulta, obtenerHistorial } from '../api/services.js';
import { EmptyState, ErrorBox, PageHeader, botonPrimario } from '../components/ui.jsx';
import { useFinca } from '../context/FincaContext.jsx';
import { fmtFechaHora } from '../lib/format.js';
import { chatReducer, estadoInicialChat } from './chatReducer.js';

const SUGERENCIAS = [
  '¿Debo regar hoy?',
  '¿Cómo está la temperatura?',
  '¿Hay riesgo de hongos?',
  '¿Cuándo fertilizar?',
];

export default function Asistente() {
  const { fincaActual } = useFinca();
  const [estado, dispatch] = useReducer(chatReducer, estadoInicialChat);
  const [texto, setTexto] = useState('');
  const finDeLista = useRef(null);
  const fincaId = fincaActual?.id;

  // Al cambiar de finca se recarga su historial de conversación.
  useEffect(() => {
    if (!fincaId) return undefined;
    dispatch({ type: 'REINICIAR' });
    const controlador = new AbortController();
    obtenerHistorial(fincaId, controlador.signal)
      .then((mensajes) => dispatch({ type: 'HISTORIAL_CARGADO', mensajes }))
      .catch(
        (e) =>
          !controlador.signal.aborted &&
          dispatch({ type: 'FALLO', error: mensajeDeError(e) }),
      );
    return () => controlador.abort();
  }, [fincaId]);

  // Desplaza la conversación al último mensaje.
  useEffect(() => {
    finDeLista.current?.scrollIntoView?.({ block: 'end' });
  }, [estado.mensajes.length, estado.enviando]);

  const enviar = async (contenido) => {
    const limpio = contenido.trim();
    if (!limpio || estado.enviando) return;
    setTexto('');
    dispatch({ type: 'ENVIANDO', texto: limpio });
    try {
      dispatch({
        type: 'RESPUESTA_RECIBIDA',
        respuesta: await enviarConsulta(fincaId, limpio),
      });
    } catch (e) {
      dispatch({ type: 'FALLO', error: mensajeDeError(e) });
    }
  };

  if (!fincaActual)
    return (
      <EmptyState
        titulo="Selecciona o crea una finca"
        accion={{ to: '/fincas', texto: 'Ir a mis fincas' }}
      >
        El asistente responde con los datos de la finca seleccionada.
      </EmptyState>
    );

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <PageHeader titulo="Asistente IA">
        <p className="text-sm text-stone-600">
          Finca: <strong>{fincaActual.nombre}</strong>
          {estado.restantes != null && ` · te quedan ${estado.restantes} consultas hoy`}
        </p>
      </PageHeader>

      <p className="mb-3 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
        <span aria-hidden="true">ℹ </span>Es una orientación basada en las lecturas de tu
        finca, no una sentencia. En decisiones de alto impacto consulta a un especialista.
      </p>

      <div
        className="flex h-[26rem] flex-col overflow-y-auto rounded-xl border border-stone-200 bg-white p-4"
        role="log"
        aria-live="polite"
        aria-label="Conversación con el asistente"
      >
        {estado.mensajes.length === 0 && !estado.enviando && (
          <p className="m-auto max-w-sm text-center text-stone-500">
            Pregúntame sobre riego, temperatura, plagas o fertilización de{' '}
            {fincaActual.nombre}.
          </p>
        )}
        <ul className="space-y-3">
          {estado.mensajes.map((m) => (
            <li
              key={m.id}
              className={`flex ${m.autor === 'usuario' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.autor === 'usuario' ? 'bg-green-700 text-white' : 'bg-stone-100'}`}
              >
                <p className="whitespace-pre-wrap">{m.texto}</p>
                <p
                  className={`mt-1 text-xs ${m.autor === 'usuario' ? 'text-green-100' : 'text-stone-500'}`}
                >
                  {m.autor === 'usuario' ? 'Tú' : 'Asistente'} · {fmtFechaHora(m.fecha)}
                </p>
              </div>
            </li>
          ))}
          {estado.enviando && (
            <li className="flex justify-start">
              <div className="rounded-2xl bg-stone-100 px-4 py-2.5 text-stone-600">
                Analizando las lecturas…
              </div>
            </li>
          )}
        </ul>
        <div ref={finDeLista} />
      </div>

      {estado.error && (
        <div className="mt-3">
          <ErrorBox mensaje={estado.error} />
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Preguntas sugeridas">
        {SUGERENCIAS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={estado.enviando}
            onClick={() => enviar(s)}
            className="rounded-full border border-stone-300 bg-white px-3 py-1 text-sm hover:bg-stone-100 disabled:opacity-60"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
        className="mt-3 flex gap-2"
      >
        <label htmlFor="mensaje" className="sr-only">
          Escribe tu pregunta
        </label>
        <input
          id="mensaje"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={500}
          placeholder="Escribe tu pregunta…"
          className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 shadow-sm"
        />
        <button
          type="submit"
          className={botonPrimario}
          disabled={estado.enviando || !texto.trim()}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
