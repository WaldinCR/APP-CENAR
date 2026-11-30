const mongoose = require('mongoose');

const {
    Commerce,
    Favorite
} = require('../models');

async function getAll(client) {
    const favorites = await Favorite.find({ client: client._id })
        .populate('commerce', 'name logo')
        .sort({ createdAt: -1 })
        .lean();

    return favorites
        .filter(favorite => favorite.commerce)
        .map(favorite => ({
            commerceId: String(favorite.commerce._id),
            name: favorite.commerce.name,
            logo: favorite.commerce.logo
        }));
}

async function add(client, commerceId) {
    if (!mongoose.isValidObjectId(commerceId)) {
        return false;
    }

    const exists = await Commerce.exists({ _id: commerceId });

    if (!exists) {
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
