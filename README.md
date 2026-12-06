# AppCenar

Aplicación web MVC (Express + Handlebars + Bootstrap + Mongoose) para pedidos a comercios.

## Requisitos

- Node.js 20 o superior
- MongoDB ejecutándose en la URL configurada en `MONGODB_URI`

## Instalación

```bash
npm ci
cp .env.development.example .env.development
cp .env.qa.example .env.qa
```

Complete `SESSION_SECRET` en cada archivo con un valor largo y aleatorio, y `SEED_ADMIN_PASSWORD` con la contraseña del administrador por defecto (mínimo 8 caracteres). Los archivos `.env.*` no se versionan.

| Variable | Descripción | development | qa |
|---|---|---|---|
| `PORT` | Puerto de AppCenar | 3000 | 3001 |
| `SESSION_SECRET` | Secreto de la cookie de sesión | requerido | requerido |
| `MONGODB_URI` | Conexión a MongoDB; cada entorno usa su propia base | mongodb://127.0.0.1:27017/appcenar_dev | mongodb://127.0.0.1:27017/appcenar_qa |
| `SEED_ADMIN_PASSWORD` | Contraseña del admin creado por `npm run seed:dev` / `npm run seed:qa` | requerido para el seed | requerido para el seed |

Si falta alguna variable o no se puede conectar a MongoDB, la aplicación no arranca y muestra el motivo.

## Ejecución

```bash
npm run dev   # development con nodemon
npm run qa    # qa
npm start     # producción (NODE_ENV=production)
```

## Despliegue (producción)

`npm start` arranca con `NODE_ENV=production`. En producción no se usa archivo `.env`: configure las variables en la plataforma de despliegue (vea `.env.production.example`). `SESSION_SECRET` debe tener al menos 32 caracteres. Con `NODE_ENV=production` la cookie de sesión es `secure` (solo HTTPS) y la app confía en el primer proxy (`trust proxy`), como el balanceador HTTPS de la plataforma. Las imágenes subidas (fotos, logos, íconos y productos) se guardan en MongoDB con GridFS (colecciones `uploads.files` y `uploads.chunks`) y se sirven en `/uploads/...`, así no se pierden al redesplegar. Las sesiones se guardan en MongoDB (colección `sessions`, se borran solas al expirar), así sobreviven reinicios del servidor. Para crear el administrador inicial ejecute `npm run seed:prod` una vez.

## Estructura

`controllers/`, `routes/`, `services/` (lógica de negocio con Mongoose), `middlewares/`, `validators/`, `views/` (`layouts/layout.hbs` es el layout base), `public/`, `config/env.js` (carga y valida el entorno), `config/db.js` (conexión a MongoDB).

## Aprobación requerida del revisor

El workflow `Reviewer by author gate` publica el estado `reviewer-by-author-gate`. Configúrelo como requerido en la regla actual de protección de ramas, sin cambiar los demás ajustes.

- Los PR creados por `WaldinCR` requieren aprobación de `walcito`.
- Los PR creados por `danielmedinabatistas01` o `FranklinJoseBaez` requieren aprobación de `WaldinCR`.
- El check falla para cualquier otro autor. La última revisión enviada por el revisor autorizado debe ser una aprobación del commit actual del PR; las aprobaciones descartadas, reemplazadas o desactualizadas no cuentan.

El workflow usa `pull_request_target` para evaluar el workflow confiable de la rama base. Solo consulta metadatos de PR y revisiones: no descarga ni ejecuta código del PR y su token solo tiene permiso `pull-requests: read`.
