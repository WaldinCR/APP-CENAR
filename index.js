require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const helmet = require('helmet');

const {
    engine
} = require('express-handlebars');

const authRoutes = require('./routes/authRoutes');

const adminDashboardRoutes = require(
    './routes/adminDashboardRoutes'
);

const upload = require('./middlewares/uploadMiddleware');

const {
    requireGuest
} = require('./middlewares/authMiddleware');

const csrfProtection = require(
    './middlewares/csrfMiddleware'
);

const {
    notFound,
    errorHandler
} = require('./middlewares/errorMiddleware');

const {
    getHomeByRole
} = require('./utils/roleRedirect');

const app = express();

const PORT = process.env.PORT || 3000;

const isProduction =
    process.env.NODE_ENV === 'production';

const allowedEnvironments = [
    'development',
    'qa',
    'test'
];

if (!allowedEnvironments.includes(process.env.NODE_ENV)) {
    throw new Error(
        'Este entorno requiere un almacenamiento persistente de sesiones.'
    );
}

if (!process.env.SESSION_SECRET) {
    throw new Error(
        'SESSION_SECRET no está configurado.'
    );
}

app.disable('x-powered-by');

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            upgradeInsecureRequests: isProduction
                ? []
                : null
        }
    }
}));

app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main',

    layoutsDir: path.join(
        __dirname,
        'views/layouts'
    ),

    partialsDir: path.join(
        __dirname,
        'views/partials'
    )
}));

app.set('view engine', 'hbs');

app.set(
    'views',
    path.join(__dirname, 'views')
);

app.use(express.urlencoded({
    extended: true,
    limit: '100kb'
}));

app.use(express.json({
    limit: '100kb'
}));

app.use(express.static(
    path.join(__dirname, 'public')
));

app.use('/bootstrap', express.static(
    path.join(
        __dirname,
        'node_modules/bootstrap/dist'
    )
));

app.use(session({
    name: 'appcenar.sid',

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 2
    }
}));

app.use((req, res, next) => {
    res.locals.currentUser =
        req.session.user || null;

    res.locals.currentYear =
        new Date().getFullYear();

    res.set('Cache-Control', 'no-store');

    next();
});

app.post(
    '/auth/register',
    requireGuest,
    upload.single('photo')
);

app.post(
    '/auth/register-commerce',
    requireGuest,
    upload.single('logo')
);

app.use(csrfProtection);

app.get('/', (req, res) => {
    if (req.session.user && req.session.token) {
        const home = getHomeByRole(
            req.session.user.role
        );

        if (home) {
            return res.redirect(home);
        }
    }

    return res.redirect('/auth/login');
});

app.use('/auth', authRoutes);

app.use('/admin', adminDashboardRoutes);

app.use(notFound);

app.use(errorHandler);

const server = app.listen(PORT, () => {
    console.log(
        `AppCenar ejecutándose en http://localhost:${PORT}`
    );
});

server.on('error', (error) => {
    console.error('Error del servidor:', error);
    process.exit(1);
});