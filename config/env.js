const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const ALLOWED_ENVIRONMENTS = ['development', 'qa'];
const REQUIRED_VARIABLES = ['PORT', 'SESSION_SECRET', 'API_URL', 'MONGODB_URI'];

const nodeEnv = process.env.NODE_ENV;

if (!ALLOWED_ENVIRONMENTS.includes(nodeEnv)) {
    throw new Error(
        `NODE_ENV debe ser uno de: ${ALLOWED_ENVIRONMENTS.join(', ')}. ` +
        'Use "npm run dev" o "npm run qa".'
    );
}

const envFile = path.join(__dirname, '..', `.env.${nodeEnv}`);

if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile, quiet: true });
}

const missing = REQUIRED_VARIABLES.filter(
    name => !process.env[name]?.trim()
);

if (missing.length) {
    throw new Error(
        `Faltan variables de entorno para "${nodeEnv}": ${missing.join(', ')}. ` +
        `Copie .env.${nodeEnv}.example a .env.${nodeEnv} y complete los valores.`
    );
}

const port = Number(process.env.PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT debe ser un número entre 1 y 65535.');
}

let apiUrl;

try {
    apiUrl = new URL(process.env.API_URL);
} catch {
    throw new Error('API_URL debe ser una URL válida, por ejemplo http://localhost:4000.');
}

if (!['http:', 'https:'].includes(apiUrl.protocol)) {
    throw new Error('API_URL debe usar http o https.');
}

const mongodbUri = process.env.MONGODB_URI.trim();

if (!/^mongodb(\+srv)?:\/\//.test(mongodbUri)) {
    throw new Error('MONGODB_URI debe comenzar con mongodb:// o mongodb+srv://.');
}

const databaseName = mongodbUri
    .replace(/^mongodb(\+srv)?:\/\//, '')
    .split('/')[1]
    ?.split('?')[0];

if (!databaseName) {
    throw new Error(
        `MONGODB_URI debe incluir el nombre de la base de datos, por ejemplo mongodb://127.0.0.1:27017/appcenar_${nodeEnv === 'qa' ? 'qa' : 'dev'}.`
    );
}

module.exports = Object.freeze({
    nodeEnv,
    port,
    sessionSecret: process.env.SESSION_SECRET,
    apiUrl: apiUrl.href.replace(/\/+$/, ''),
    mongodbUri
});
