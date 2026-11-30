const express = require('express');

const controller = require(
    '../controllers/adminMaintenanceController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    adminMaintenanceValidator
} = require('../validators/adminMaintenanceValidator');

const router = express.Router();

router.use(requireRole('admin'));

router.get(
    '/',
    controller.listAdmins
);

router.get(
    '/create',
    controller.getCreate
);

router.post(
    '/create',
    adminMaintenanceValidator,
    controller.postCreate
);

router.get(
    '/:id/edit',
    controller.getEdit
);

router.post(
    '/:id/edit',
    adminMaintenanceValidator,
    controller.postEdit
);

router.get(
    '/:id/status',
    controller.getStatusConfirmation
);

router.post(
    '/:id/status',
    controller.postStatus
);

module.exports = router;