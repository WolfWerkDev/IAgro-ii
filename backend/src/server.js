import { createApp, iniciarSimulador } from './app.js';
import { createStore, seedDemo } from './store.js';

const PUERTO = Number(process.env.PORT ?? 8080);
const SECRETO = process.env.JWT_SECRET;

if (!SECRETO && process.env.NODE_ENV === 'production') {
  console.error('JWT_SECRET es obligatorio en producción');
  process.exit(1);
}

const store = createStore();
seedDemo(store);

const app = createApp({
  store,
  jwtSecret: SECRETO,
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
});

iniciarSimulador(store, Number(process.env.SIMULADOR_MS ?? 10000));

app.listen(PUERTO, () => {
  console.log(`IAgro II API en http://localhost:${PUERTO}`);
  console.log(`Swagger UI:    http://localhost:${PUERTO}/api/docs`);
});
