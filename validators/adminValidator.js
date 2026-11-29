const { body } = require('express-validator');

const itbisValidator = [
    body('itbis')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El ITBIS es obligatorio.')
        .bail()
        .matches(/^\d{1,3}(\.\d{1,2})?$/)
        .withMessage('El ITBIS debe ser un número con hasta 2 decimales.')
        .bail()
        .isFloat({ min: 0, max: 100 })
        .withMessage('El ITBIS debe estar entre 0 y 100.')
        .toFloat()
];

function commerceTypeValidator({ iconRequired }) {
    return [
        body('name')
            .isString()
            .bail()
            .trim()
            .notEmpty()
            .withMessage('El nombre es obligatorio.')
            .bail()
            .isLength({ max: 80 })
            .withMessage('El nombre no puede superar 80 caracteres.'),

        body('description')
            .isString()
            .bail()
            .trim()
            .notEmpty()
            .withMessage('La descripción es obligatoria.')
            .bail()
            .isLength({ max: 250 })
            .withMessage('La descripción no puede superar 250 caracteres.'),

        body('icon')
            .custom((value, { req }) => {
                if (iconRequired && !req.file) {
                    throw new Error('El icono es obligatorio.');
                }

                return true;
            })
    ];
}

module.exports = {
    itbisValidator,
    createCommerceTypeValidator: commerceTypeValidator({ iconRequired: true }),
    updateCommerceTypeValidator: commerceTypeValidator({ iconRequired: false })
};
