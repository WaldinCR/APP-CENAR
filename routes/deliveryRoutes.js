const express = require('express');

const deliveryOrderController = require(
    '../controllers/deliveryOrderController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    loadDelivery
} = require('../middlewares/deliveryMiddleware');

const router = express.Router();

router.use(requireRole('delivery'), loadDelivery);

router.get('/', deliveryOrderController.getHome);
router.get('/orders/:id', deliveryOrderController.getOrderDetail);
router.post('/orders/:id/complete', deliveryOrderController.postCompleteOrder);

module.exports = router;
