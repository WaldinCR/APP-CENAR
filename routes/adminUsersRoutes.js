const express = require('express');

const adminUsersController = require(
    '../controllers/adminUsersController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(requireRole('admin'));

router.get(
    '/:type',
    adminUsersController.listUsers
);

router.post(
    '/:type/:id/status',
    adminUsersController.updateStatus
);

module.exports = router;