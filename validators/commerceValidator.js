const { body } = require('express-validator');

function requiredText(field, requiredMessage, max, label) {
    return body(field)
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage(requiredMessage)
        .bail()
        .isLength({ max })
        .withMessage(`${label} no puede superar ${max} caracteres.`);
}

const categoryValidator = [
    requiredText('name', 'El nombre es obligatorio.', 80, 'El nombre'),
    requiredText('description', 'La descripción es obligatoria.', 250, 'La descripción')
];

function productValidator({ imageRequired }) {
    return [
        requiredText('name', 'El nombre es obligatorio.', 120, 'El nombre'),

        requiredText('description', 'La descripción es obligatoria.', 500, 'La descripción'),

        body('price')
            .isString()
            .bail()
            .trim()
            .notEmpty()
            .withMessage('El precio es obligatorio.')
            .bail()
            .matches(/^\d{1,7}(\.\d{1,2})?$/)
            .withMessage('El precio debe ser un número con hasta 2 decimales.')
            .bail()
            .isFloat({ gt: 0 })
            .withMessage('El precio debe ser mayor que 0.')
            .toFloat(),

        body('categoryId')
            .isMongoId()
            .withMessage('Seleccione una categoría.'),

        body('image')
            .custom((value, { req }) => {
                if (imageRequired && !req.file) {
                    throw new Error('La foto del producto es obligatoria.');
                }

                return true;
            })
    ];
}

module.exports = {
    categoryValidator,
    createProductValidator: productValidator({ imageRequired: true }),
    updateProductValidator: productValidator({ imageRequired: false })
};
