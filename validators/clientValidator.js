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

const addressValidator = [
    requiredText('label', 'El nombre de la dirección es obligatorio.', 60, 'El nombre'),
    requiredText('street', 'La calle es obligatoria.', 150, 'La calle'),
    requiredText('sector', 'El sector es obligatorio.', 100, 'El sector'),
    requiredText('city', 'La ciudad es obligatoria.', 100, 'La ciudad'),
    requiredText('reference', 'La referencia es obligatoria.', 250, 'La referencia')
];

module.exports = {
    addressValidator
};
