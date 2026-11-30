const express = require('express');

const profileController = require(
    '../controllers/profileController'
);

const {
    requireRole
} = require('../middlewares/authMiddleware');

const {
    profileValidator
} = require('../validators/profileValidator');

const router = express.Router();

router.use(
    requireRole('client', 'delivery', 'commerce')
);

router.get(
    '/',
    profileController.getProfile
);

router.post(
    '/',
    profileValidator,
    profileController.postProfile
);

module.exports = router;