import { useState } from 'react';
import { Link } from 'react-router-dom';
import { mensajeDeError } from '../api/client.js';
import { crearFinca, eliminarFinca } from '../api/services.js';
import FincaForm from '../components/FincaForm.jsx';
import {
  Card,
  EmptyState,
  ErrorBox,
  PageHeader,
  Spinner,
  botonPrimario,
  botonSecundario,
} from '../components/ui.jsx';
import { useFinca } from '../context/FincaContext.jsx';

export default function Fincas() {
  const { fincas, fincaActual, seleccionar, cargando, error, recargar } = useFinca();
  const [creando, setCreando] = useState(false);
  const [confirmando, setConfirmando] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);

  const guardar = async (valores) => {
    const nueva = await crearFinca(valores);
    await recargar();
    seleccionar(nueva.id);
    setCreando(false);
  };

  const borrar = async (id) => {
    setErrorAccion(null);
    try {
      await eliminarFinca(id);
      setConfirmando(null);
      recargar();
    } catch (e) {
      setErrorAccion(mensajeDeError(e));
    }
  };

  return (
    <>
      <PageHeader titulo="Fincas y cultivos">
        {!creando && (
          <button
            type="button"
            className={botonPrimario}
            onClick={() => setCreando(true)}
          >
            + Nueva finca
          </button>
        )}
      </PageHeader>

      {creando && (
        <Card className="mb-6">
          <h2 className="mb-4 text-lg font-semibold">Nueva finca</h2>
          <FincaForm
            textoBoton="Crear finca"
            onGuardar={guardar}
            onCancelar={() => setCreando(false)}
          />
        </Card>
      )}

      {errorAccion && (
        <div className="mb-4">
          <ErrorBox mensaje={errorAccion} />
        </div>
      )}
      {cargando && !fincas.length && <Spinner />}
      {error && <ErrorBox mensaje={error} onReintentar={recargar} />}
      {!cargando && !error && !fincas.length && !creando && (
        <EmptyState titulo="Aún no tienes fincas">
          Crea tu primera finca para empezar a registrar cultivos y ver sus lecturas.
        </EmptyState>
      )}

      <ul className="grid gap-4 lg:grid-cols-2">
        {fincas.map((f) => (
          <li key={f.id}>
            <Card className={f.id === fincaActual?.id ? 'ring-2 ring-green-700' : ''}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{f.nombre}</h2>
                  <p className="text-sm text-stone-600">
                    {f.ubicacion} · {f.hectareas} ha
                  </p>
                </div>
                {f.id === fincaActual?.id && (
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-900">
                    Seleccionada
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2" aria-label="Cultivos">
                {f.cultivos.length === 0 && (
                  <span className="text-sm text-stone-500">Sin cultivos registrados</span>
                )}
                {f.cultivos.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full bg-stone-100 px-3 py-1 text-sm"
                  >
                    {c.nombre}
                    {c.variedad && (
                      <span className="text-stone-500"> · {c.variedad}</span>
                    )}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link to={`/fincas/${f.id}`} className={botonPrimario}>
                  Ver detalle
                </Link>
                {f.id !== fincaActual?.id && (
                  <button
                    type="button"
                    className={botonSecundario}
                    onClick={() => seleccionar(f.id)}
                  >
                    Usar en el panel
                  </button>
                )}
                {confirmando === f.id ? (
                  <span
                    className="flex items-center gap-2 text-sm"
                    role="group"
                    aria-label={`Confirmar eliminación de ${f.nombre}`}
                  >
                    ¿Eliminar con sus lecturas?
                    <button
                      type="button"
                      className="rounded-lg bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800"
                      onClick={() => borrar(f.id)}
                    >
                      Sí, eliminar
                    </button>
                    <button
                      type="button"
                      className={`${botonSecundario} !px-3 !py-1.5`}
                      onClick={() => setConfirmando(null)}
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                    onClick={() => setConfirmando(f.id)}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
