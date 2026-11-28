const {
    validationResult
} = require('express-validator');

const authService = require('../services/authService');

const {
    normalizeRole,
    getHomeByRole
} = require('../utils/roleRedirect');

const {
    regenerateSession,
    saveSession,
    destroySession
} = require('../utils/sessionUtils');

function getLogin(req, res) {
    return res.render('auth/login', {
        layout: 'auth',
        title: 'Iniciar sesión'
    });
}

async function postLogin(req, res, next) {
    const errors = validationResult(req);

    const email = typeof req.body.email === 'string'
        ? req.body.email
        : '';

    if (!errors.isEmpty()) {
        return res.status(422).render('auth/login', {
            layout: 'auth',
            title: 'Iniciar sesión',
            errors: errors.array(),
            email
        });
    }

    try {
        const result = await authService.login({
            email,
            password: req.body.password
        });

        const role = normalizeRole(
            result?.user?.role
        );

        const home = getHomeByRole(role);

        if (
            !result?.user?.id ||
            typeof result.token !== 'string' ||
            !result.token ||
            !home
        ) {
            return res.status(502).render('auth/login', {
                layout: 'auth',
                title: 'Iniciar sesión',
                error: 'Respuesta de autenticación no válida.',
                email
            });
        }

        await regenerateSession(req);

        req.session.user = {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role
        };

        req.session.token = result.token;

        await saveSession(req);

        return res.redirect(home);

    } catch (error) {
        const status = error.status ||
            error.response?.status;

        if ([400, 401, 403].includes(status)) {
            return res.status(401).render('auth/login', {
                layout: 'auth',
                title: 'Iniciar sesión',
                error: 'No se pudo iniciar sesión. Verifique sus credenciales y el estado de su cuenta.',
                email
            });
        }

        if (status === 503) {
            return res.status(503).render('auth/login', {
                layout: 'auth',
                title: 'Iniciar sesión',
                error: 'El servicio de autenticación no está disponible.',
                email
            });
        }

        return next(error);
    }
}

async function logout(req, res, next) {
    try {
        await destroySession(req);

        res.clearCookie('appcenar.sid', {
            path: '/'
        });

        return res.redirect('/auth/login');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getLogin,
    postLogin,
    logout
};