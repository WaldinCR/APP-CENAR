const mongoose = require('mongoose');

const { Product } = require('../models');

const { formatMoney } = require('../utils/formatters');

const MAX_CART_ITEMS = 50;

function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getProductIds(session, commerce) {
    const cart = session.cart;

    if (!cart || cart.commerceId !== String(commerce._id)) {
        return [];
    }

    return Array.isArray(cart.productIds) ? cart.productIds : [];
}

async function getCart(session, commerce) {
    const productIds = getProductIds(session, commerce);

    if (!productIds.length) {
        return { items: [], productIds: [], subtotal: 0 };
    }

    const products = await Product.find({
        _id: { $in: productIds },
        commerce: commerce._id,
        isActive: true
    }).lean();

    const byId = new Map(
        products.map(product => [String(product._id), product])
    );

    const items = productIds
        .filter(id => byId.has(id))
        .map(id => byId.get(id));

    if (items.length !== productIds.length) {
        session.cart = {
            commerceId: String(commerce._id),
            productIds: items.map(product => String(product._id))
        };
    }

    return {
        items,
        productIds: items.map(product => String(product._id)),
        subtotal: roundMoney(
            items.reduce((sum, product) => sum + product.price, 0)
        )
    };
}

function mapCartView(cart) {
    return {
        items: cart.items.map(product => ({
            id: String(product._id),
            name: product.name,
            price: formatMoney(product.price)
        })),
        count: cart.items.length,
        subtotal: formatMoney(cart.subtotal)
    };
}

async function addProduct(session, commerce, productId) {
    if (!mongoose.isValidObjectId(productId)) {
        return false;
    }

    const exists = await Product.exists({
        _id: productId,
        commerce: commerce._id,
        isActive: true
    });

    if (!exists) {
        return false;
    }

    const productIds = getProductIds(session, commerce);

    if (
        !productIds.includes(String(productId)) &&
        productIds.length < MAX_CART_ITEMS
    ) {
        session.cart = {
            commerceId: String(commerce._id),
            productIds: [...productIds, String(productId)]
        };
    }

    return true;
}

function removeProduct(session, commerce, productId) {
    const productIds = getProductIds(session, commerce);

    session.cart = {
        commerceId: String(commerce._id),
        productIds: productIds.filter(id => id !== String(productId))
    };
}

function clear(session) {
    delete session.cart;
}

module.exports = {
    roundMoney,
    getCart,
    mapCartView,
    addProduct,
    removeProduct,
    clear
};
