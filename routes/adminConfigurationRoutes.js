const express = require('express');

const adminConfigurationController = require(
    '../controllers/adminConfigurationController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    itbisValidator
} = require('../validators/adminValidator');

const router = express.Router();

router.use(requireRole('admin'));

router.get(
    '/',
    adminConfigurationController.getConfiguration
);

router.get(
    '/edit',
    adminConfigurationController.getEditConfiguration
);

router.post(
    '/edit',
    itbisValidator,
    adminConfigurationController.postEditConfiguration
);

module.exports = router;
