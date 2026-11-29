const mongoose = require('mongoose');

const { Commerce } = require('../models');

async function loadCommerce(req, res, next) {
    try {
        const userId = req.session.user?.id;

        const commerce = mongoose.isValidObjectId(userId)
            ? await Commerce.findOne({ user: userId }).lean()
            : null;

        if (!commerce) {
            return res.status(403).render('errors/403', {
                title: 'Acceso denegado'
            });
        }

        req.commerce = commerce;

        return next();

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    loadCommerce
};
