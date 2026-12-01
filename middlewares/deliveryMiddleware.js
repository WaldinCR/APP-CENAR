const mongoose = require('mongoose');

const {
    User,
    ROLES
} = require('../models');

async function loadDelivery(req, res, next) {
    try {
        const userId = req.session.user?.id;

        const delivery = mongoose.isValidObjectId(userId)
            ? await User.findOne({
                _id: userId,
                role: ROLES.DELIVERY,
                isActive: true
            }).select('_id').lean()
            : null;

        if (!delivery) {
            return res.status(403).render('errors/403', {
                title: 'Acceso denegado'
            });
        }

        req.delivery = delivery;

        return next();

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    loadDelivery
};
