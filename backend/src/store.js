import bcrypt from 'bcryptjs';

/** Rangos aceptables por variable (requisito: alertas cuando una variable sale de su rango). */
export const UMBRALES = {
  temperatura: { min: 10, max: 32, unidad: '°C', nombre: 'Temperatura' },
  humedadSuelo: { min: 30, max: 80, unidad: '%', nombre: 'Humedad del suelo' },
  humedadAire: { min: 40, max: 90, unidad: '%', nombre: 'Humedad del aire' },
};

/** Consultas diarias al asistente de IA según el plan de suscripción. */
export const LIMITES_PLAN = { GRATUITO: 5, BASICO: 20, PRO: 100 };

export function createStore() {
  return {
    seq: { usuario: 0, finca: 0, cultivo: 0, lectura: 0, mensaje: 0, auditoria: 0 },
    usuarios: [],
    fincas: [],
    cultivos: [],
    lecturas: [],
    mensajes: [],
    auditoria: [],
  };
}

export const nextId = (store, clave) => ++store.seq[clave];

export function auditar(store, usuario, accion, detalle = '') {
  store.auditoria.push({
    id: nextId(store, 'auditoria'),
    fecha: new Date().toISOString(),
    usuarioId: usuario?.id ?? null,
    usuario: usuario?.email ?? 'anónimo',
    accion,
    detalle,
  });
}

// ---------- Generación de lecturas simuladas (hace las veces del dispositivo Agrolink) ----------

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const redondear = (v) => Math.round(v * 10) / 10;

function mulberry32(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Perfil climático de una finca: base y amplitud diaria de cada variable. */
export const PERFIL_POR_DEFECTO = { temp: 20, amp: 4, suelo: 62, aire: 70, fase: 0 };

function lecturaSintetica(perfil, fecha, rng) {
  const hora = fecha.getUTCHours() - 5 + fecha.getUTCMinutes() / 60; // hora de Colombia (UTC-5)
  const diaria = Math.sin(((hora - 9) / 24) * 2 * Math.PI);
  const dias = fecha.getTime() / 86400000;
  const ciclo = (dias + perfil.fase) % 3; // riego aproximadamente cada 3 días
  return {
    temperatura: redondear(perfil.temp + perfil.amp * diaria + (rng() - 0.5) * 1.2),
    humedadSuelo: redondear(clamp(perfil.suelo - ciclo * 9 + (rng() - 0.5) * 2, 5, 95)),
    humedadAire: redondear(clamp(perfil.aire - 14 * diaria + (rng() - 0.5) * 3, 15, 99)),
  };
}

export function agregarLectura(store, finca, fecha = new Date(), rng = Math.random) {
  const lectura = {
    id: nextId(store, 'lectura'),
    fincaId: finca.id,
    fecha: fecha.toISOString(),
    ...lecturaSintetica(finca._perfil, fecha, rng),
  };
  store.lecturas.push(lectura);
  return lectura;
}

/** Genera historial horario hacia atrás, terminando en `ahora`. */
export function poblarLecturas(store, finca, horas, ahora = new Date()) {
  const rng = mulberry32(finca.id * 7919);
  for (let h = horas; h >= 1; h--) {
    agregarLectura(store, finca, new Date(ahora.getTime() - h * 3600000), rng);
  }
  agregarLectura(store, finca, ahora, rng);
}

// ---------- Datos de demostración ----------

export function seedDemo(store, ahora = new Date()) {
  const crearUsuario = (nombre, email, clave, rol, plan) => {
    const u = {
      id: nextId(store, 'usuario'),
      nombre,
      email,
      rol,
      plan,
      hash: bcrypt.hashSync(clave, 8),
      creadoEn: ahora.toISOString(),
    };
    store.usuarios.push(u);
    return u;
  };
  const crearFinca = (usuario, nombre, ubicacion, hectareas, perfil, cultivos) => {
    const f = {
      id: nextId(store, 'finca'),
      usuarioId: usuario.id,
      nombre,
      ubicacion,
      hectareas,
      _perfil: perfil,
    };
    store.fincas.push(f);
    for (const [cNombre, variedad, fechaSiembra] of cultivos) {
      store.cultivos.push({
        id: nextId(store, 'cultivo'),
        fincaId: f.id,
        nombre: cNombre,
        variedad,
        fechaSiembra,
      });
    }
    poblarLecturas(store, f, 168, ahora);
    return f;
  };

  const admin = crearUsuario(
    'Administrador IAgro',
    'admin@iagro.co',
    'Admin123!',
    'ADMIN',
    'PRO',
  );
  const demo = crearUsuario(
    'Camila Rojas',
    'agricultor@iagro.co',
    'Demo123!',
    'AGRICULTOR',
    'BASICO',
  );
  const otro = crearUsuario(
    'Mario Gómez',
    'mario@iagro.co',
    'Demo123!',
    'AGRICULTOR',
    'GRATUITO',
  );

  crearFinca(
    demo,
    'La Esperanza',
    'Mosquera, Cundinamarca',
    12.5,
    { temp: 13, amp: 5, suelo: 72, aire: 72, fase: 0.4 },
    [
      ['Papa', 'Pastusa suprema', '2026-09-15'],
      ['Arveja', 'Santa Isabel', '2026-10-02'],
    ],
  );
  crearFinca(
    demo,
    'El Mirador',
    'Fusagasugá, Cundinamarca',
    6,
    { temp: 24, amp: 6, suelo: 55, aire: 70, fase: 1.3 },
    [['Tomate', 'Chonto', '2026-10-10']],
  );
  crearFinca(
    otro,
    'Los Cerezos',
    'Pereira, Risaralda',
    20,
    { temp: 21, amp: 4, suelo: 65, aire: 78, fase: 2.1 },
    [['Café', 'Caturra', '2025-04-20']],
  );

  auditar(store, admin, 'SISTEMA', 'Datos de demostración cargados');
  return { admin, demo, otro };
}
