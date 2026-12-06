const deliveryOrderService = require(
    '../services/deliveryOrderService'
);

async function getHome(req, res, next) {
    try {
        const { orders, pagination } = await deliveryOrderService.getOrders(
            req.delivery,
            req.query.page
        );

        return res.render('delivery/home', {
            title: 'Mis entregas',
            orders,
            pagination
        });

    } catch (error) {
        return next(error);
    }
}

async function renderOrderDetail(req, res, options = {}) {
    const order = await deliveryOrderService.getOrderDetail(
        req.delivery,
        req.params.id
    );

    if (!order) {
        return false;
    }

    res.status(options.status || 200).render('delivery/order-detail', {
        title: 'Detalle del pedido',
        order,
        error: options.error,
        success: options.success
    });

    return true;
}

async function getOrderDetail(req, res, next) {
    try {
        const rendered = await renderOrderDetail(req, res, {
            success: req.query.completed === '1'
                ? 'Pedido completado. Ya está disponible para otra entrega.'
                : null
        });

        return rendered ? undefined : next();

    } catch (error) {
        return next(error);
    }
}

async function postCompleteOrder(req, res, next) {
    try {
        const found = await deliveryOrderService.completeOrder(
            req.delivery,
            req.params.id
        );

        if (!found) {
            return next();
        }

        return res.redirect(`/delivery/orders/${req.params.id}?completed=1`);

    } catch (error) {
        if (error.status === 400) {
            try {
                const rendered = await renderOrderDetail(req, res, {
                    status: 400,
                    error: error.message
                });

                return rendered ? undefined : next();

            } catch (renderError) {
                return next(renderError);
            }
        }

        return next(error);
    }
}

module.exports = {
    getHome,
    getOrderDetail,
    postCompleteOrder
};
