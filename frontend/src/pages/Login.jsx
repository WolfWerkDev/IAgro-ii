import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { mensajeDeError } from '../api/client.js';
import {
  Campo,
  ErrorBox,
  Logo,
  botonPrimario,
  botonSecundario,
} from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const DEMOS = [
  {
    etiqueta: 'Entrar como agricultor',
    email: 'agricultor@iagro.co',
    password: 'Demo123!',
  },
  {
    etiqueta: 'Entrar como administrador',
    email: 'admin@iagro.co',
    password: 'Admin123!',
  },
];

export default function Login() {
  const { estado, iniciarSesion } = useAuth();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const destino = ubicacion.state?.desde?.pathname ?? '/';
  if (estado === 'autenticado') return <Navigate to={destino} replace />;

  const entrar = async (correo, clave) => {
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(correo, clave);
      navegar(destino, { replace: true });
    } catch (e) {
      setError(mensajeDeError(e));
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-green-50 to-stone-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Logo className="text-2xl" />
          <p className="mt-2 text-stone-600">
            Asesoría agrícola personalizada con los datos de tu finca
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="mb-4 text-xl font-bold">Iniciar sesión</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              entrar(email, password);
            }}
            className="space-y-4"
          >
            <Campo
              id="email"
              etiqueta="Correo electrónico"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Campo
              id="password"
              etiqueta="Contraseña"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <ErrorBox mensaje={error} />}
            <button
              type="submit"
              className={`${botonPrimario} w-full`}
              disabled={enviando}
            >
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-stone-600">
            ¿No tienes cuenta?{' '}
            <Link to="/registro" className="font-medium text-green-800 underline">
              Regístrate
            </Link>
          </p>
        </div>

        <div className="mt-4 rounded-xl border border-stone-200 bg-white/70 p-4">
          <p className="mb-2 text-sm font-medium text-stone-700">
            Usuarios de demostración
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {DEMOS.map((d) => (
              <button
                key={d.email}
                type="button"
                disabled={enviando}
                className={`${botonSecundario} flex-1 text-sm`}
                onClick={() => entrar(d.email, d.password)}
              >
                {d.etiqueta}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
