import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import { AuthContext } from '../context/AuthContext.jsx';
import Login from '../pages/Login.jsx';

const conSesion = (valor, ui, ruta = '/privada') =>
  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/login" element={<p>Pantalla de login</p>} />
          <Route path="/privada" element={ui} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

describe('<ProtectedRoute />', () => {
  it('redirige a /login cuando no hay sesión', () => {
    conSesion(
      { estado: 'anonimo', usuario: null },
      <ProtectedRoute>
        <p>Secreto</p>
      </ProtectedRoute>,
    );
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(screen.queryByText('Secreto')).not.toBeInTheDocument();
  });

  it('muestra el contenido a un usuario autenticado', () => {
    conSesion(
      { estado: 'autenticado', usuario: { rol: 'AGRICULTOR' } },
      <ProtectedRoute>
        <p>Secreto</p>
      </ProtectedRoute>,
    );
    expect(screen.getByText('Secreto')).toBeInTheDocument();
  });

  it('niega el acceso si el rol no está permitido', () => {
    conSesion(
      { estado: 'autenticado', usuario: { rol: 'AGRICULTOR' } },
      <ProtectedRoute roles={['ADMIN']}>
        <p>Panel admin</p>
      </ProtectedRoute>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Acceso denegado');
    expect(screen.queryByText('Panel admin')).not.toBeInTheDocument();
  });

  it('permite el acceso al rol correcto', () => {
    conSesion(
      { estado: 'autenticado', usuario: { rol: 'ADMIN' } },
      <ProtectedRoute roles={['ADMIN']}>
        <p>Panel admin</p>
      </ProtectedRoute>,
    );
    expect(screen.getByText('Panel admin')).toBeInTheDocument();
  });
});

describe('<Login />', () => {
  let iniciarSesion;
  beforeEach(() => {
    iniciarSesion = vi.fn();
  });

  const renderLogin = () =>
    render(
      <AuthContext.Provider value={{ estado: 'anonimo', usuario: null, iniciarSesion }}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<p>Inicio</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

  it('envía las credenciales y navega al inicio', async () => {
    iniciarSesion.mockResolvedValue();
    renderLogin();
    await userEvent.type(
      screen.getByLabelText('Correo electrónico'),
      'agricultor@iagro.co',
    );
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Demo123!');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(iniciarSesion).toHaveBeenCalledWith('agricultor@iagro.co', 'Demo123!');
    expect(await screen.findByText('Inicio')).toBeInTheDocument();
  });

  it('muestra el mensaje de error del servidor si las credenciales son incorrectas', async () => {
    iniciarSesion.mockRejectedValue({
      response: { status: 401, data: { error: 'Correo o contraseña incorrectos' } },
    });
    renderLogin();
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'x@y.co');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Correo o contraseña incorrectos',
    );
  });
});
