import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { detallesDeError, mensajeDeError } from '../api/client.js';
import {
  actualizarFinca,
  crearCultivo,
  eliminarCultivo,
  obtenerFinca,
} from '../api/services.js';
import FincaForm from '../components/FincaForm.jsx';
import {
  Campo,
  Card,
  ErrorBox,
  PageHeader,
  Spinner,
  botonPrimario,
  botonSecundario,
} from '../components/ui.jsx';
import { useFinca } from '../context/FincaContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { fmtFechaLarga, hoyISO } from '../lib/format.js';

function FormCultivo({ fincaId, onCreado }) {
  const [valores, setValores] = useState({
    nombre: '',
    variedad: '',
    fechaSiembra: hoyISO(),
  });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);
    try {
      await crearCultivo(fincaId, valores);
      setValores({ nombre: '', variedad: '', fechaSiembra: hoyISO() });
      onCreado();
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
          id="cultivo-nombre"
          etiqueta="Cultivo"
          value={valores.nombre}
          onChange={cambiar('nombre')}
          error={errores.nombre}
          placeholder="Ej. Papa"
        />
        <Campo
          id="cultivo-variedad"
          etiqueta="Variedad (opcional)"
          value={valores.variedad}
          onChange={cambiar('variedad')}
        />
        <Campo
          id="cultivo-fecha"
          etiqueta="Fecha de siembra"
          type="date"
          value={valores.fechaSiembra}
          onChange={cambiar('fechaSiembra')}
          error={errores.fechaSiembra}
        />
      </div>
      {errorGeneral && <ErrorBox mensaje={errorGeneral} />}
      <button type="submit" className={botonPrimario} disabled={enviando}>
        {enviando ? 'Agregando…' : 'Agregar cultivo'}
      </button>
    </form>
  );
}

export default function FincaDetalle() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { recargar: recargarFincas, seleccionar } = useFinca();
  const {
    datos: finca,
    cargando,
    error,
    recargar,
  } = useFetch((s) => obtenerFinca(id, s), [id]);
  const [editando, setEditando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  const refrescar = () => {
    recargar();
    recargarFincas();
  };

  const guardar = async (valores) => {
    await actualizarFinca(id, valores);
    setEditando(false);
    refrescar();
  };

  const quitarCultivo = async (cultivoId) => {
    setErrorAccion(null);
    try {
      await eliminarCultivo(id, cultivoId);
      refrescar();
    } catch (e) {
      setErrorAccion(mensajeDeError(e));
    }
  };

  if (cargando && !finca) return <Spinner />;
  if (error) {
    return (
      <>
        <ErrorBox mensaje={error} />
        <Link
          to="/fincas"
          className="mt-4 inline-block font-medium text-green-800 underline"
        >
          ← Volver a mis fincas
        </Link>
      </>
    );
  }
  if (!finca) return null;

  return (
    <>
      <Link
        to="/fincas"
        className="mb-2 inline-block text-sm font-medium text-green-800 underline"
      >
        ← Mis fincas
      </Link>
      <PageHeader titulo={finca.nombre}>
        <div className="flex gap-2">
          <button
            type="button"
            className={botonSecundario}
            onClick={() => {
              seleccionar(finca.id);
              navegar('/');
            }}
          >
            Ver en el panel
          </button>
          {!editando && (
            <button
              type="button"
              className={botonPrimario}
              onClick={() => setEditando(true)}
            >
              Editar datos
            </button>
          )}
        </div>
      </PageHeader>

      <Card className="mb-6">
        {editando ? (
          <FincaForm
            inicial={finca}
            textoBoton="Guardar cambios"
            onGuardar={guardar}
            onCancelar={() => setEditando(false)}
          />
        ) : (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-stone-600">Ubicación</dt>
              <dd className="font-medium">{finca.ubicacion}</dd>
            </div>
            <div>
              <dt className="text-sm text-stone-600">Extensión</dt>
              <dd className="font-medium">{finca.hectareas} hectáreas</dd>
            </div>
            <div>
              <dt className="text-sm text-stone-600">Cultivos</dt>
              <dd className="font-medium">{finca.cultivos.length}</dd>
            </div>
          </dl>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Cultivos de la finca</h2>
        {errorAccion && (
          <div className="mb-3">
            <ErrorBox mensaje={errorAccion} />
          </div>
        )}
        {finca.cultivos.length === 0 ? (
          <p className="mb-4 text-stone-600">
            Todavía no has registrado cultivos en esta finca.
          </p>
        ) : (
          <div className="mb-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-stone-600">
                  <th scope="col" className="py-2 pr-4">
                    Cultivo
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Variedad
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Siembra
                  </th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {finca.cultivos.map((c) => (
                  <tr key={c.id} className="border-b border-stone-100">
                    <td className="py-2 pr-4 font-medium">{c.nombre}</td>
                    <td className="py-2 pr-4">{c.variedad || '—'}</td>
                    <td className="py-2 pr-4">
                      {fmtFechaLarga(`${c.fechaSiembra}T12:00:00-05:00`)}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="rounded px-2 py-1 font-medium text-red-700 hover:bg-red-50"
                        onClick={() => quitarCultivo(c.id)}
                        aria-label={`Eliminar cultivo ${c.nombre}`}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3 className="mb-3 font-semibold">Agregar cultivo</h3>
        <FormCultivo fincaId={id} onCreado={refrescar} />
      </Card>
    </>
  );
}
