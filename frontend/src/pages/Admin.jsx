import { useState } from 'react';
import { mensajeDeError } from '../api/client.js';
import {
  cambiarPlan,
  listarUsuarios,
  obtenerAuditoria,
  obtenerEstadisticas,
} from '../api/services.js';
import { Card, ErrorBox, PageHeader, Spinner } from '../components/ui.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { fmtFechaHora } from '../lib/format.js';

const PLANES = ['GRATUITO', 'BASICO', 'PRO'];
const ESTADISTICAS = [
  ['usuarios', 'Usuarios'],
  ['fincas', 'Fincas'],
  ['cultivos', 'Cultivos'],
  ['lecturas', 'Lecturas'],
  ['consultasIA', 'Consultas IA'],
];

export default function Admin() {
  const estadisticas = useFetch((s) => obtenerEstadisticas(s), []);
  const usuarios = useFetch((s) => listarUsuarios(s), []);
  const auditoria = useFetch((s) => obtenerAuditoria(s), []);
  const [errorAccion, setErrorAccion] = useState(null);

  const cambiar = async (id, plan) => {
    setErrorAccion(null);
    try {
      await cambiarPlan(id, plan);
      usuarios.recargar();
      auditoria.recargar();
    } catch (e) {
      setErrorAccion(mensajeDeError(e));
    }
  };

  return (
    <>
      <PageHeader titulo="Administración" />

      <section aria-labelledby="t-estadisticas" className="mb-8">
        <h2 id="t-estadisticas" className="mb-3 text-lg font-semibold">
          Estadísticas generales
        </h2>
        {estadisticas.error && (
          <ErrorBox mensaje={estadisticas.error} onReintentar={estadisticas.recargar} />
        )}
        {estadisticas.cargando && !estadisticas.datos && <Spinner />}
        {estadisticas.datos && (
          <dl className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {ESTADISTICAS.map(([clave, etiqueta]) => (
              <Card key={clave}>
                <dt className="text-sm text-stone-600">{etiqueta}</dt>
                <dd className="text-3xl font-bold tabular-nums">
                  {estadisticas.datos[clave].toLocaleString('es-CO')}
                </dd>
              </Card>
            ))}
          </dl>
        )}
      </section>

      <section aria-labelledby="t-usuarios" className="mb-8">
        <h2 id="t-usuarios" className="mb-3 text-lg font-semibold">
          Usuarios y planes
        </h2>
        {errorAccion && (
          <div className="mb-3">
            <ErrorBox mensaje={errorAccion} />
          </div>
        )}
        {usuarios.error && (
          <ErrorBox mensaje={usuarios.error} onReintentar={usuarios.recargar} />
        )}
        {usuarios.datos && (
          <Card className="overflow-x-auto !p-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-700">
                <tr>
                  <th scope="col" className="px-4 py-2">
                    Usuario
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Rol
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Fincas
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Plan
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuarios.datos.map((u) => (
                  <tr key={u.id} className="border-t border-stone-100">
                    <td className="px-4 py-2">
                      <p className="font-medium">{u.nombre}</p>
                      <p className="text-stone-600">{u.email}</p>
                    </td>
                    <td className="px-4 py-2">
                      {u.rol === 'ADMIN' ? 'Administrador' : 'Agricultor'}
                    </td>
                    <td className="px-4 py-2 tabular-nums">{u.fincas}</td>
                    <td className="px-4 py-2">
                      <label className="sr-only" htmlFor={`plan-${u.id}`}>
                        Plan de {u.nombre}
                      </label>
                      <select
                        id={`plan-${u.id}`}
                        value={u.plan}
                        onChange={(e) => cambiar(u.id, e.target.value)}
                        className="rounded-lg border border-stone-300 bg-white px-2 py-1"
                      >
                        {PLANES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <section aria-labelledby="t-auditoria">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="t-auditoria" className="text-lg font-semibold">
            Registro de acciones
          </h2>
          <button
            type="button"
            onClick={auditoria.recargar}
            className="text-sm font-medium text-green-800 underline"
          >
            Actualizar
          </button>
        </div>
        {auditoria.error && (
          <ErrorBox mensaje={auditoria.error} onReintentar={auditoria.recargar} />
        )}
        {auditoria.datos && (
          <Card className="max-h-80 overflow-auto !p-0">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-stone-100 text-stone-700">
                <tr>
                  <th scope="col" className="px-4 py-2">
                    Fecha
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Usuario
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Acción
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody>
                {auditoria.datos.map((e) => (
                  <tr key={e.id} className="border-t border-stone-100">
                    <td className="whitespace-nowrap px-4 py-1.5">
                      {fmtFechaHora(e.fecha)}
                    </td>
                    <td className="px-4 py-1.5">{e.usuario}</td>
                    <td className="px-4 py-1.5 font-mono text-xs">{e.accion}</td>
                    <td className="px-4 py-1.5 text-stone-600">{e.detalle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </>
  );
}
