import { api } from './client.js';

const datos = (promesa) => promesa.then((r) => r.data);

// Autenticación
export const login = (email, password) =>
  datos(api.post('/api/auth/login', { email, password }));
export const registrar = (nombre, email, password) =>
  datos(api.post('/api/auth/register', { nombre, email, password }));
export const obtenerPerfil = (signal) => datos(api.get('/api/auth/me', { signal }));

// Fincas y cultivos
export const listarFincas = (signal) => datos(api.get('/api/fincas', { signal }));
export const obtenerFinca = (id, signal) =>
  datos(api.get(`/api/fincas/${id}`, { signal }));
export const crearFinca = (finca) => datos(api.post('/api/fincas', finca));
export const actualizarFinca = (id, finca) => datos(api.put(`/api/fincas/${id}`, finca));
export const eliminarFinca = (id) => datos(api.delete(`/api/fincas/${id}`));
export const crearCultivo = (fincaId, cultivo) =>
  datos(api.post(`/api/fincas/${fincaId}/cultivos`, cultivo));
export const eliminarCultivo = (fincaId, cultivoId) =>
  datos(api.delete(`/api/fincas/${fincaId}/cultivos/${cultivoId}`));

// Lecturas, alertas y umbrales
export const obtenerLecturas = (fincaId, { desde, hasta }, signal) =>
  datos(api.get(`/api/fincas/${fincaId}/lecturas`, { params: { desde, hasta }, signal }));
export const obtenerUltimaLectura = (fincaId, signal) =>
  datos(api.get(`/api/fincas/${fincaId}/lecturas/ultima`, { signal }));
export const obtenerAlertas = (fincaId, signal) =>
  datos(api.get(`/api/fincas/${fincaId}/alertas`, { signal }));
export const obtenerUmbrales = (signal) => datos(api.get('/api/umbrales', { signal }));

// Asistente de IA
export const enviarConsulta = (fincaId, mensaje) =>
  datos(api.post('/api/chat', { fincaId, mensaje }));
export const obtenerHistorial = (fincaId, signal) =>
  datos(api.get('/api/chat/historial', { params: { fincaId }, signal }));

// Administración
export const listarUsuarios = (signal) =>
  datos(api.get('/api/admin/usuarios', { signal }));
export const cambiarPlan = (usuarioId, plan) =>
  datos(api.patch(`/api/admin/usuarios/${usuarioId}`, { plan }));
export const obtenerEstadisticas = (signal) =>
  datos(api.get('/api/admin/estadisticas', { signal }));
export const obtenerAuditoria = (signal) =>
  datos(api.get('/api/admin/auditoria', { signal }));
