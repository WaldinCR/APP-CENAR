const express = require('express');

const {
    rateLimit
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
    registerCommerceValidator
} = require('../validators/authValidator');

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    handler: (req, res) => {
        return res.status(429).render('auth/login', {
            layout: 'auth',
            title: 'Iniciar sesión',
            error: 'Demasiados intentos. Intente nuevamente más tarde.'
        });
    }
});

router.get(
    '/login',
    requireGuest,
    authController.getLogin
);

router.post(
    '/login',
    requireGuest,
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

module.exports = router;