const mongoose = require('mongoose');

const {
    Category,
    Commerce,
    CommerceType,
    Favorite,
    Product,
    User,
    ROLES
} = require('../models');

const { formatMoney } = require('../utils/formatters');

const MAX_SEARCH_LENGTH = 80;

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSearch(value) {
    return typeof value === 'string'
        ? value.trim().slice(0, MAX_SEARCH_LENGTH)
        : '';
}

async function getActiveCommerceUserIds(commerces) {
    const users = await User.find({
        _id: { $in: commerces.map(commerce => commerce.user) },
        role: ROLES.COMMERCE,
        isActive: true
    }).select('_id').lean();

    return new Set(users.map(user => String(user._id)));
}

async function getCommerceTypes() {
    const types = await CommerceType.find()
        .sort({ name: 1 })
        .lean();

    return types.map(type => ({
        id: String(type._id),
        name: type.name,
        icon: type.icon
    }));
}

async function getCommerceType(id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const type = await CommerceType.findById(id).lean();

    return type
        ? { id: String(type._id), name: type.name, icon: type.icon }
        : null;
}

async function getCommerces(client, typeId, rawSearch) {
    const search = normalizeSearch(rawSearch);

    const filter = { commerceType: typeId };

    if (search) {
        filter.name = { $regex: escapeRegex(search), $options: 'i' };
    }

    const [commerces, totalOfType] = await Promise.all([
        Commerce.find(filter).sort({ name: 1 }).lean(),
        Commerce.find({ commerceType: typeId }).select('user').lean()
    ]);

    const activeUsers = await getActiveCommerceUserIds([
        ...commerces,
        ...totalOfType
    ]);

    const visible = commerces.filter(
        commerce => activeUsers.has(String(commerce.user))
    );

    const favorites = await Favorite.find({
        client: client._id,
        commerce: { $in: visible.map(commerce => commerce._id) }
    }).select('commerce').lean();

    const favoriteIds = new Set(
        favorites.map(favorite => String(favorite.commerce))
    );

    return {
        search,
        total: totalOfType.filter(
            commerce => activeUsers.has(String(commerce.user))
        ).length,
        commerces: visible.map(commerce => ({
            id: String(commerce._id),
            name: commerce.name,
            logo: commerce.logo,
            isFavorite: favoriteIds.has(String(commerce._id))
        }))
    };
}

async function getActiveCommerce(id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const commerce = await Commerce.findById(id).lean();

    if (!commerce) {
        return null;
    }

    const active = await User.exists({
        _id: commerce.user,
        role: ROLES.COMMERCE,
        isActive: true
    });

    return active ? commerce : null;
}

async function getCatalog(commerce) {
    const [categories, products] = await Promise.all([
        Category.find({ commerce: commerce._id }).sort({ name: 1 }).lean(),
        Product.find({ commerce: commerce._id, isActive: true })
            .sort({ name: 1 })
            .lean()
    ]);

    return categories
        .map(category => ({
            id: String(category._id),
            name: category.name,
            products: products
                .filter(product => String(product.category) === String(category._id))
                .map(product => ({
                    id: String(product._id),
                    name: product.name,
                    description: product.description,
                    image: product.image,
                    price: formatMoney(product.price)
                }))
        }))
        .filter(category => category.products.length);
}

module.exports = {
    getCatalog,
    getCommerceTypes,
    getCommerceType,
    getCommerces,
    getActiveCommerce,
    getActiveCommerceUserIds
};
