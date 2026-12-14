import { createApp, iniciarSimulador } from './app.js';
import { createStore, seedDemo } from './store.js';

const PUERTO = Number(process.env.PORT ?? 8080);
const SECRETO = process.env.JWT_SECRET;
const EN_VERCEL = Boolean(process.env.VERCEL);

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

if (!EN_VERCEL) {
  // Servidor tradicional (local, Docker, Render): escucha en un puerto y simula dispositivos.
  iniciarSimulador(store, Number(process.env.SIMULADOR_MS ?? 10000));

  app.listen(PUERTO, () => {
    console.log(`IAgro II API en http://localhost:${PUERTO}`);
    console.log(`Swagger UI:    http://localhost:${PUERTO}/api/docs`);
  });
}

// En Vercel (serverless) la app se exporta como handler: no hay puerto ni temporizadores.
export default app;
