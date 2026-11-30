import { describe, expect, it } from 'vitest';
import { authReducer, estadoInicialAuth } from '../context/authReducer.js';
import { chatReducer, estadoInicialChat } from '../pages/chatReducer.js';

describe('authReducer', () => {
  it('arranca en estado "cargando" sin usuario', () => {
    expect(estadoInicialAuth).toEqual({ usuario: null, estado: 'cargando' });
  });

  it('SESION_INICIADA guarda el usuario y marca la sesión como autenticada', () => {
    const usuario = { id: 1, nombre: 'Camila', rol: 'AGRICULTOR' };
    expect(authReducer(estadoInicialAuth, { type: 'SESION_INICIADA', usuario })).toEqual({
      usuario,
      estado: 'autenticado',
    });
  });

  it('SESION_CERRADA limpia el usuario', () => {
    const previo = { usuario: { id: 1 }, estado: 'autenticado' };
    expect(authReducer(previo, { type: 'SESION_CERRADA' })).toEqual({
      usuario: null,
      estado: 'anonimo',
    });
  });

  it('lanza error ante una acción desconocida', () => {
    expect(() => authReducer(estadoInicialAuth, { type: 'X' })).toThrow();
  });
});

describe('chatReducer', () => {
  it('agrega el mensaje del usuario de forma optimista y marca "enviando"', () => {
    const s = chatReducer(estadoInicialChat, { type: 'ENVIANDO', texto: '¿Debo regar?' });
    expect(s.enviando).toBe(true);
    expect(s.mensajes).toHaveLength(1);
    expect(s.mensajes[0]).toMatchObject({ autor: 'usuario', texto: '¿Debo regar?' });
  });

  it('RESPUESTA_RECIBIDA agrega la respuesta y guarda las consultas restantes', () => {
    const enviando = chatReducer(estadoInicialChat, { type: 'ENVIANDO', texto: 'hola' });
    const s = chatReducer(enviando, {
      type: 'RESPUESTA_RECIBIDA',
      respuesta: { id: 9, autor: 'asistente', texto: 'Hola', fecha: 'x', restantes: 3 },
    });
    expect(s.enviando).toBe(false);
    expect(s.restantes).toBe(3);
    expect(s.mensajes.at(-1)).toMatchObject({ autor: 'asistente', texto: 'Hola' });
    expect(s.mensajes.at(-1).restantes).toBeUndefined();
  });

  it('FALLO deja de enviar y guarda el error', () => {
    const s = chatReducer(
      { ...estadoInicialChat, enviando: true },
      { type: 'FALLO', error: 'límite' },
    );
    expect(s).toMatchObject({ enviando: false, error: 'límite' });
  });
});
