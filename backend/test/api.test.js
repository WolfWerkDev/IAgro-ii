import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { createStore, seedDemo } from '../src/store.js';
import { calcularAlertas } from '../src/alertas.js';

let servidor;
let base;

before(async () => {
  const store = createStore();
  seedDemo(store);
  const app = createApp({ store, jwtSecret: 'secreto-de-pruebas' });
  await new Promise((ok) => {
    servidor = app.listen(0, ok);
  });
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => servidor.close());

async function api(ruta, { metodo = 'GET', cuerpo, token } = {}) {
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await res.text();
  return { estado: res.status, datos: texto ? JSON.parse(texto) : null };
}

const login = async (email, password) =>
  (await api('/api/auth/login', { metodo: 'POST', cuerpo: { email, password } })).datos
    .token;

test('login correcto devuelve token y usuario; credenciales erróneas dan 401', async () => {
  const ok = await api('/api/auth/login', {
    metodo: 'POST',
    cuerpo: { email: 'agricultor@iagro.co', password: 'Demo123!' },
  });
  assert.equal(ok.estado, 200);
  assert.ok(ok.datos.token);
  assert.equal(ok.datos.usuario.rol, 'AGRICULTOR');
  assert.equal(ok.datos.usuario.hash, undefined, 'nunca se expone el hash');

  const mal = await api('/api/auth/login', {
    metodo: 'POST',
    cuerpo: { email: 'agricultor@iagro.co', password: 'otra' },
  });
  assert.equal(mal.estado, 401);
});

test('registro valida datos y rechaza correos repetidos', async () => {
  const invalido = await api('/api/auth/register', {
    metodo: 'POST',
    cuerpo: { nombre: 'A', email: 'x', password: '123' },
  });
  assert.equal(invalido.estado, 400);
  assert.ok(invalido.datos.detalles.email);

  const nuevo = await api('/api/auth/register', {
    metodo: 'POST',
    cuerpo: { nombre: 'Laura Pérez', email: 'laura@iagro.co', password: 'ClaveSegura1' },
  });
  assert.equal(nuevo.estado, 201);
  assert.equal(nuevo.datos.usuario.plan, 'GRATUITO');

  const repetido = await api('/api/auth/register', {
    metodo: 'POST',
    cuerpo: { nombre: 'Laura Pérez', email: 'laura@iagro.co', password: 'ClaveSegura1' },
  });
  assert.equal(repetido.estado, 409);
});

test('las rutas protegidas exigen un token válido', async () => {
  assert.equal((await api('/api/fincas')).estado, 401);
  assert.equal((await api('/api/fincas', { token: 'falso' })).estado, 401);
});

test('un agricultor solo ve sus fincas y no puede acceder a las de otro', async () => {
  const token = await login('agricultor@iagro.co', 'Demo123!');
  const lista = await api('/api/fincas', { token });
  assert.equal(lista.estado, 200);
  assert.equal(lista.datos.length, 2);
  assert.ok(lista.datos[0].cultivos.length >= 1);

  const ajena = await api('/api/fincas/3', { token });
  assert.equal(ajena.estado, 403);
  assert.equal((await api('/api/fincas/999', { token })).estado, 404);
});

test('CRUD de fincas y cultivos con validación', async () => {
  const token = await login('agricultor@iagro.co', 'Demo123!');
  const mala = await api('/api/fincas', {
    metodo: 'POST',
    token,
    cuerpo: { nombre: 'X', ubicacion: '', hectareas: -1 },
  });
  assert.equal(mala.estado, 400);

  const creada = await api('/api/fincas', {
    metodo: 'POST',
    token,
    cuerpo: {
      nombre: 'Villa Clara',
      ubicacion: 'Silvania, Cundinamarca',
      hectareas: 3.5,
    },
  });
  assert.equal(creada.estado, 201);
  const id = creada.datos.id;

  const lecturas = await api(`/api/fincas/${id}/lecturas`, { token });
  assert.ok(lecturas.datos.length > 0, 'una finca nueva arranca con historial');

  const cultivo = await api(`/api/fincas/${id}/cultivos`, {
    metodo: 'POST',
    token,
    cuerpo: { nombre: 'Fresa', variedad: 'Albion', fechaSiembra: '2026-11-01' },
  });
  assert.equal(cultivo.estado, 201);
  assert.equal(
    (
      await api(`/api/fincas/${id}/cultivos/${cultivo.datos.id}`, {
        metodo: 'DELETE',
        token,
      })
    ).estado,
    204,
  );

  const editada = await api(`/api/fincas/${id}`, {
    metodo: 'PUT',
    token,
    cuerpo: { nombre: 'Villa Clara II', ubicacion: 'Silvania', hectareas: 4 },
  });
  assert.equal(editada.datos.nombre, 'Villa Clara II');
  assert.equal((await api(`/api/fincas/${id}`, { metodo: 'DELETE', token })).estado, 204);
  assert.equal((await api(`/api/fincas/${id}`, { token })).estado, 404);
});

test('lecturas por rango de fechas y validación del rango', async () => {
  const token = await login('agricultor@iagro.co', 'Demo123!');
  const hasta = new Date();
  const desde = new Date(hasta.getTime() - 3 * 86400000);
  const r = await api(
    `/api/fincas/1/lecturas?desde=${desde.toISOString()}&hasta=${hasta.toISOString()}`,
    { token },
  );
  assert.equal(r.estado, 200);
  assert.ok(
    r.datos.length >= 70 && r.datos.length <= 74,
    `3 días ≈ 72 lecturas horarias, hubo ${r.datos.length}`,
  );
  assert.ok(
    new Date(r.datos[0].fecha) < new Date(r.datos.at(-1).fecha),
    'orden ascendente',
  );
  for (const l of r.datos) {
    assert.equal(typeof l.temperatura, 'number');
    assert.equal(typeof l.humedadSuelo, 'number');
  }

  const fueraDeRango = await api(
    `/api/fincas/1/lecturas?desde=2026-01-01T00:00:00Z&hasta=2026-06-01T00:00:00Z`,
    { token },
  );
  assert.equal(fueraDeRango.estado, 400);
  assert.equal((await api('/api/fincas/1/lecturas?desde=hola', { token })).estado, 400);

  const ultima = await api('/api/fincas/1/lecturas/ultima', { token });
  assert.equal(ultima.estado, 200);
});

test('las alertas agrupan lecturas consecutivas fuera de rango', () => {
  const lecturas = [
    { fecha: '2026-11-01T00:00:00Z', temperatura: 20, humedadSuelo: 50, humedadAire: 60 },
    { fecha: '2026-11-01T01:00:00Z', temperatura: 8, humedadSuelo: 50, humedadAire: 60 },
    { fecha: '2026-11-01T02:00:00Z', temperatura: 6, humedadSuelo: 50, humedadAire: 60 },
    { fecha: '2026-11-01T03:00:00Z', temperatura: 20, humedadSuelo: 50, humedadAire: 95 },
  ];
  const alertas = calcularAlertas(lecturas);
  const frio = alertas.find((a) => a.variable === 'temperatura');
  assert.equal(frio.tipo, 'BAJA');
  assert.equal(frio.lecturas, 2);
  assert.equal(frio.valorExtremo, 6);
  assert.equal(frio.vigente, false);
  const aire = alertas.find((a) => a.variable === 'humedadAire');
  assert.equal(aire.tipo, 'ALTA');
  assert.equal(aire.vigente, true);
});

test('el asistente usa las lecturas de la finca y respeta el límite del plan', async () => {
  const token = await login('mario@iagro.co', 'Demo123!'); // plan GRATUITO: 5 consultas/día
  const r = await api('/api/chat', {
    metodo: 'POST',
    token,
    cuerpo: { fincaId: 3, mensaje: '¿Debo regar hoy?' },
  });
  assert.equal(r.estado, 201);
  assert.match(r.datos.texto, /Los Cerezos/);
  assert.match(r.datos.texto, /humedad del suelo \d+(\.\d+)? %/);
  assert.equal(r.datos.restantes, 4);

  for (let i = 0; i < 4; i++) {
    await api('/api/chat', {
      metodo: 'POST',
      token,
      cuerpo: { fincaId: 3, mensaje: 'temperatura' },
    });
  }
  const excedido = await api('/api/chat', {
    metodo: 'POST',
    token,
    cuerpo: { fincaId: 3, mensaje: 'otra pregunta' },
  });
  assert.equal(excedido.estado, 429);

  const historial = await api('/api/chat/historial?fincaId=3', { token });
  assert.equal(historial.datos.length, 10);

  const ajena = await api('/api/chat', {
    metodo: 'POST',
    token,
    cuerpo: { fincaId: 1, mensaje: 'hola' },
  });
  assert.equal(ajena.estado, 403);
});

test('el panel de administración exige rol ADMIN y registra las acciones', async () => {
  const agricultor = await login('agricultor@iagro.co', 'Demo123!');
  assert.equal((await api('/api/admin/usuarios', { token: agricultor })).estado, 403);

  const admin = await login('admin@iagro.co', 'Admin123!');
  const usuarios = await api('/api/admin/usuarios', { token: admin });
  assert.equal(usuarios.estado, 200);
  const mario = usuarios.datos.find((u) => u.email === 'mario@iagro.co');

  const cambio = await api(`/api/admin/usuarios/${mario.id}`, {
    metodo: 'PATCH',
    token: admin,
    cuerpo: { plan: 'PRO' },
  });
  assert.equal(cambio.datos.plan, 'PRO');
  assert.equal(
    (
      await api(`/api/admin/usuarios/${mario.id}`, {
        metodo: 'PATCH',
        token: admin,
        cuerpo: { plan: 'VIP' },
      })
    ).estado,
    400,
  );

  const auditoria = await api('/api/admin/auditoria', { token: admin });
  assert.ok(
    auditoria.datos.some(
      (e) => e.accion === 'PLAN_CAMBIADO' && e.detalle.includes('mario@iagro.co'),
    ),
  );

  const stats = await api('/api/admin/estadisticas', { token: admin });
  assert.ok(stats.datos.lecturas > 0);
});

test('Swagger: la especificación OpenAPI se sirve y todas sus rutas existen', async () => {
  const spec = (await api('/api/openapi.json')).datos;
  assert.equal(spec.openapi, '3.0.3');
  const html = await fetch(`${base}/api/docs/`);
  assert.equal(html.status, 200);

  // Cada ruta documentada debe responder algo distinto de "Recurso no encontrado" de ruta inexistente
  const yaml = YAML.parse(
    readFileSync(new URL('../src/openapi.yaml', import.meta.url), 'utf8'),
  );
  for (const [ruta, ops] of Object.entries(yaml.paths)) {
    for (const metodo of Object.keys(ops).filter((m) =>
      ['get', 'post', 'put', 'patch', 'delete'].includes(m),
    )) {
      const concreta = ruta.replace('{id}', '1').replace('{cultivoId}', '1');
      const res = await fetch(base + concreta, {
        method: metodo.toUpperCase(),
        headers: { 'Content-Type': 'application/json' },
        body: metodo === 'get' || metodo === 'delete' ? undefined : '{}',
      });
      const cuerpo = await res.json().catch(() => ({}));
      assert.notEqual(
        cuerpo.error,
        'Recurso no encontrado',
        `${metodo.toUpperCase()} ${ruta} documentado pero no implementado`,
      );
    }
  }
});
