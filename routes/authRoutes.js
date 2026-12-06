const express = require('express');

const {
    rateLimit,
    ipKeyGenerator
} = require('express-rate-limit');

const authController = require(
    '../controllers/authController'
);

const {
    requireAuth,
    requireGuest
} = require('../middlewares/authMiddleware');

const {
    loginValidator,
    registerValidator,
    registerCommerceValidator,
    forgotPasswordValidator,
    resetPasswordValidator
} = require('../validators/authValidator');

const router = express.Router();

const loginLimitHandler = (req, res) => {
    return res.status(429).render('auth/login', {
        layout: 'auth',
        title: 'Iniciar sesión',
        error: 'Demasiados intentos. Intente nuevamente más tarde.'
    });
};

// Solo cuentan los intentos fallidos; por IP y cuenta, para que varios usuarios en la misma red no se bloqueen entre sí
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: req => {
        const account = typeof req.body?.email === 'string'
            ? req.body.email.trim().toLowerCase()
            : '';

        return `${ipKeyGenerator(req.ip)}|${account}`;
    },
    handler: loginLimitHandler
});

const loginIpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: false,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: loginLimitHandler
});

router.get(
    '/login',
    requireGuest,
    authController.getLogin
);

router.post(
    '/login',
    requireGuest,
    loginIpLimiter,
    loginLimiter,
    loginValidator,
    authController.postLogin
);

router.post(
    '/logout',
    requireAuth,
    authController.logout
);

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
});

router.get(
    '/register',
    requireGuest,
    authController.getRegister
);

router.post(
    '/register',
    requireGuest,
    registerLimiter,
    registerValidator,
    authController.postRegister
);

router.get(
    '/register-commerce',
    requireGuest,
    authController.getRegisterCommerce
);

router.post(
    '/register-commerce',
    requireGuest,
    registerLimiter,
    registerCommerceValidator,
    authController.postRegisterCommerce
);

router.get(
    '/activate',
    authController.activateAccount
);

const recoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,

    handler: (req, res) => {
        return res.status(429).render('auth/forgot-password', {
            layout: 'auth',
            title: 'Recuperar contrasena',
            error: 'Demasiadas solicitudes. Intente nuevamente mas tarde.'
        });
    }
});

router.get(
    '/forgot-password',
    requireGuest,
    authController.getForgotPassword
);

router.post(
    '/forgot-password',
    requireGuest,
    recoveryLimiter,
    forgotPasswordValidator,
    authController.postForgotPassword
);

router.get(
    '/reset-password',
    requireGuest,
    authController.getResetPassword
);

router.post(
    '/reset-password',
    requireGuest,
    recoveryLimiter,
    resetPasswordValidator,
    authController.postResetPassword
);

const activationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,

    handler: (req, res) => {
        return res.status(429).render('auth/resend-activation', {
            layout: 'auth',
            title: 'Reenviar activacion',
            error: 'Demasiadas solicitudes. Intente nuevamente mas tarde.'
        });
    }
});

router.get(
    '/resend-activation',
    requireGuest,
    authController.getResendActivation
);

router.post(
    '/resend-activation',
    requireGuest,
    activationLimiter,
    forgotPasswordValidator,
    authController.postResendActivation
);

module.exports = router;