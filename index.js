
const env = require('./config/env');

const {
    connectDatabase,
    disconnectDatabase
} = require('./config/db');

const express = require('express');
const path = require('path');
const session = require('express-session');
const mongoose = require('mongoose');
const { MongoStore } = require('connect-mongo');
const helmet = require('helmet');

const {
    engine
} = require('express-handlebars');

const authRoutes = require('./routes/authRoutes');

const adminDashboardRoutes = require(
    './routes/adminDashboardRoutes'
);

const adminConfigurationRoutes = require(
    './routes/adminConfigurationRoutes'
);

const adminCommerceTypeRoutes = require(
    './routes/adminCommerceTypeRoutes'
);

const commerceRoutes = require('./routes/commerceRoutes');

const clientRoutes = require('./routes/clientRoutes');

const deliveryRoutes = require('./routes/deliveryRoutes');

const upload = require('./middlewares/uploadMiddleware');

const { serveUpload } = require('./utils/fileStorage');

const profileRoutes = require('./routes/profileRoutes');

const adminUsersRoutes = require(
    './routes/adminUsersRoutes'
);

const adminMaintenanceRoutes = require(
    './routes/adminMaintenanceRoutes'
);

const {
    refreshSession,
    requireGuest,
    requireRole
} = require('./middlewares/authMiddleware');

const singleValueBody = require(
    './middlewares/singleValueMiddleware'
);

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

const PORT = env.port;

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 2;

const { isProduction } = env;

app.disable('x-powered-by');

// Detrás del proxy HTTPS de la plataforma: cookie secure y límites por IP real del cliente
if (isProduction) {
    app.set('trust proxy', 1);
}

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
    defaultLayout: 'layout',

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

app.use('/uploads', serveUpload);

app.use('/bootstrap', express.static(
    path.join(
        __dirname,
        'node_modules/bootstrap/dist'
    )
));

app.use(session({
    name: 'appcenar.sid',

    secret: env.sessionSecret,

    resave: false,

    saveUninitialized: false,

    store: MongoStore.create({
        clientPromise: mongoose.connection
            .asPromise()
            .then(connection => connection.getClient()),
        collectionName: 'sessions',
        ttl: SESSION_MAX_AGE_MS / 1000
    }),

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE_MS
    }
}));

app.use(refreshSession);

app.use((req, res, next) => {
    res.locals.currentUser =
        req.session.user || null;

    res.locals.isAdmin =
        req.session.user?.role === 'admin';

    res.locals.isCommerce =
        req.session.user?.role === 'commerce';

    res.locals.isClient =
        req.session.user?.role === 'client';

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

app.post(
    [
        '/admin/commerce-types/create',
        '/admin/commerce-types/:id/edit'
    ],
    requireRole('admin'),
    upload.single('icon')
);

app.post(
    [
        '/commerce/products/create',
        '/commerce/products/:id/edit'
    ],
    requireRole('commerce'),
    upload.single('image')
);

app.post(
    '/profile',
    requireRole('client', 'delivery', 'commerce'),
    upload.single('image')
);

app.use(singleValueBody);

app.use(csrfProtection);

app.get('/', (req, res) => {
    if (req.session.user?.id) {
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

app.use('/admin/configuration', adminConfigurationRoutes);

app.use('/admin/commerce-types', adminCommerceTypeRoutes);

app.use('/admin/users', adminUsersRoutes);

app.use('/admin/administrators', adminMaintenanceRoutes);

app.use('/admin', adminDashboardRoutes);

app.use('/commerce', commerceRoutes);

app.use('/client', clientRoutes);

app.use('/delivery', deliveryRoutes);

app.use('/profile', profileRoutes);


app.use(notFound);

app.use(errorHandler);

async function start() {
    const databaseName = await connectDatabase();

    const server = app.listen(PORT, () => {
        console.log(
            `AppCenar (${env.nodeEnv}) ejecutándose en http://localhost:${PORT} con la base de datos "${databaseName}"`
        );
    });

    server.on('error', (error) => {
        console.error('Error del servidor:', error);
        process.exit(1);
    });

    const shutdown = () => {
        server.close(async () => {
            await disconnectDatabase();
            process.exit(0);
        });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

start().catch(error => {
    console.error(error.message);
    process.exit(1);
});
