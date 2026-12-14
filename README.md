# IAgro II – Front-end (React) y API REST con Swagger

Actividad 4 · Desarrollo de aplicaciones web · IBERO · Sammy Alejandro Pulido Huertas

Aplicación web para **asesoría agrícola personalizada**: el agricultor consulta las lecturas de sus fincas
(temperatura y humedad), recibe alertas cuando una variable sale de su rango y conversa con un asistente que
responde con los datos de su propia finca. Implementa la interfaz descrita en la propuesta de la Actividad 2.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Presentación | React 19, Vite, Tailwind CSS 4 |
| Estado | Hooks (`useState`, `useEffect`, `useContext`, `useReducer`) y Context API |
| Rutas | React Router (rutas anidadas, protegidas por sesión y rol, carga diferida) |
| Peticiones HTTP | Axios (instancia única, interceptores, cancelación con `AbortController`) |
| API REST | Node.js + Express, autenticación JWT, roles, contraseñas con bcrypt |
| Documentación | Swagger UI sobre una especificación OpenAPI 3 (`backend/src/openapi.yaml`) |
| Pruebas | `node:test` (API) y Vitest + Testing Library (interfaz) |

## Estructura

```
iagro-ii/
├── backend/             API REST de referencia + Swagger
│   ├── src/             app.js, store.js, alertas.js, asesor.js, openapi.yaml, server.js
│   └── test/            pruebas de la API
├── frontend/            Aplicación React
│   └── src/
│       ├── api/         client.js (Axios) y services.js (llamadas a la API)
│       ├── context/     AuthContext, FincaContext, authReducer
│       ├── hooks/       useFetch
│       ├── components/  Layout, ProtectedRoute, LecturasChart, MetricCard…
│       ├── pages/       Login, Registro, Dashboard, Fincas, Alertas, Asistente, Perfil, Admin
│       └── test/        pruebas de la interfaz
├── docs/                Informe de la actividad y capturas
└── docker-compose.yml
```

## Ejecutar en local

Requisitos: Node.js 20 o superior.

```bash
# 1) API (puerto 8080)
cd backend
npm install
npm start
#    Swagger UI: http://localhost:8080/api/docs

# 2) Interfaz (puerto 5173) – en otra terminal
cd frontend
npm install
npm run dev
#    http://localhost:5173  (las llamadas a /api se redirigen al backend con el proxy de Vite)
```

### Usuarios de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Agricultor | `agricultor@iagro.co` | `Demo123!` |
| Administrador | `admin@iagro.co` | `Admin123!` |

En la pantalla de inicio de sesión hay botones para entrar con cada uno.

## Pruebas

```bash
cd backend  && npm test     # 10 pruebas de la API (auth, roles, fincas, lecturas, alertas, chat, Swagger)
cd frontend && npm test     # 18 pruebas (reductores, rutas protegidas, login, tarjetas de métricas, rangos)
cd frontend && npm run build
```

## Despliegue

**Opción A – Docker (todo en uno):**

```bash
docker compose up --build
# Interfaz: http://localhost:8081   ·   API + Swagger: http://localhost:8080/api/docs
```

**Opción B – servicios en la nube (ejemplo):**

1. **API** (Render, Railway, Fly.io…): servicio web con `backend/Dockerfile` o `npm start`.
   Variables: `JWT_SECRET` (obligatoria en producción, cadena larga y aleatoria) y `CORS_ORIGIN`
   (URL del frontend, sin barra final).
2. **Interfaz** (Vercel, Netlify, Render Static…): carpeta `frontend`, comando `npm run build`, salida `dist`.
   Variable: `VITE_API_URL` = URL pública de la API (ver `frontend/.env.example`).
   `public/_redirects` incluye la regla para que las rutas de React Router (p. ej. `/fincas/2`)
   no den 404 al recargar.

**Opción C – todo en Vercel (serverless, un solo dominio):** el `vercel.json` de la raíz define dos servicios
(`backend` en `/api/*` y `frontend` en el resto). Variable: `JWT_SECRET`; dejar `VITE_API_URL` vacía.
Limitación: los datos viven en memoria y se reinician con cada arranque en frío de la función, y no hay
simulador de lecturas (solo se ejecuta en servidor tradicional). Para persistir datos se necesita una base de datos.

## Alcance y limitaciones

- Los datos de la API viven **en memoria** (se reinician al apagar el servidor) y las lecturas las genera un
  **simulador** que hace las veces del dispositivo Agrolink. El panel se actualiza por *polling* (cada 5 s la
  última lectura; cada 30 s el histórico y las alertas).
- El **asistente** de la demostración responde con reglas sobre las lecturas de la finca; en producción esa función
  construye el contexto y lo envía a un modelo de IA.
- La propuesta contempla un backend Spring Boot + PostgreSQL. Esta API de referencia respeta el contrato
  OpenAPI y permite probar el frontend de extremo a extremo.
- Pendiente según la propuesta: gestión de dispositivos y respaldos desde el panel de administración, SSE/WebSockets,
  persistencia en PostgreSQL.
