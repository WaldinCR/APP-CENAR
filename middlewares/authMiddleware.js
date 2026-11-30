const crypto = require('crypto');
const mongoose = require('mongoose');

const { User } = require('../models');

const {
    getHomeByRole,
    normalizeRole
} = require('../utils/roleRedirect');

async function refreshSession(req, res, next) {
    const sessionUser = req.session.user;

    if (!sessionUser) {
        return next();
    }

    try {
        const user = mongoose.isObjectIdOrHexString(sessionUser.id)
            ? await User.findById(sessionUser.id)
                .select('role isActive +password')
                .lean()
            : null;

        const passwordVersion = user?.password
            ? crypto.createHash('sha256')
                .update(user.password)
                .digest('hex')
            : null;

        if (
            !user ||
            !user.isActive ||
            normalizeRole(user.role) !== sessionUser.role ||
            !passwordVersion ||
            passwordVersion !== req.session.passwordVersion
        ) {
            delete req.session.user;
            delete req.session.token;
            delete req.session.passwordVersion;
        }

        return next();

    } catch (error) {
        return next(error);
    }
}

function requireAuth(req, res, next) {
    if (!req.session.user?.id) {
        return res.redirect('/auth/login');
    }

    return next();
}

function requireGuest(req, res, next) {
    if (req.session.user?.id) {
        const home = getHomeByRole(
            req.session.user.role
        );

        if (home) {
            return res.redirect(home);
        }
    }

    return next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.session.user?.id) {
            return res.redirect('/auth/login');
        }

        if (!roles.includes(req.session.user.role)) {
            return res.status(403).render('errors/403', {
                title: 'Acceso denegado'
            });
        }

        return next();
    };
}

module.exports = {
    refreshSession,
    requireAuth,
    requireGuest,
    requireRole
};