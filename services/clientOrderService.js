const mongoose = require('mongoose');

const {
    Address,
    Order,
    Product,
    ORDER_STATUS
} = require('../models');

const { getItbis } = require('./configurationService');

const { roundMoney } = require('./cartService');

const {
    formatMoney,
    formatDateTime,
    orderStatusDisplay
} = require('../utils/formatters');

const { paginate } = require('../utils/pagination');

function mapOrderSummary(order) {
    const status = orderStatusDisplay(order.status);

    return {
        id: String(order._id),
        commerceName: order.commerce?.name || 'Comercio no disponible',
        commerceLogo: order.commerce?.logo || null,
        statusLabel: status.label,
        statusBadge: status.badge,
        total: formatMoney(order.total),
        productCount: order.items.reduce(
            (sum, item) => sum + item.quantity,
            0
        ),
        createdAt: formatDateTime(order.createdAt)
    };
}

async function getOrders(client, requestedPage) {
    const filter = { client: client._id };
    const total = await Order.countDocuments(filter);
    const { skip, limit, view } = paginate(requestedPage, total, '/client/orders');

    const orders = await Order.find(filter)
        .select('commerce status total items.quantity createdAt')
        .populate('commerce', 'name logo')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    return {
        orders: orders.map(mapOrderSummary),
        pagination: view
    };
}

async function getOrderDetail(client, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const order = await Order.findOne({ _id: id, client: client._id })
        .populate('commerce', 'name logo')
        .lean();

    if (!order) {
        return null;
    }

    return {
        ...mapOrderSummary(order),
        items: order.items.map(item => ({
            name: item.name,
            image: item.image,
            quantity: item.quantity,
            price: formatMoney(item.price)
        })),
        subtotal: formatMoney(order.subtotal),
        itbisPercentage: order.itbisPercentage,
        itbisAmount: formatMoney(order.itbisAmount),
        deliveryAddress: order.deliveryAddress
    };
}

function businessError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function createOrder(client, commerce, productIds, addressId) {
    if (!productIds.length) {
        throw businessError(400, 'Su pedido no tiene productos.');
    }

    const address = mongoose.isValidObjectId(addressId)
        ? await Address.findOne({ _id: addressId, client: client._id }).lean()
        : null;

    if (!address) {
        throw businessError(422, 'Seleccione una dirección de entrega válida.');
    }

    const products = await Product.find({
        _id: { $in: productIds },
        commerce: commerce._id,
        isActive: true
    }).lean();

    if (products.length !== productIds.length) {
        throw businessError(
            409,
            'Algunos productos ya no están disponibles. Revise su pedido.'
        );
    }

    const { value: itbisPercentage } = await getItbis();

    if (!Number.isFinite(itbisPercentage) || itbisPercentage < 0) {
        throw new Error('La configuración de ITBIS no es válida.');
    }

    const subtotal = roundMoney(
        products.reduce((sum, product) => sum + product.price, 0)
    );

    const itbisAmount = roundMoney(subtotal * itbisPercentage / 100);

    const order = await Order.create({
        client: client._id,
        commerce: commerce._id,
        address: address._id,
        deliveryAddress: {
            label: address.label,
            street: address.street,
            sector: address.sector,
            city: address.city,
            reference: address.reference
        },
        items: products.map(product => ({
            product: product._id,
            name: product.name,
            image: product.image,
            price: product.price,
            quantity: 1
        })),
        subtotal,
        itbisPercentage,
        itbisAmount,
        total: roundMoney(subtotal + itbisAmount),
        status: ORDER_STATUS.PENDING
    });

    return String(order._id);
}

module.exports = {
    getOrders,
    getOrderDetail,
    createOrder
};
