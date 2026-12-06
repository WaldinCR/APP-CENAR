const mongoose = require('mongoose');

const {
    Order,
    User,
    ROLES,
    ORDER_STATUS
} = require('../models');

const {
    formatMoney,
    formatDateTime,
    orderStatusDisplay
} = require('../utils/formatters');

const { paginate } = require('../utils/pagination');

function businessError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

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

async function getOrders(delivery, requestedPage) {
    const filter = { delivery: delivery._id };
    const total = await Order.countDocuments(filter);
    const { skip, limit, view } = paginate(requestedPage, total, '/delivery');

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

async function getOrderDetail(delivery, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const order = await Order.findOne({ _id: id, delivery: delivery._id })
        .populate('commerce', 'name logo')
        .lean();

    if (!order) {
        return null;
    }

    const inProgress = order.status === ORDER_STATUS.IN_PROGRESS;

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
        deliveryAddress: inProgress ? order.deliveryAddress : null,
        canComplete: inProgress
    };
}

async function releaseIfFree(delivery) {
    const busy = await Order.exists({
        delivery: delivery._id,
        status: ORDER_STATUS.IN_PROGRESS
    });

    if (!busy) {
        await User.updateOne(
            { _id: delivery._id, role: ROLES.DELIVERY },
            { isAvailable: true }
        );
    }
}

async function completeOrder(delivery, id) {
    if (!mongoose.isValidObjectId(id)) {
        return false;
    }

    const updated = await Order.findOneAndUpdate(
        {
            _id: id,
            delivery: delivery._id,
            status: ORDER_STATUS.IN_PROGRESS
        },
        {
            status: ORDER_STATUS.COMPLETED,
            completedAt: new Date()
        },
        { returnDocument: 'after' }
    ).lean();

    if (updated) {
        await releaseIfFree(delivery);
        return true;
    }

    const exists = await Order.exists({ _id: id, delivery: delivery._id });

    if (!exists) {
        return false;
    }

    await releaseIfFree(delivery);

    throw businessError(400, 'Este pedido ya fue completado.');
}

module.exports = {
    getOrders,
    getOrderDetail,
    completeOrder
};
