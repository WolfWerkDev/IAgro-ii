export const estadoInicialChat = {
  mensajes: [],
  enviando: false,
  error: null,
  restantes: null,
};

/**
 * Reductor del chat con el asistente. Varias acciones relacionadas modifican el mismo estado,
 * por eso aquí useReducer resulta más claro que varios useState.
 */
export function chatReducer(estado, accion) {
  switch (accion.type) {
    case 'HISTORIAL_CARGADO':
      return { ...estado, mensajes: accion.mensajes, error: null };
    case 'ENVIANDO':
      return {
        ...estado,
        enviando: true,
        error: null,
        // Mensaje optimista: se muestra de inmediato mientras responde el servidor.
        mensajes: [
          ...estado.mensajes,
          {
            id: `local-${accion.texto}`,
            autor: 'usuario',
            texto: accion.texto,
            fecha: new Date().toISOString(),
          },
        ],
      };
    case 'RESPUESTA_RECIBIDA': {
      const { restantes, ...mensaje } = accion.respuesta;
      return {
        ...estado,
        enviando: false,
        restantes,
        mensajes: [...estado.mensajes, mensaje],
      };
    }
    case 'FALLO':
      return { ...estado, enviando: false, error: accion.error };
    case 'REINICIAR':
      return estadoInicialChat;
    default:
      throw new Error(`Acción desconocida: ${accion.type}`);
  }
}
