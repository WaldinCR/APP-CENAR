const clientOrderService = require(
    '../services/clientOrderService'
);

async function getOrders(req, res, next) {
    try {
        const orders = await clientOrderService.getOrders(req.client);

        return res.render('client/orders/index', {
            title: 'Mis pedidos',
            orders
        });

    } catch (error) {
        return next(error);
    }
}

async function getOrderDetail(req, res, next) {
    try {
        const order = await clientOrderService.getOrderDetail(
            req.client,
            req.params.id
        );

        if (!order) {
            return next();
        }

        return res.render('client/orders/detail', {
            title: 'Detalle del pedido',
            order
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getOrders,
    getOrderDetail
};
