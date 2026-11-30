import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { Spinner } from './components/ui.jsx';
import { FincaProvider } from './context/FincaContext.jsx';
import Alertas from './pages/Alertas.jsx';
import Asistente from './pages/Asistente.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FincaDetalle from './pages/FincaDetalle.jsx';
import Fincas from './pages/Fincas.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Perfil from './pages/Perfil.jsx';
import Registro from './pages/Registro.jsx';

// Carga diferida: el panel de administración solo se descarga cuando un
// administrador lo visita.
const Admin = lazy(() => import('./pages/Admin.jsx'));

export default function App() {
  return (
    <Routes>
      {/* Rutas públicas */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      {/* Rutas privadas: comparten el layout y el contexto de fincas */}
      <Route
        element={
          <ProtectedRoute>
            <FincaProvider>
              <Layout />
            </FincaProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="fincas" element={<Fincas />} />
        <Route path="fincas/:id" element={<FincaDetalle />} />
        <Route path="alertas" element={<Alertas />} />
        <Route path="asistente" element={<Asistente />} />
        <Route path="perfil" element={<Perfil />} />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <Suspense fallback={<Spinner />}>
                <Admin />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
