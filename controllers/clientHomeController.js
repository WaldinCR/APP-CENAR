const clientCommerceService = require(
    '../services/clientCommerceService'
);

async function getHome(req, res, next) {
    try {
        const types = await clientCommerceService.getCommerceTypes();

        return res.render('client/home', {
            title: 'Inicio',
            types,
            success: req.query.ordered === '1'
                ? 'Su pedido se realizó correctamente. Puede verlo en Mis pedidos.'
                : null
        });

    } catch (error) {
        return next(error);
    }
}

async function getCommerces(req, res, next) {
    try {
        const type = await clientCommerceService.getCommerceType(
            req.query.type
        );

        if (!type) {
            return next();
        }

        const result = await clientCommerceService.getCommerces(
            req.client,
            type.id,
            req.query.search
        );

        return res.render('client/commerces', {
            title: type.name,
            type,
            ...result,
            returnTo: req.originalUrl
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getHome,
    getCommerces
};
