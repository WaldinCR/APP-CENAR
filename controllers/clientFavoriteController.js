const favoriteService = require('../services/favoriteService');

const RETURN_PATH = /^\/client\/commerces(\/[a-f0-9]{24})?(\?[\w=&%.+-]*)?$/;

function redirectAfterChange(req, res, status) {
    const { returnTo } = req.body;

    if (typeof returnTo === 'string' && RETURN_PATH.test(returnTo)) {
        return res.redirect(returnTo);
    }

    return res.redirect(`/client/favorites?status=${status}`);
}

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

        return redirectAfterChange(req, res, 'added');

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

        return redirectAfterChange(req, res, 'removed');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getFavorites,
    postAddFavorite,
    postRemoveFavorite
};
