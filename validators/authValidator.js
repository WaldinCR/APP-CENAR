
const { body } = require('express-validator');

const loginValidator = [
    body('email')
        .isString()
        .withMessage('El correo o nombre de usuario es obligatorio.')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El correo o nombre de usuario es obligatorio.')
        .bail()
        .isLength({ max: 254 })
        .withMessage('El correo o nombre de usuario es demasiado largo.'),

    body('password')
        .isString()
        .withMessage('La contrasena es obligatoria.')
        .bail()
        .notEmpty()
        .withMessage('La contrasena es obligatoria.')
        .bail()
        .isLength({ max: 256 })
        .withMessage('La contrasena es demasiado larga.')
];

const registerValidator = [
    body('firstName')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El nombre es obligatorio.')
        .isLength({ max: 80 }),

    body('lastName')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El apellido es obligatorio.')
        .isLength({ max: 80 }),

    body('phone')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El telefono es obligatorio.')
        .bail()
        .matches(/^\+?[\d\s()-]{7,20}$/)
        .withMessage('Ingrese un telefono valido.'),

    body('email')
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('Ingrese un correo valido.')
        .isLength({ max: 254 }),

    body('userName')
        .isString()
        .bail()
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El usuario debe tener entre 3 y 50 caracteres.')
        .matches(/^[a-zA-Z0-9._-]+$/)
        .withMessage('El nombre de usuario contiene caracteres invalidos.'),

    body('role')
        .isIn(['client', 'delivery'])
        .withMessage('Seleccione un rol valido.'),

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
        .withMessage('Debe confirmar la contraseña.')
        .bail()
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Las contraseñas no coinciden.');
            }

            return true;
        }),

    body('photo')
        .custom((value, { req }) => {
            if (!req.file) {
                throw new Error('La foto de perfil es obligatoria.');
            }

            return true;
        })
];

const registerCommerceValidator = [
    body('name')
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 120 })
        .withMessage('Ingrese un nombre de comercio valido.'),

    body('userName')
        .isString()
        .bail()
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El usuario debe tener entre 3 y 50 caracteres.')
        .matches(/^[a-zA-Z0-9._-]+$/)
        .withMessage('El nombre de usuario contiene caracteres invalidos.'),

    body('phone')
        .isString()
        .bail()
        .trim()
        .matches(/^\+?[\d\s()-]{7,20}$/)
        .withMessage('Ingrese un telefono valido.'),

    body('email')
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('Ingrese un correo valido.')
        .isLength({ max: 254 }),

    body('commerceTypeId')
        .isMongoId()
        .withMessage('Seleccione un tipo de comercio valido.'),

    body('openingTime')
        .isString()
        .bail()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Ingrese una hora de apertura valida.'),

    body('closingTime')
        .isString()
        .bail()
        .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
        .withMessage('Ingrese una hora de cierre valida.'),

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
        .withMessage('Debe confirmar la contraseña.')
        .bail()
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Las contraseñas no coinciden.');
            }

            return true;
        }),

    body('logo')
        .custom((value, { req }) => {
            if (!req.file) {
                throw new Error('El logo del comercio es obligatorio.');
            }

            return true;
        })
];

const forgotPasswordValidator = [
    body('identifier')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Ingrese su correo o nombre de usuario.')
        .bail()
        .isLength({ max: 254 })
        .withMessage('El identificador es demasiado largo.')
];

const resetPasswordValidator = [
    body('token')
        .isString()
        .bail()
        .matches(/^[a-f0-9]{64}$/)
        .withMessage('El token no es valido.'),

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
    loginValidator,
    registerValidator,
    registerCommerceValidator,
    forgotPasswordValidator,
    resetPasswordValidator
};