# AppCenar

Aplicación web MVC (Express + Handlebars + Bootstrap + Mongoose) para pedidos a comercios.

## Requisitos

- Node.js 20 o superior
- MongoDB ejecutándose en la URL configurada en `MONGODB_URI`
- ApiCenar ejecutándose en la URL configurada en `API_URL`

## Instalación

```bash
npm ci
cp .env.development.example .env.development
cp .env.qa.example .env.qa
```

Complete `SESSION_SECRET` en cada archivo con un valor largo y aleatorio. Los archivos `.env.*` no se versionan.

| Variable | Descripción | development | qa |
|---|---|---|---|
| `PORT` | Puerto de AppCenar | 3000 | 3001 |
| `SESSION_SECRET` | Secreto de la cookie de sesión | requerido | requerido |
| `API_URL` | URL base de ApiCenar | http://localhost:4000 | http://localhost:4001 |
| `MONGODB_URI` | Conexión a MongoDB; cada entorno usa su propia base | mongodb://127.0.0.1:27017/appcenar_dev | mongodb://127.0.0.1:27017/appcenar_qa |

Si falta alguna variable o no se puede conectar a MongoDB, la aplicación no arranca y muestra el motivo.

## Ejecución

```bash
npm run dev   # development con nodemon
npm start     # development sin nodemon
npm run qa    # qa
```

## Estructura

`controllers/`, `routes/`, `services/` (cliente de ApiCenar), `middlewares/`, `validators/`, `views/` (`layouts/layout.hbs` es el layout base), `public/`, `config/env.js` (carga y valida el entorno), `config/db.js` (conexión a MongoDB).

## Aprobación requerida del revisor

El workflow `Reviewer by author gate` publica el estado `reviewer-by-author-gate`. Configúrelo como requerido en la regla actual de protección de ramas, sin cambiar los demás ajustes.

- Los PR creados por `WaldinCR` requieren aprobación de `walcito`.
- Los PR creados por `danielmedinabatistas01` o `FranklinJoseBaez` requieren aprobación de `WaldinCR`.
- El check falla para cualquier otro autor. La última revisión enviada por el revisor autorizado debe ser una aprobación del commit actual del PR; las aprobaciones descartadas, reemplazadas o desactualizadas no cuentan.

El workflow usa `pull_request_target` para evaluar el workflow confiable de la rama base. Solo consulta metadatos de PR y revisiones: no descarga ni ejecuta código del PR y su token solo tiene permiso `pull-requests: read`.
