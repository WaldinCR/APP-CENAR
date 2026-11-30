const favoriteService = require('../services/favoriteService');

const SUCCESS_MESSAGES = {
    added: 'El comercio se agregó a sus favoritos.',
    removed: 'El comercio se quitó de sus favoritos.'
};

async function getFavorites(req, res, next) {
    try {
        const favorites = await favoriteService.getAll(req.client);

        return res.render('client/favorites/index', {
            title: 'Mis favoritos',
            favorites,
            success: SUCCESS_MESSAGES[req.query.status] || null
        });

    } catch (error) {
        return next(error);
    }
}

async function postAddFavorite(req, res, next) {
    try {
        const added = await favoriteService.add(
            req.client,
            req.params.commerceId
        );

        if (!added) {
            return next();
        }

        return res.redirect('/client/favorites?status=added');

    } catch (error) {
        return next(error);
    }
}

async function postRemoveFavorite(req, res, next) {
    try {
        const removed = await favoriteService.remove(
            req.client,
            req.params.commerceId
        );

        if (!removed) {
            return next();
        }

        return res.redirect('/client/favorites?status=removed');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getFavorites,
    postAddFavorite,
    postRemoveFavorite
};
