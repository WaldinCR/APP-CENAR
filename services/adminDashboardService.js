const {
    User,
    Order,
    Product,
    ROLES
} = require('../models');

async function getDashboard() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Santo_Domingo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const date = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    const startOfDay = new Date(
        `${date.year}-${date.month}-${date.day}T00:00:00-04:00`
    );

    const endOfDay = new Date(
        startOfDay.getTime() + 24 * 60 * 60 * 1000
    );

    const [
        totalOrders,
        todayOrders,
        totalProducts,
        activeClients,
        inactiveClients,
        activeDeliveries,
        inactiveDeliveries,
        activeCommerces,
        inactiveCommerces
    ] = await Promise.all([
        Order.countDocuments(),

        Order.countDocuments({
            createdAt: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        }),

        Product.countDocuments(),

        User.countDocuments({
            role: ROLES.CLIENT,
            isActive: true
        }),

        User.countDocuments({
            role: ROLES.CLIENT,
            isActive: false
        }),

        User.countDocuments({
            role: ROLES.DELIVERY,
            isActive: true
        }),

        User.countDocuments({
            role: ROLES.DELIVERY,
            isActive: false
        }),

        User.countDocuments({
            role: ROLES.COMMERCE,
            isActive: true
        }),

        User.countDocuments({
            role: ROLES.COMMERCE,
            isActive: false
        })
    ]);

    return {
        totalOrders,
        todayOrders,
        totalProducts,
        activeClients,
        inactiveClients,
        activeDeliveries,
        inactiveDeliveries,
        activeCommerces,
        inactiveCommerces
    };
}

module.exports = {
    getDashboard
};