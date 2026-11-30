import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFinca } from '../context/FincaContext.jsx';
import { Logo, botonSecundario } from './ui.jsx';

const ENLACES = [
  { to: '/', etiqueta: 'Panel', icono: '▦', fin: true },
  { to: '/fincas', etiqueta: 'Fincas y cultivos', icono: '⌂' },
  { to: '/alertas', etiqueta: 'Alertas', icono: '⚠' },
  { to: '/asistente', etiqueta: 'Asistente IA', icono: '✦' },
  { to: '/perfil', etiqueta: 'Perfil y plan', icono: '☺' },
  { to: '/admin', etiqueta: 'Administración', icono: '⚙', soloAdmin: true },
];

const claseEnlace = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-green-700 text-white' : 'text-stone-700 hover:bg-stone-200'
  }`;

export default function Layout() {
  const { usuario, cerrarSesion } = useAuth();
  const { fincas, fincaActual, seleccionar } = useFinca();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const navegar = useNavigate();

  const salir = () => {
    cerrarSesion();
    navegar('/login');
  };

  const enlaces = ENLACES.filter((e) => !e.soloAdmin || usuario.rol === 'ADMIN');

  return (
    <div className="min-h-screen md:flex">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>

      {/* Barra lateral (escritorio) / menú desplegable (móvil) */}
      <aside className="border-b border-stone-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-5">
          <Logo className="text-lg" />
          <button
            type="button"
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm md:hidden"
            aria-expanded={menuAbierto}
            aria-controls="menu-principal"
            onClick={() => setMenuAbierto((v) => !v)}
          >
            {menuAbierto ? 'Cerrar' : 'Menú'}
          </button>
        </div>
        <nav
          id="menu-principal"
          aria-label="Principal"
          className={`${menuAbierto ? 'block' : 'hidden'} px-3 pb-4 md:block`}
        >
          <ul className="space-y-1">
            {enlaces.map((e) => (
              <li key={e.to}>
                <NavLink
                  to={e.to}
                  end={e.fin}
                  className={claseEnlace}
                  onClick={() => setMenuAbierto(false)}
                >
                  <span aria-hidden="true" className="w-5 text-center">
                    {e.icono}
                  </span>
                  {e.etiqueta}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 md:px-8">
          <div className="flex items-center gap-2">
            <label
              htmlFor="selector-finca"
              className="text-sm font-medium text-stone-600"
            >
              Finca
            </label>
            <select
              id="selector-finca"
              value={fincaActual?.id ?? ''}
              onChange={(e) => seleccionar(e.target.value)}
              disabled={!fincas.length}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm shadow-sm"
            >
              {!fincas.length && <option value="">Sin fincas</option>}
              {fincas.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-stone-600">
              {usuario.nombre} ·{' '}
              <span className="font-medium">
                {usuario.rol === 'ADMIN' ? 'Administrador' : 'Agricultor'}
              </span>
            </span>
            <button
              type="button"
              onClick={salir}
              className={`${botonSecundario} !px-3 !py-1.5 text-sm`}
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        <main id="contenido" className="flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
