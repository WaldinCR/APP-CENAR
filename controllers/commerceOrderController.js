const commerceOrderService = require(
    '../services/commerceOrderService'
);

async function getHome(req, res, next) {
    try {
        const { orders, pagination } = await commerceOrderService.getOrders(
            req.commerce,
            req.query.page
        );

        return res.render('commerce/home', {
            title: 'Pedidos',
            commerce: req.commerce,
            orders,
            pagination
        });

    } catch (error) {
        return next(error);
    }
}

async function renderOrderDetail(req, res, options = {}) {
    const order = await commerceOrderService.getOrderDetail(
        req.commerce,
        req.params.id
    );

    if (!order) {
        return false;
    }

    res.status(options.status || 200).render('commerce/order-detail', {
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
            success: req.query.assigned === '1'
                ? 'Delivery asignado. El pedido está en proceso.'
                : null
        });

        return rendered ? undefined : next();

    } catch (error) {
        return next(error);
    }
}

async function postAssignDelivery(req, res, next) {
    try {
        const found = await commerceOrderService.assignDelivery(
            req.commerce,
            req.params.id
        );

        if (!found) {
            return next();
        }

        return res.redirect(`/commerce/orders/${req.params.id}?assigned=1`);

    } catch (error) {
        if ([400, 409].includes(error.status)) {
            try {
                const rendered = await renderOrderDetail(req, res, {
                    status: error.status,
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
    postAssignDelivery
};
