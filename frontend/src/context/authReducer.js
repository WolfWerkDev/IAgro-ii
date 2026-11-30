/** Estados posibles de la sesión: 'cargando' (verificando token), 'autenticado' o 'anonimo'. */
export const estadoInicialAuth = { usuario: null, estado: 'cargando' };

/**
 * Reductor de la sesión. Una función pura (estado, acción) → nuevo estado, fácil de probar.
 * Se usa con useReducer dentro de AuthProvider.
 */
export function authReducer(estado, accion) {
  switch (accion.type) {
    case 'SESION_INICIADA':
      return { usuario: accion.usuario, estado: 'autenticado' };
    case 'SESION_CERRADA':
      return { usuario: null, estado: 'anonimo' };
    default:
      throw new Error(`Acción desconocida: ${accion.type}`);
  }
}
