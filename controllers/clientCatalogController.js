const clientCommerceService = require(
    '../services/clientCommerceService'
);

const cartService = require('../services/cartService');
const addressService = require('../services/addressService');
const clientOrderService = require('../services/clientOrderService');

const { getItbis } = require('../services/configurationService');
const { formatMoney } = require('../utils/formatters');
const { saveSession } = require('../utils/sessionUtils');

const pendingCheckouts = new Set();

async function loadCommerce(req, res, next) {
    try {
        const commerce = await clientCommerceService.getActiveCommerce(
            req.params.id
        );

        if (!commerce) {
            return next('route');
        }

        req.catalogCommerce = commerce;

        return next();

    } catch (error) {
        return next(error);
    }
}

function commerceView(commerce) {
    return {
        id: String(commerce._id),
        name: commerce.name,
        logo: commerce.logo,
        typeId: String(commerce.commerceType)
    };
}

async function getCatalog(req, res, next) {
    try {
        const commerce = req.catalogCommerce;

        const [categories, cart] = await Promise.all([
            clientCommerceService.getCatalog(commerce),
            cartService.getCart(req.session, commerce)
        ]);

        const inCart = new Set(cart.productIds);

        categories.forEach(category => {
            category.products.forEach(product => {
                product.inCart = inCart.has(product.id);
            });
        });

        return res.render('client/catalog', {
            title: commerce.name,
            commerce: commerceView(commerce),
            categories,
            cart: cartService.mapCartView(cart),
            error: req.query.error === 'unavailable'
                ? 'Algunos productos ya no están disponibles. Revise su pedido.'
                : null
        });

    } catch (error) {
        return next(error);
    }
}

async function postAddToCart(req, res, next) {
    try {
        const added = await cartService.addProduct(
            req.session,
            req.catalogCommerce,
            req.params.productId
        );

        if (!added) {
            return next('route');
        }

        return res.redirect(`/client/commerces/${req.params.id}`);

    } catch (error) {
        return next(error);
    }
}

function postRemoveFromCart(req, res) {
    cartService.removeProduct(
        req.session,
        req.catalogCommerce,
        req.params.productId
    );

    return res.redirect(`/client/commerces/${req.params.id}`);
}

async function renderCheckout(req, res, options = {}) {
    const commerce = req.catalogCommerce;

    const [cart, addresses, itbis] = await Promise.all([
        cartService.getCart(req.session, commerce),
        addressService.getAll(req.client),
        getItbis()
    ]);

    if (!cart.items.length) {
        return res.redirect(`/client/commerces/${commerce._id}`);
    }

    const itbisAmount = cartService.roundMoney(
        cart.subtotal * itbis.value / 100
    );

    const addressOptions = addresses.map(address => ({
        ...address,
        checked: address.id === options.selectedAddress
    }));

    return res.status(options.status || 200).render('client/checkout', {
        title: 'Confirmar pedido',
        commerce: commerceView(commerce),
        cart: cartService.mapCartView(cart),
        addresses: addressOptions,
        hasSelectedAddress: addressOptions.some(address => address.checked),
        itbisPercentage: itbis.value,
        itbisAmount: formatMoney(itbisAmount),
        total: formatMoney(cart.subtotal + itbisAmount),
        error: options.error
    });
}

async function getCheckout(req, res, next) {
    try {
        return await renderCheckout(req, res);

    } catch (error) {
        return next(error);
    }
}

async function postCheckout(req, res, next) {
    const lockKey = String(req.client._id);

    if (pendingCheckouts.has(lockKey)) {
        return res.redirect('/client/orders');
    }

    pendingCheckouts.add(lockKey);

    try {
        const commerce = req.catalogCommerce;

        const cart = await cartService.getCart(req.session, commerce);

        if (!cart.items.length) {
            return res.redirect(`/client/commerces/${commerce._id}`);
        }

        try {
            await clientOrderService.createOrder(
                req.client,
                commerce,
                cart.productIds,
                req.body.addressId
            );

        } catch (error) {
            if (error.status === 409) {
                return res.redirect(
                    `/client/commerces/${commerce._id}?error=unavailable`
                );
            }

            if ([400, 422].includes(error.status)) {
                return await renderCheckout(req, res, {
                    status: error.status,
                    error: error.message,
                    selectedAddress: req.body.addressId
                });
            }

            throw error;
        }

        cartService.clear(req.session);

        await saveSession(req);

        return res.redirect('/client?ordered=1');

    } catch (error) {
        return next(error);

    } finally {
        pendingCheckouts.delete(lockKey);
    }
}

module.exports = {
    loadCommerce,
    getCatalog,
    postAddToCart,
    postRemoveFromCart,
    getCheckout,
    postCheckout
};
