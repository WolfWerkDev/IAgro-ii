import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { detallesDeError, mensajeDeError } from '../api/client.js';
import { Campo, ErrorBox, Logo, botonPrimario } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Registro() {
  const { estado, registrarse } = useAuth();
  const navegar = useNavigate();
  const [valores, setValores] = useState({ nombre: '', email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (estado === 'autenticado') return <Navigate to="/" replace />;

  const cambiar = (campo) => (e) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);
    try {
      await registrarse(valores.nombre, valores.email, valores.password);
      navegar('/', { replace: true });
    } catch (err) {
      const detalles = detallesDeError(err);
      setErrores(detalles);
      if (!Object.keys(detalles).length) setErrorGeneral(mensajeDeError(err));
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-green-50 to-stone-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Logo className="text-2xl" />
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="mb-4 text-xl font-bold">Crear cuenta de agricultor</h1>
          <form onSubmit={enviar} className="space-y-4" noValidate>
            <Campo
              id="nombre"
              etiqueta="Nombre completo"
              autoComplete="name"
              value={valores.nombre}
              onChange={cambiar('nombre')}
              error={errores.nombre}
              required
            />
            <Campo
              id="email"
              etiqueta="Correo electrónico"
              type="email"
              autoComplete="email"
              value={valores.email}
              onChange={cambiar('email')}
              error={errores.email}
              required
            />
            <Campo
              id="password"
              etiqueta="Contraseña (mínimo 8 caracteres)"
              type="password"
              autoComplete="new-password"
              value={valores.password}
              onChange={cambiar('password')}
              error={errores.password}
              required
            />
            {errorGeneral && <ErrorBox mensaje={errorGeneral} />}
            <button
              type="submit"
              className={`${botonPrimario} w-full`}
              disabled={enviando}
            >
              {enviando ? 'Creando cuenta…' : 'Registrarme'}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-stone-600">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-medium text-green-800 underline">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
