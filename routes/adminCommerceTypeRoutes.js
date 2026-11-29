const express = require('express');

const adminCommerceTypeController = require(
    '../controllers/adminCommerceTypeController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    createCommerceTypeValidator,
    updateCommerceTypeValidator
} = require('../validators/adminValidator');

const router = express.Router();

router.use(requireRole('admin'));

router.get(
    '/',
    adminCommerceTypeController.getCommerceTypes
);

router.get(
    '/create',
    adminCommerceTypeController.getCreateCommerceType
);

router.post(
    '/create',
    createCommerceTypeValidator,
    adminCommerceTypeController.postCreateCommerceType
);

router.get(
    '/:id/edit',
    adminCommerceTypeController.getEditCommerceType
);

router.post(
    '/:id/edit',
    updateCommerceTypeValidator,
    adminCommerceTypeController.postEditCommerceType
);

router.get(
    '/:id/delete',
    adminCommerceTypeController.getDeleteCommerceType
);

router.post(
    '/:id/delete',
    adminCommerceTypeController.postDeleteCommerceType
);

module.exports = router;
