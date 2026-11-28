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
    loginValidator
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

module.exports = router;