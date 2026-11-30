const { body } = require('express-validator');

function isCommerce(value, { req }) {
    return req.session.user.role === 'commerce';
}

function isPerson(value, { req }) {
    return ['client', 'delivery'].includes(
        req.session.user.role
    );
}

const profileValidator = [
    body('firstName')
        .if(isPerson)
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 80 })
        .withMessage('Ingrese un nombre valido.'),

    body('lastName')
        .if(isPerson)
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 80 })
        .withMessage('Ingrese un apellido valido.'),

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

    body('email')
        .if(isCommerce)
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('Ingrese un correo valido.')
        .bail()
        .isLength({ max: 254 })
        .withMessage('El correo es demasiado largo.'),

    body('openingTime')
        .if(isCommerce)
        .isString()
        .bail()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Ingrese una hora de apertura valida.'),

    body('closingTime')
        .if(isCommerce)
        .isString()
        .bail()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Ingrese una hora de cierre valida.')
];

module.exports = {
    profileValidator
};