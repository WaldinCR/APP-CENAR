const { body } = require('express-validator');

const loginValidator = [
    body('email')
        .isString()
        .withMessage('El correo electrónico es obligatorio.')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El correo electrónico es obligatorio.')
        .bail()
        .isEmail()
        .withMessage('Ingrese un correo electrónico válido.')
        .bail()
        .isLength({ max: 254 })
        .withMessage('El correo electrónico es demasiado largo.'),

    body('password')
        .isString()
        .withMessage('La contraseña es obligatoria.')
        .bail()
        .notEmpty()
        .withMessage('La contraseña es obligatoria.')
        .bail()
        .isLength({ max: 256 })
        .withMessage('La contraseña es demasiado larga.')
];

module.exports = {
    loginValidator
};