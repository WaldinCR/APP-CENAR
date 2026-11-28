const {
    getHomeByRole
} = require('../utils/roleRedirect');

function requireAuth(req, res, next) {
    if (!req.session.user || !req.session.token) {
        return res.redirect('/auth/login');
    }

    next();
}

function requireGuest(req, res, next) {
    if (req.session.user && req.session.token) {
        const home = getHomeByRole(
            req.session.user.role
        );

        if (home) {
            return res.redirect(home);
        }
    }

    next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.session.user || !req.session.token) {
            return res.redirect('/auth/login');
        }

        if (!roles.includes(req.session.user.role)) {
            return res.status(403).render('errors/403', {
                title: 'Acceso denegado'
            });
        }

        next();
    };
}

module.exports = {
    requireAuth,
    requireGuest,
    requireRole
};