const { body } = require('express-validator');

const adminMaintenanceValidator = [
    body('firstName')
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 80 })
        .withMessage('Ingrese un nombre valido.'),

    body('lastName')
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 80 })
        .withMessage('Ingrese un apellido valido.'),

    body('nationalId')
        .isString()
        .bail()
        .trim()
        .matches(/^(?:\d{11}|\d{3}-\d{7}-\d)$/)
        .withMessage('Ingrese una cedula valida de 11 digitos.'),

    body('userName')
        .isString()
        .bail()
        .trim()
        .matches(/^[a-zA-Z0-9._-]{3,50}$/)
        .withMessage('Ingrese un usuario valido de 3 a 50 caracteres.'),

    body('email')
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('Ingrese un correo valido.')
        .bail()
        .isLength({ max: 254 })
        .withMessage('El correo es demasiado largo.'),

    body('phone')
        .isString()
        .bail()
        .trim()
        .matches(/^\+?[\d\s()-]{7,20}$/)
        .withMessage('Ingrese un telefono valido.')
        .bail()
        .custom(value => {
            if (value.replace(/\D/g, '').length < 7) {
                throw new Error(
                    'Ingrese un telefono valido.'
                );
            }

            return true;
        }),

    body('password')
        .isString()
        .bail()
        .isLength({ min: 8, max: 72 })
        .withMessage('La contrasena debe tener entre 8 y 72 caracteres.')
        .bail()
        .custom(value => {
            if (Buffer.byteLength(value, 'utf8') > 72) {
                throw new Error(
                    'La contrasena no puede superar 72 bytes.'
                );
            }

            return true;
        }),

    body('confirmPassword')
        .isString()
        .bail()
        .notEmpty()
        .withMessage('Debe confirmar la contrasena.')
        .bail()
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error(
                    'Las contrasenas no coinciden.'
                );
            }

            return true;
        })
];

module.exports = {
    adminMaintenanceValidator
};