import { useState } from 'react';
import { detallesDeError, mensajeDeError } from '../api/client.js';
import { Campo, ErrorBox, botonPrimario, botonSecundario } from './ui.jsx';

/** Formulario controlado para crear o editar una finca (useState por campo). */
export default function FincaForm({
  inicial,
  textoBoton = 'Guardar',
  onGuardar,
  onCancelar,
}) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [ubicacion, setUbicacion] = useState(inicial?.ubicacion ?? '');
  const [hectareas, setHectareas] = useState(inicial?.hectareas ?? '');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);
    try {
      await onGuardar({ nombre, ubicacion, hectareas: Number(hectareas) });
    } catch (err) {
      const detalles = detallesDeError(err);
      setErrores(detalles);
      if (!Object.keys(detalles).length) setErrorGeneral(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo
          id="finca-nombre"
          etiqueta="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
          required
        />
        <Campo
          id="finca-ubicacion"
          etiqueta="Ubicación"
          value={ubicacion}
          onChange={(e) => setUbicacion(e.target.value)}
          error={errores.ubicacion}
          placeholder="Municipio, departamento"
          required
        />
        <Campo
          id="finca-hectareas"
          etiqueta="Hectáreas"
          type="number"
          step="0.1"
          min="0"
          value={hectareas}
          onChange={(e) => setHectareas(e.target.value)}
          error={errores.hectareas}
          required
        />
      </div>
      {errorGeneral && <ErrorBox mensaje={errorGeneral} />}
      <div className="flex gap-2">
        <button type="submit" className={botonPrimario} disabled={enviando}>
          {enviando ? 'Guardando…' : textoBoton}
        </button>
        {onCancelar && (
          <button type="button" className={botonSecundario} onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
