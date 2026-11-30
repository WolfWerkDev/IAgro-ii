import { Badge, Card, PageHeader } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Debe coincidir con LIMITES_PLAN del backend (src/store.js).
const PLANES = [
  {
    clave: 'GRATUITO',
    nombre: 'Gratuito',
    consultas: 5,
    descripcion: 'Para conocer la plataforma.',
  },
  {
    clave: 'BASICO',
    nombre: 'Básico',
    consultas: 20,
    descripcion: 'Para el seguimiento diario de una finca.',
  },
  {
    clave: 'PRO',
    nombre: 'Pro',
    consultas: 100,
    descripcion: 'Para varias fincas y uso intensivo.',
  },
];

export default function Perfil() {
  const { usuario } = useAuth();
  return (
    <>
      <PageHeader titulo="Perfil y plan" />
      <Card className="mb-6">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-stone-600">Nombre</dt>
            <dd className="font-medium">{usuario.nombre}</dd>
          </div>
          <div>
            <dt className="text-sm text-stone-600">Correo</dt>
            <dd className="font-medium">{usuario.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-stone-600">Rol</dt>
            <dd className="font-medium">
              {usuario.rol === 'ADMIN' ? 'Administrador' : 'Agricultor'}
            </dd>
          </div>
        </dl>
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Planes de suscripción</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {PLANES.map((p) => {
          const actual = p.clave === usuario.plan;
          return (
            <li key={p.clave}>
              <Card className={`h-full ${actual ? 'ring-2 ring-green-700' : ''}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{p.nombre}</h3>
                  {actual && (
                    <Badge tono="ok" icono="✓">
                      Tu plan
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {p.consultas}{' '}
                  <span className="text-base font-medium text-stone-500">
                    consultas IA / día
                  </span>
                </p>
                <p className="mt-2 text-sm text-stone-600">{p.descripcion}</p>
              </Card>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-stone-600">
        El cambio de plan lo gestiona el administrador de la plataforma.
      </p>
    </>
  );
}
