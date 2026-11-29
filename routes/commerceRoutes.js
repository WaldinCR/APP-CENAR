const express = require('express');

const commerceOrderController = require(
    '../controllers/commerceOrderController'
);

const commerceCategoryController = require(
    '../controllers/commerceCategoryController'
);

const commerceProductController = require(
    '../controllers/commerceProductController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    loadCommerce
} = require('../middlewares/commerceMiddleware');

const {
    categoryValidator,
    createProductValidator,
    updateProductValidator
} = require('../validators/commerceValidator');

const router = express.Router();

router.use(requireRole('commerce'), loadCommerce);

router.get('/', commerceOrderController.getHome);
router.get('/orders/:id', commerceOrderController.getOrderDetail);
router.post('/orders/:id/assign-delivery', commerceOrderController.postAssignDelivery);

router.get('/categories', commerceCategoryController.getCategories);
router.get('/categories/create', commerceCategoryController.getCreateCategory);
router.post('/categories/create', categoryValidator, commerceCategoryController.postCreateCategory);
router.get('/categories/:id/edit', commerceCategoryController.getEditCategory);
router.post('/categories/:id/edit', categoryValidator, commerceCategoryController.postEditCategory);
router.get('/categories/:id/delete', commerceCategoryController.getDeleteCategory);
router.post('/categories/:id/delete', commerceCategoryController.postDeleteCategory);

router.get('/products', commerceProductController.getProducts);
router.get('/products/create', commerceProductController.getCreateProduct);
router.post('/products/create', createProductValidator, commerceProductController.postCreateProduct);
router.get('/products/:id/edit', commerceProductController.getEditProduct);
router.post('/products/:id/edit', updateProductValidator, commerceProductController.postEditProduct);
router.get('/products/:id/delete', commerceProductController.getDeleteProduct);
router.post('/products/:id/delete', commerceProductController.postDeleteProduct);

module.exports = router;
