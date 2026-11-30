import axios from 'axios';

const CLAVE_TOKEN = 'iagro.token';

/**
 * Almacenamiento del JWT. (Trade-off: localStorage es simple pero expuesto a XSS;
 * en producción se prefiere una cookie HttpOnly.)
 */
export const tokenStorage = {
  get: () => localStorage.getItem(CLAVE_TOKEN),
  set: (token) => localStorage.setItem(CLAVE_TOKEN, token),
  clear: () => localStorage.removeItem(CLAVE_TOKEN),
};

/** Instancia única de Axios: URL base, tiempo máximo y autenticación centralizada. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  timeout: 10000,
});

// Interceptor de petición: agrega el JWT a cada llamada.
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Interceptor de respuesta: si el token venció, se cierra la sesión una sola vez.
let alExpirarSesion = null;
export const registrarManejadorSesionExpirada = (fn) => {
  alExpirarSesion = fn;
};

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const esLogin = error.config?.url?.includes('/api/auth/login');
    if (error.response?.status === 401 && tokenStorage.get() && !esLogin) {
      alExpirarSesion?.();
    }
    return Promise.reject(error);
  },
);

/** Traduce un error de Axios a un mensaje legible para el usuario. */
export function mensajeDeError(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === 'ECONNABORTED') return 'El servidor tardó demasiado en responder';
  if (error.request) return 'No hay conexión con el servidor';
  return 'Ocurrió un error inesperado';
}

/** Errores de validación por campo que devuelve la API: { detalles: { campo: msg } }. */
export const detallesDeError = (error) => error.response?.data?.detalles ?? {};
