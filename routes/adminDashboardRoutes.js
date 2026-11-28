const express = require('express');

const adminDashboardController = require(
    '../controllers/adminDashboardController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const router = express.Router();

router.get(
    '/',
    requireRole('admin'),
    adminDashboardController.getDashboard
);

module.exports = router;