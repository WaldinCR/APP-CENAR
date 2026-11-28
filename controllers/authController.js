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
        title: 'Iniciar sesion',
        success: req.query.registered === '1'
            ? 'Registro completado. Revise su correo para activar su cuenta.'
            : null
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

function getRegister(req, res) {
    return res.render('auth/register', {
        layout: 'auth',
        title: 'Crear cuenta'
    });
}

async function postRegister(req, res, next) {
    const errors = validationResult(req);

    const form = {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        phone: req.body.phone,
        email: req.body.email,
        userName: req.body.userName,
        isClient: req.body.role === 'client',
        isDelivery: req.body.role === 'delivery'
    };

    if (!errors.isEmpty()) {
        return res.status(422).render('auth/register', {
            layout: 'auth',
            title: 'Crear cuenta',
            errors: errors.array().map(({ msg, path }) => ({
                msg,
                path
            })),
            form
        });
    }

    try {
        await authService.register(
            req.body,
            req.file
        );

        return res.redirect('/auth/login?registered=1');

    } catch (error) {
        if ([400, 409, 422, 503].includes(error.status)) {
            return res.status(error.status).render(
                'auth/register',
                {
                    layout: 'auth',
                    title: 'Crear cuenta',
                    error: error.status === 503
                        ? 'El servicio de registro no esta disponible.'
                        : 'No se pudo completar el registro. Verifique los datos ingresados.',
                    form
                }
            );
        }

        return next(error);
    }
}

async function renderCommerceRegister(
    res,
    options = {}
) {
    let commerceTypes = [];
    let catalogError = null;

    try {
        commerceTypes = await authService.getCommerceTypes();

        commerceTypes = commerceTypes.map(type => ({
            ...type,
            selected: String(type.id) ===
                options.form?.commerceTypeId
        }));

    } catch {
        catalogError =
            'Los tipos de comercio no estan disponibles actualmente.';
    }

    return res.status(
        options.status || (catalogError ? 503 : 200)
    ).render('auth/register-commerce', {
        layout: 'auth',
        title: 'Registrar comercio',
        commerceTypes,
        form: options.form || {},
        errors: options.errors || [],
        error: options.error || catalogError
    });
}

async function getRegisterCommerce(req, res, next) {
    try {
        return await renderCommerceRegister(res);

    } catch (error) {
        return next(error);
    }
}

async function postRegisterCommerce(req, res, next) {
    const errors = validationResult(req);

    const form = {
        name: req.body.name,
        userName: req.body.userName,
        phone: req.body.phone,
        email: req.body.email,
        commerceTypeId: req.body.commerceTypeId,
        openingTime: req.body.openingTime,
        closingTime: req.body.closingTime
    };

    try {
        if (!errors.isEmpty()) {
            return await renderCommerceRegister(res, {
                status: 422,
                errors: errors.array().map(({ msg, path }) => ({
                    msg,
                    path
                })),
                form
            });
        }

        await authService.registerCommerce(
            req.body,
            req.file
        );

        return res.redirect('/auth/login?registered=1');

    } catch (error) {
        if ([400, 404, 409, 422, 503].includes(error.status)) {
            return await renderCommerceRegister(res, {
                status: error.status,
                error: error.status === 503
                    ? 'El servicio de registro no esta disponible.'
                    : 'No se pudo registrar el comercio. Verifique los datos.',
                form
            });
        }

        return next(error);
    }
}

module.exports = {
    getLogin,
    postLogin,
    logout,
    getRegister,
    postRegister,
    getRegisterCommerce,
    postRegisterCommerce
};