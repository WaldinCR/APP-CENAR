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

const MAX_ASSIGN_ATTEMPTS = 3;

function businessError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function noDeliveryError() {
    return businessError(
        409,
        'No hay delivery disponible en este momento, intente más tarde.'
    );
}

function notPendingError() {
    return businessError(400, 'El pedido ya no está pendiente.');
}

function mapOrderSummary(order, commerce) {
    const status = orderStatusDisplay(order.status);

    return {
        id: String(order._id),
        commerceName: commerce.name,
        commerceLogo: commerce.logo,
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

async function getOrders(commerce, requestedPage) {
    const filter = { commerce: commerce._id };
    const total = await Order.countDocuments(filter);
    const { skip, limit, view } = paginate(requestedPage, total, '/commerce');

    const orders = await Order.find(filter)
        .select('status total items.quantity createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    return {
        orders: orders.map(order => mapOrderSummary(order, commerce)),
        pagination: view
    };
}

async function getOrderDetail(commerce, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const order = await Order.findOne({ _id: id, commerce: commerce._id })
        .populate('delivery', 'firstName lastName')
        .lean();

    if (!order) {
        return null;
    }

    return {
        ...mapOrderSummary(order, commerce),
        items: order.items.map(item => ({
            name: item.name,
            image: item.image,
            quantity: item.quantity,
            price: formatMoney(item.price)
        })),
        subtotal: formatMoney(order.subtotal),
        itbisPercentage: order.itbisPercentage,
        itbisAmount: formatMoney(order.itbisAmount),
        deliveryName: order.delivery
            ? `${order.delivery.firstName} ${order.delivery.lastName}`
            : null,
        canAssignDelivery: order.status === ORDER_STATUS.PENDING
    };
}

async function releaseDelivery(deliveryId) {
    await User.updateOne(
        { _id: deliveryId, role: ROLES.DELIVERY },
        { isAvailable: true }
    );
}

async function reserveDelivery() {
    return User.findOneAndUpdate(
        {
            role: ROLES.DELIVERY,
            isActive: true,
            isAvailable: true
        },
        { isAvailable: false },
        {
            sort: { createdAt: 1 },
            returnDocument: 'after'
        }
    ).lean();
}

async function assignDelivery(commerce, id) {
    if (!mongoose.isValidObjectId(id)) {
        return false;
    }

    const order = await Order.findOne({ _id: id, commerce: commerce._id })
        .select('status')
        .lean();

    if (!order) {
        return false;
    }

    if (order.status !== ORDER_STATUS.PENDING) {
        throw notPendingError();
    }

    for (let attempt = 0; attempt < MAX_ASSIGN_ATTEMPTS; attempt += 1) {
        const delivery = await reserveDelivery();

        if (!delivery) {
            throw noDeliveryError();
        }

        let updated;

        try {
            updated = await Order.findOneAndUpdate(
                {
                    _id: id,
                    commerce: commerce._id,
                    status: ORDER_STATUS.PENDING
                },
                {
                    status: ORDER_STATUS.IN_PROGRESS,
                    delivery: delivery._id,
                    assignedAt: new Date()
                },
                { returnDocument: 'after' }
            ).lean();
        } catch (error) {
            await releaseDelivery(delivery._id);

            if (error.code === 11000) {
                continue;
            }

            throw error;
        }

        if (!updated) {
            await releaseDelivery(delivery._id);
            throw notPendingError();
        }

        return true;
    }

    throw noDeliveryError();
}

module.exports = {
    getOrders,
    getOrderDetail,
    assignDelivery
};
