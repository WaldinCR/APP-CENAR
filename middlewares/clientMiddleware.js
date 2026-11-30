const mongoose = require('mongoose');

const {
    User,
    ROLES
} = require('../models');

async function loadClient(req, res, next) {
    try {
        const userId = req.session.user?.id;

        const client = mongoose.isValidObjectId(userId)
            ? await User.findOne({
                _id: userId,
                role: ROLES.CLIENT,
                isActive: true
            }).select('_id').lean()
            : null;

        if (!client) {
            return res.status(403).render('errors/403', {
                title: 'Acceso denegado'
            });
        }

        req.client = client;

        return next();

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    loadClient
};
