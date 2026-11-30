import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './ui.jsx';

/**
 * Guardia de rutas. Sin sesión redirige a /login (recordando a dónde quería ir el
 * usuario); con `roles` además exige que el rol del usuario esté permitido
 * (criterio: "acceso denegado a rutas no autorizadas").
 */
export default function ProtectedRoute({ roles, children }) {
  const { estado, usuario } = useAuth();
  const ubicacion = useLocation();

  if (estado === 'cargando') return <Spinner texto="Verificando sesión…" />;
  if (estado === 'anonimo')
    return <Navigate to="/login" replace state={{ desde: ubicacion }} />;

  if (roles && !roles.includes(usuario.rol)) {
    return (
      <div
        role="alert"
        className="mx-auto mt-16 max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <p className="text-lg font-semibold text-red-900">Acceso denegado</p>
        <p className="mt-1 text-red-800">No tienes permisos para ver esta sección.</p>
      </div>
    );
  }
  return children ?? <Outlet />;
}
