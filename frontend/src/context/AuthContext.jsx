import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from 'react';
import { registrarManejadorSesionExpirada, tokenStorage } from '../api/client.js';
import * as servicios from '../api/services.js';
import { authReducer, estadoInicialAuth } from './authReducer.js';

// Context API: el valor se comparte con cualquier componente descendiente,
// sin pasar props de nivel en nivel.
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [estado, dispatch] = useReducer(authReducer, estadoInicialAuth);

  // Al cargar la app, si hay un token guardado se verifica con el backend.
  useEffect(() => {
    if (!tokenStorage.get()) {
      dispatch({ type: 'SESION_CERRADA' });
      return;
    }
    let activo = true;
    servicios
      .obtenerPerfil()
      .then((usuario) => activo && dispatch({ type: 'SESION_INICIADA', usuario }))
      .catch(() => {
        tokenStorage.clear();
        if (activo) dispatch({ type: 'SESION_CERRADA' });
      });
    return () => {
      activo = false;
    };
  }, []);

  const cerrarSesion = useCallback(() => {
    tokenStorage.clear();
    dispatch({ type: 'SESION_CERRADA' });
  }, []);

  // Si una petición recibe 401 (token vencido), el interceptor de Axios
  // llama a esta función.
  useEffect(() => {
    registrarManejadorSesionExpirada(cerrarSesion);
    return () => registrarManejadorSesionExpirada(null);
  }, [cerrarSesion]);

  const iniciarSesion = useCallback(async (email, password) => {
    const { token, usuario } = await servicios.login(email, password);
    tokenStorage.set(token);
    dispatch({ type: 'SESION_INICIADA', usuario });
  }, []);

  const registrarse = useCallback(async (nombre, email, password) => {
    const { token, usuario } = await servicios.registrar(nombre, email, password);
    tokenStorage.set(token);
    dispatch({ type: 'SESION_INICIADA', usuario });
  }, []);

  const valor = useMemo(
    () => ({ ...estado, iniciarSesion, registrarse, cerrarSesion }),
    [estado, iniciarSesion, registrarse, cerrarSesion],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

/** Hook para consumir el contexto de autenticación (useContext). */
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
}
