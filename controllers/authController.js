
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
    let success = null;

    if (req.query.registered === '1') {
        success = 'Registro completado. Revise su correo para activar su cuenta.';
    }

    if (req.query.activated === '1') {
        success = 'Su cuenta fue activada correctamente. Ya puede iniciar sesion.';
    }

    if (req.query.reset === '1') {
        success = 'Su contrasena fue actualizada correctamente.';
    }

    return res.render('auth/login', {
        authPage: true,
        title: 'Iniciar sesion',
        success
    });
}

async function postLogin(req, res, next) {
    const errors = validationResult(req);

    const email = typeof req.body.email === 'string'
        ? req.body.email
        : '';

    if (!errors.isEmpty()) {
        return res.status(422).render('auth/login', {
            authPage: true,
            title: 'Iniciar sesion',
            errors: errors.array().map(({ msg, path }) => ({
                msg,
                path
            })),
            email
        });
    }

    try {
        const result = await authService.login({
            email,
            password: req.body.password
        });

        const role = normalizeRole(result.user.role);

        const home = getHomeByRole(role);

        if (!home) {
            return res.status(403).render('auth/login', {
                authPage: true,
                title: 'Iniciar sesion',
                error: 'El usuario no tiene un rol valido.',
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
        req.session.passwordVersion = result.passwordVersion;
        await saveSession(req);

        return res.redirect(home);

    } catch (error) {
        if ([400, 401, 403].includes(error.status)) {
            return res.status(error.status).render('auth/login', {
                authPage: true,
                title: 'Iniciar sesion',
                error: error.message,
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
        authPage: true,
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
            authPage: true,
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
                    authPage: true,
                    title: 'Crear cuenta',
                    error: error.message,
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
        authPage: true,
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
                error: error.message,
                form
            });
        }

        return next(error);
    }
}

async function activateAccount(req, res, next) {
    try {
        await authService.activateAccount(
            req.query.token
        );

        return res.redirect(
            '/auth/login?activated=1'
        );

    } catch (error) {
        if (error.status === 400) {
            return res.status(400).render('auth/login', {
                authPage: true,
                title: 'Activacion de cuenta',
                error: error.message
            });
        }

        return next(error);
    }
}

function getForgotPassword(req, res) {
    return res.render('auth/forgot-password', {
        authPage: true,
        title: 'Recuperar contrasena'
    });
}

async function postForgotPassword(req, res, next) {
    const errors = validationResult(req);

    const identifier = typeof req.body.identifier === 'string'
        ? req.body.identifier
        : '';

    if (!errors.isEmpty()) {
        return res.status(422).render('auth/forgot-password', {
            authPage: true,
            title: 'Recuperar contrasena',
            errors: errors.array().map(({ msg, path }) => ({
                msg,
                path
            })),
            identifier
        });
    }

    try {
        await authService.forgotPassword(identifier);

        return res.render('auth/forgot-password', {
            authPage: true,
            title: 'Recuperar contrasena',
            success: 'Si existe una cuenta asociada, recibira un correo con las instrucciones.'
        });

    } catch (error) {
        if (error.status === 503) {
            return res.status(503).render('auth/forgot-password', {
                authPage: true,
                title: 'Recuperar contrasena',
                error: 'El servicio de correo no esta disponible.'
            });
        }

        return next(error);
    }
}

async function getResetPassword(req, res, next) {
    try {
        const token = req.query.token;

        const valid = await authService.isResetTokenValid(token);

        return res.status(valid ? 200 : 400)
            .render('auth/reset-password', {
                authPage: true,
                title: 'Restablecer contrasena',
                token: valid ? token : null,
                invalidToken: !valid,
                error: valid
                    ? null
                    : 'El enlace es invalido, ha expirado o ya fue utilizado.'
            });

    } catch (error) {
        return next(error);
    }
}

async function postResetPassword(req, res, next) {
    const errors = validationResult(req);

    const { token, password, confirmPassword } = req.body;

    try {
        const valid = await authService.isResetTokenValid(token);

        if (!valid) {
            return res.status(400).render('auth/reset-password', {
                authPage: true,
                title: 'Restablecer contrasena',
                invalidToken: true,
                error: 'El enlace es invalido, ha expirado o ya fue utilizado.'
            });
        }

        if (!errors.isEmpty()) {
            return res.status(422).render('auth/reset-password', {
                authPage: true,
                title: 'Restablecer contrasena',
                errors: errors.array().map(({ msg, path }) => ({
                    msg,
                    path
                })),
                token
            });
        }

        await authService.resetPassword(
            token,
            password,
            confirmPassword
        );

        return res.redirect('/auth/login?reset=1');

    } catch (error) {
        if (error.status === 400) {
            return res.status(400).render('auth/reset-password', {
                authPage: true,
                title: 'Restablecer contrasena',
                invalidToken: true,
                error: error.message
            });
        }

        return next(error);
    }
}

function getResendActivation(req, res) {
    return res.render('auth/resend-activation', {
        authPage: true,
        title: 'Reenviar activacion'
    });
}

async function postResendActivation(req, res, next) {
    const errors = validationResult(req);

    const identifier = typeof req.body.identifier === 'string'
        ? req.body.identifier
        : '';

    if (!errors.isEmpty()) {
        return res.status(422).render('auth/resend-activation', {
            authPage: true,
            title: 'Reenviar activacion',
            identifier,
            errors: errors.array().map(({ msg, path }) => ({
                msg,
                path
            }))
        });
    }

    try {
        await authService.resendActivation(identifier);

        return res.render('auth/resend-activation', {
            authPage: true,
            title: 'Reenviar activacion',
            success: 'Si su cuenta esta pendiente de activacion, recibira un nuevo enlace.'
        });

    } catch (error) {
        if (error.status === 503) {
            return res.status(503).render('auth/resend-activation', {
                authPage: true,
                title: 'Reenviar activacion',
                error: 'El servicio de correo no esta disponible.'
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
    postRegisterCommerce,
    activateAccount,
    getForgotPassword,
    postForgotPassword,
    getResetPassword,
    postResetPassword,
    getResendActivation,
    postResendActivation
};