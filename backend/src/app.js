import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  LIMITES_PLAN,
  UMBRALES,
  agregarLectura,
  auditar,
  nextId,
  poblarLecturas,
  PERFIL_POR_DEFECTO,
} from './store.js';
import { calcularAlertas } from './alertas.js';
import { responderConsulta } from './asesor.js';

const aqui = dirname(fileURLToPath(import.meta.url));
const especificacion = YAML.parse(readFileSync(join(aqui, 'openapi.yaml'), 'utf8'));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publico = (u) => ({
  id: u.id,
  nombre: u.nombre,
  email: u.email,
  rol: u.rol,
  plan: u.plan,
});
const error = (res, estado, mensaje, detalles) =>
  res.status(estado).json({ error: mensaje, ...(detalles ? { detalles } : {}) });

export function createApp({
  store,
  jwtSecret = 'dev-secret-cambiar-en-produccion',
  corsOrigin = '*',
}) {
  const app = express();
  app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',') }));
  app.use(express.json());

  // ---------- Documentación Swagger ----------
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(especificacion, { customSiteTitle: 'IAgro II - API' }),
  );
  app.get('/api/openapi.json', (_req, res) => res.json(especificacion));
  app.get('/api/salud', (_req, res) =>
    res.json({ estado: 'ok', hora: new Date().toISOString() }),
  );

  // ---------- Seguridad ----------
  const firmar = (u) =>
    jwt.sign({ sub: u.id, rol: u.rol }, jwtSecret, { expiresIn: '8h' });

  const autenticar = (req, res, next) => {
    const [tipo, token] = (req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) return error(res, 401, 'Token requerido');
    try {
      const payload = jwt.verify(token, jwtSecret);
      const usuario = store.usuarios.find((u) => u.id === Number(payload.sub));
      if (!usuario) throw new Error('usuario inexistente');
      req.user = usuario;
      next();
    } catch {
      error(res, 401, 'Token inválido o expirado');
    }
  };

  const soloAdmin = (req, res, next) =>
    req.user.rol === 'ADMIN'
      ? next()
      : error(res, 403, 'Se requiere rol de administrador');

  const fincaAccesible = (req, res) => {
    const finca = store.fincas.find(
      (f) => f.id === Number(req.params.id ?? req.body?.fincaId ?? req.query.fincaId),
    );
    if (!finca) return (error(res, 404, 'Finca no encontrada'), null);
    if (req.user.rol !== 'ADMIN' && finca.usuarioId !== req.user.id) {
      return (error(res, 403, 'No tienes acceso a esta finca'), null);
    }
    return finca;
  };

  const fincaDto = (f) => ({
    id: f.id,
    nombre: f.nombre,
    ubicacion: f.ubicacion,
    hectareas: f.hectareas,
    usuarioId: f.usuarioId,
    cultivos: store.cultivos.filter((c) => c.fincaId === f.id),
  });

  // ---------- Autenticación ----------
  app.post('/api/auth/register', (req, res) => {
    const { nombre, email, password } = req.body ?? {};
    const detalles = {};
    if (!nombre || String(nombre).trim().length < 2)
      detalles.nombre = 'Mínimo 2 caracteres';
    if (!EMAIL.test(email ?? '')) detalles.email = 'Correo inválido';
    if (!password || String(password).length < 8)
      detalles.password = 'Mínimo 8 caracteres';
    if (Object.keys(detalles).length) return error(res, 400, 'Datos inválidos', detalles);
    if (store.usuarios.some((u) => u.email === email.toLowerCase()))
      return error(res, 409, 'El correo ya está registrado');

    const usuario = {
      id: nextId(store, 'usuario'),
      nombre: String(nombre).trim(),
      email: email.toLowerCase(),
      rol: 'AGRICULTOR',
      plan: 'GRATUITO',
      hash: bcrypt.hashSync(password, 10),
      creadoEn: new Date().toISOString(),
    };
    store.usuarios.push(usuario);
    auditar(store, usuario, 'REGISTRO', 'Nuevo usuario');
    res.status(201).json({ token: firmar(usuario), usuario: publico(usuario) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const usuario = store.usuarios.find(
      (u) => u.email === String(email ?? '').toLowerCase(),
    );
    if (!usuario || !bcrypt.compareSync(String(password ?? ''), usuario.hash)) {
      return error(res, 401, 'Correo o contraseña incorrectos');
    }
    auditar(store, usuario, 'LOGIN');
    res.json({ token: firmar(usuario), usuario: publico(usuario) });
  });

  app.get('/api/auth/me', autenticar, (req, res) => res.json(publico(req.user)));

  // ---------- Fincas ----------
  app.get('/api/fincas', autenticar, (req, res) => {
    const lista =
      req.user.rol === 'ADMIN'
        ? store.fincas
        : store.fincas.filter((f) => f.usuarioId === req.user.id);
    res.json(lista.map(fincaDto));
  });

  const validarFinca = (body) => {
    const d = {};
    if (!body?.nombre || String(body.nombre).trim().length < 2)
      d.nombre = 'Mínimo 2 caracteres';
    if (!body?.ubicacion || String(body.ubicacion).trim().length < 2)
      d.ubicacion = 'Requerida';
    const ha = Number(body?.hectareas);
    if (!Number.isFinite(ha) || ha <= 0) d.hectareas = 'Debe ser mayor que 0';
    return d;
  };

  app.post('/api/fincas', autenticar, (req, res) => {
    const detalles = validarFinca(req.body);
    if (Object.keys(detalles).length) return error(res, 400, 'Datos inválidos', detalles);
    const finca = {
      id: nextId(store, 'finca'),
      usuarioId: req.user.id,
      nombre: req.body.nombre.trim(),
      ubicacion: req.body.ubicacion.trim(),
      hectareas: Number(req.body.hectareas),
      _perfil: { ...PERFIL_POR_DEFECTO, fase: Math.random() * 3 },
    };
    store.fincas.push(finca);
    poblarLecturas(store, finca, 48);
    auditar(store, req.user, 'FINCA_CREADA', finca.nombre);
    res.status(201).json(fincaDto(finca));
  });

  app.get('/api/fincas/:id', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (finca) res.json(fincaDto(finca));
  });

  app.put('/api/fincas/:id', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const detalles = validarFinca(req.body);
    if (Object.keys(detalles).length) return error(res, 400, 'Datos inválidos', detalles);
    Object.assign(finca, {
      nombre: req.body.nombre.trim(),
      ubicacion: req.body.ubicacion.trim(),
      hectareas: Number(req.body.hectareas),
    });
    auditar(store, req.user, 'FINCA_EDITADA', finca.nombre);
    res.json(fincaDto(finca));
  });

  app.delete('/api/fincas/:id', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    store.fincas = store.fincas.filter((f) => f.id !== finca.id);
    store.cultivos = store.cultivos.filter((c) => c.fincaId !== finca.id);
    store.lecturas = store.lecturas.filter((l) => l.fincaId !== finca.id);
    store.mensajes = store.mensajes.filter((m) => m.fincaId !== finca.id);
    auditar(store, req.user, 'FINCA_ELIMINADA', finca.nombre);
    res.status(204).end();
  });

  // ---------- Cultivos ----------
  app.post('/api/fincas/:id/cultivos', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const { nombre, variedad = '', fechaSiembra } = req.body ?? {};
    const detalles = {};
    if (!nombre || String(nombre).trim().length < 2)
      detalles.nombre = 'Mínimo 2 caracteres';
    if (!fechaSiembra || Number.isNaN(Date.parse(fechaSiembra)))
      detalles.fechaSiembra = 'Fecha inválida (AAAA-MM-DD)';
    if (Object.keys(detalles).length) return error(res, 400, 'Datos inválidos', detalles);
    const cultivo = {
      id: nextId(store, 'cultivo'),
      fincaId: finca.id,
      nombre: nombre.trim(),
      variedad: String(variedad).trim(),
      fechaSiembra,
    };
    store.cultivos.push(cultivo);
    auditar(store, req.user, 'CULTIVO_CREADO', `${cultivo.nombre} en ${finca.nombre}`);
    res.status(201).json(cultivo);
  });

  app.delete('/api/fincas/:id/cultivos/:cultivoId', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const antes = store.cultivos.length;
    store.cultivos = store.cultivos.filter(
      (c) => !(c.id === Number(req.params.cultivoId) && c.fincaId === finca.id),
    );
    if (store.cultivos.length === antes) return error(res, 404, 'Cultivo no encontrado');
    auditar(
      store,
      req.user,
      'CULTIVO_ELIMINADO',
      `#${req.params.cultivoId} en ${finca.nombre}`,
    );
    res.status(204).end();
  });

  // ---------- Lecturas y alertas ----------
  app.get('/api/fincas/:id/lecturas', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const hasta = req.query.hasta ? new Date(req.query.hasta) : new Date();
    const desde = req.query.desde
      ? new Date(req.query.desde)
      : new Date(hasta.getTime() - 24 * 3600000);
    if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime()))
      return error(res, 400, 'Fechas inválidas (use formato ISO 8601)');
    if (desde > hasta) return error(res, 400, '"desde" no puede ser posterior a "hasta"');
    if (hasta - desde > 31 * 86400000)
      return error(res, 400, 'El rango máximo es de 31 días');
    const lecturas = store.lecturas
      .filter(
        (l) =>
          l.fincaId === finca.id &&
          new Date(l.fecha) >= desde &&
          new Date(l.fecha) <= hasta,
      )
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    res.json(lecturas.map(({ fincaId, ...resto }) => resto));
  });

  const ultimaLectura = (fincaId) =>
    store.lecturas
      .filter((l) => l.fincaId === fincaId)
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0];

  app.get('/api/fincas/:id/lecturas/ultima', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const l = ultimaLectura(finca.id);
    if (!l) return error(res, 404, 'La finca aún no tiene lecturas');
    const { fincaId, ...resto } = l;
    res.json(resto);
  });

  app.get('/api/umbrales', autenticar, (_req, res) => res.json(UMBRALES));

  const alertasDe = (fincaId) => {
    const desde = new Date(Date.now() - 24 * 3600000);
    return calcularAlertas(
      store.lecturas.filter((l) => l.fincaId === fincaId),
      { desde },
    );
  };

  app.get('/api/fincas/:id/alertas', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (finca) res.json(alertasDe(finca.id));
  });

  // ---------- Asistente de IA ----------
  app.post('/api/chat', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const texto = String(req.body?.mensaje ?? '').trim();
    if (texto.length < 2 || texto.length > 500)
      return error(res, 400, 'El mensaje debe tener entre 2 y 500 caracteres');

    const hoy = new Date().toISOString().slice(0, 10);
    const limite = LIMITES_PLAN[req.user.plan];
    const usadas = store.mensajes.filter(
      (m) =>
        m.usuarioId === req.user.id && m.autor === 'usuario' && m.fecha.startsWith(hoy),
    ).length;
    if (usadas >= limite) {
      return error(
        res,
        429,
        `Alcanzaste el límite diario de ${limite} consultas del plan ${req.user.plan}`,
      );
    }

    const ahora = new Date().toISOString();
    store.mensajes.push({
      id: nextId(store, 'mensaje'),
      fincaId: finca.id,
      usuarioId: req.user.id,
      autor: 'usuario',
      texto,
      fecha: ahora,
    });
    const respuesta = responderConsulta({
      finca,
      cultivos: store.cultivos.filter((c) => c.fincaId === finca.id),
      ultima: ultimaLectura(finca.id),
      alertasVigentes: alertasDe(finca.id).filter((a) => a.vigente),
      mensaje: texto,
    });
    const msg = {
      id: nextId(store, 'mensaje'),
      fincaId: finca.id,
      usuarioId: req.user.id,
      autor: 'asistente',
      texto: respuesta,
      fecha: new Date().toISOString(),
    };
    store.mensajes.push(msg);
    res.status(201).json({ ...msg, restantes: limite - usadas - 1 });
  });

  app.get('/api/chat/historial', autenticar, (req, res) => {
    const finca = fincaAccesible(req, res);
    if (!finca) return;
    const historial = store.mensajes
      .filter((m) => m.usuarioId === req.user.id && m.fincaId === finca.id)
      .slice(-50)
      .map(({ usuarioId, ...resto }) => resto);
    res.json(historial);
  });

  // ---------- Administración ----------
  app.get('/api/admin/usuarios', autenticar, soloAdmin, (_req, res) => {
    res.json(
      store.usuarios.map((u) => ({
        ...publico(u),
        creadoEn: u.creadoEn,
        fincas: store.fincas.filter((f) => f.usuarioId === u.id).length,
      })),
    );
  });

  app.patch('/api/admin/usuarios/:id', autenticar, soloAdmin, (req, res) => {
    const usuario = store.usuarios.find((u) => u.id === Number(req.params.id));
    if (!usuario) return error(res, 404, 'Usuario no encontrado');
    if (!Object.keys(LIMITES_PLAN).includes(req.body?.plan))
      return error(res, 400, 'Plan inválido', {
        plan: Object.keys(LIMITES_PLAN).join(', '),
      });
    const anterior = usuario.plan;
    usuario.plan = req.body.plan;
    auditar(
      store,
      req.user,
      'PLAN_CAMBIADO',
      `${usuario.email}: ${anterior} → ${usuario.plan}`,
    );
    res.json(publico(usuario));
  });

  app.get('/api/admin/estadisticas', autenticar, soloAdmin, (_req, res) => {
    res.json({
      usuarios: store.usuarios.length,
      fincas: store.fincas.length,
      cultivos: store.cultivos.length,
      lecturas: store.lecturas.length,
      consultasIA: store.mensajes.filter((m) => m.autor === 'usuario').length,
    });
  });

  app.get('/api/admin/auditoria', autenticar, soloAdmin, (_req, res) => {
    res.json([...store.auditoria].reverse().slice(0, 100));
  });

  // ---------- Errores ----------
  app.use('/api', (_req, res) => error(res, 404, 'Recurso no encontrado'));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return error(res, 400, 'JSON inválido');
    console.error(err);
    error(res, 500, 'Error interno del servidor');
  });

  return app;
}

/** Simula la llegada de nuevas lecturas desde los dispositivos Agrolink. */
export function iniciarSimulador(store, cadaMs = 10000) {
  const timer = setInterval(() => {
    const ahora = new Date();
    store.fincas.forEach((f) => agregarLectura(store, f, ahora));
    // Retención: conservar solo 31 días de lecturas
    const corte = Date.now() - 31 * 86400000;
    if (store.lecturas.length > 5000)
      store.lecturas = store.lecturas.filter((l) => new Date(l.fecha).getTime() > corte);
  }, cadaMs);
  timer.unref?.();
  return timer;
}
