const mongoose = require('mongoose');

const { Favorite } = require('../models');

const {
    getActiveCommerce,
    getActiveCommerceUserIds
} = require('./clientCommerceService');

async function getAll(client) {
    const favorites = await Favorite.find({ client: client._id })
        .populate('commerce', 'name logo user')
        .sort({ createdAt: -1 })
        .lean();

    const commerces = favorites
        .map(favorite => favorite.commerce)
        .filter(Boolean);

    const activeUsers = await getActiveCommerceUserIds(commerces);

    return favorites
        .filter(favorite =>
            favorite.commerce &&
            activeUsers.has(String(favorite.commerce.user))
        )
        .map(favorite => ({
            commerceId: String(favorite.commerce._id),
            name: favorite.commerce.name,
            logo: favorite.commerce.logo
        }));
}

async function add(client, commerceId) {
    if (!await getActiveCommerce(commerceId)) {
        return false;
    }

    try {
        await Favorite.updateOne(
            { client: client._id, commerce: commerceId },
            { $setOnInsert: { client: client._id, commerce: commerceId } },
            { upsert: true }
        );
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }
    }

    return true;
}

async function remove(client, commerceId) {
    if (!mongoose.isValidObjectId(commerceId)) {
        return false;
    }

    await Favorite.deleteOne({
        client: client._id,
        commerce: commerceId
    });

    return true;
}

module.exports = {
    getAll,
    add,
    remove
};
