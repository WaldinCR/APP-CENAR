const mongoose = require('mongoose');

const { Order } = require('../models');

const {
    formatMoney,
    formatDateTime,
    orderStatusDisplay
} = require('../utils/formatters');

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

async function getOrders(client) {
    const orders = await Order.find({ client: client._id })
        .populate('commerce', 'name logo')
        .sort({ createdAt: -1 })
        .lean();

    return orders.map(mapOrderSummary);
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

module.exports = {
    getOrders,
    getOrderDetail
};
