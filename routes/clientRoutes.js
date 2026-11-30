const express = require('express');

const clientHomeController = require(
    '../controllers/clientHomeController'
);

const clientCatalogController = require(
    '../controllers/clientCatalogController'
);

const clientOrderController = require(
    '../controllers/clientOrderController'
);

const clientAddressController = require(
    '../controllers/clientAddressController'
);

const clientFavoriteController = require(
    '../controllers/clientFavoriteController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    loadClient
} = require('../middlewares/clientMiddleware');

const {
    addressValidator
} = require('../validators/clientValidator');

const router = express.Router();

router.use(requireRole('client'), loadClient);

router.get('/', clientHomeController.getHome);
router.get('/commerces', clientHomeController.getCommerces);

router.get('/commerces/:id', clientCatalogController.loadCommerce, clientCatalogController.getCatalog);
router.post('/commerces/:id/cart/:productId', clientCatalogController.loadCommerce, clientCatalogController.postAddToCart);
router.post('/commerces/:id/cart/:productId/delete', clientCatalogController.loadCommerce, clientCatalogController.postRemoveFromCart);
router.get('/commerces/:id/checkout', clientCatalogController.loadCommerce, clientCatalogController.getCheckout);
router.post('/commerces/:id/checkout', clientCatalogController.loadCommerce, clientCatalogController.postCheckout);

router.get('/orders', clientOrderController.getOrders);
router.get('/orders/:id', clientOrderController.getOrderDetail);

router.get('/addresses', clientAddressController.getAddresses);
router.get('/addresses/create', clientAddressController.getCreateAddress);
router.post('/addresses/create', addressValidator, clientAddressController.postCreateAddress);
router.get('/addresses/:id/edit', clientAddressController.getEditAddress);
router.post('/addresses/:id/edit', addressValidator, clientAddressController.postEditAddress);
router.get('/addresses/:id/delete', clientAddressController.getDeleteAddress);
router.post('/addresses/:id/delete', clientAddressController.postDeleteAddress);

router.get('/favorites', clientFavoriteController.getFavorites);
router.post('/favorites/:commerceId', clientFavoriteController.postAddFavorite);
router.post('/favorites/:commerceId/delete', clientFavoriteController.postRemoveFavorite);

module.exports = router;
