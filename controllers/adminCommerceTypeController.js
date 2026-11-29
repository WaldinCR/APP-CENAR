const {
    validationResult
} = require('express-validator');

const commerceTypeService = require(
    '../services/commerceTypeService'
);

const SUCCESS_MESSAGES = {
    created: 'El tipo de comercio se creo correctamente.',
    updated: 'El tipo de comercio se actualizo correctamente.',
    deleted: 'El tipo de comercio y sus comercios asociados se eliminaron correctamente.'
};

function renderForm(res, options) {
    return res.status(options.status || 200).render(
        'admin/commerce-types/form',
        {
            title: options.isEdit
                ? 'Editar tipo de comercio'
                : 'Crear tipo de comercio',
            isEdit: options.isEdit,
            action: options.action,
            form: options.form || {},
            errors: options.errors,
            error: options.error
        }
    );
}

function mapErrors(errors) {
    return errors.array().map(({ msg, path }) => ({ msg, path }));
}

async function getCommerceTypes(req, res, next) {
    try {
        const commerceTypes = await commerceTypeService.getAll();

        return res.render('admin/commerce-types/index', {
            title: 'Tipos de comercio',
            commerceTypes,
            success: SUCCESS_MESSAGES[req.query.status] || null
        });

    } catch (error) {
        return next(error);
    }
}

function getCreateCommerceType(req, res) {
    return renderForm(res, {
        isEdit: false,
        action: '/admin/commerce-types/create'
    });
}

async function postCreateCommerceType(req, res, next) {
    const errors = validationResult(req);

    const form = {
        name: req.body.name,
        description: req.body.description
    };

    const options = {
        isEdit: false,
        action: '/admin/commerce-types/create',
        form
    };

    if (!errors.isEmpty()) {
        return renderForm(res, {
            ...options,
            status: 422,
            errors: mapErrors(errors)
        });
    }

    try {
        await commerceTypeService.create(req.body, req.file);

        return res.redirect('/admin/commerce-types?status=created');

    } catch (error) {
        if ([409, 415].includes(error.status)) {
            return renderForm(res, {
                ...options,
                status: error.status,
                error: error.message
            });
        }

        return next(error);
    }
}

async function getEditCommerceType(req, res, next) {
    try {
        const commerceType = await commerceTypeService.getById(
            req.params.id
        );

        if (!commerceType) {
            return next();
        }

        return renderForm(res, {
            isEdit: true,
            action: `/admin/commerce-types/${commerceType.id}/edit`,
            form: commerceType
        });

    } catch (error) {
        return next(error);
    }
}

async function postEditCommerceType(req, res, next) {
    const errors = validationResult(req);

    try {
        const commerceType = await commerceTypeService.getById(
            req.params.id
        );

        if (!commerceType) {
            return next();
        }

        const options = {
            isEdit: true,
            action: `/admin/commerce-types/${commerceType.id}/edit`,
            form: {
                ...commerceType,
                name: req.body.name,
                description: req.body.description
            }
        };

        if (!errors.isEmpty()) {
            return renderForm(res, {
                ...options,
                status: 422,
                errors: mapErrors(errors)
            });
        }

        try {
            await commerceTypeService.update(
                commerceType.id,
                req.body,
                req.file
            );

        } catch (error) {
            if ([409, 415].includes(error.status)) {
                return renderForm(res, {
                    ...options,
                    status: error.status,
                    error: error.message
                });
            }

            throw error;
        }

        return res.redirect('/admin/commerce-types?status=updated');

    } catch (error) {
        return next(error);
    }
}

async function getDeleteCommerceType(req, res, next) {
    try {
        const commerceType = await commerceTypeService.getById(
            req.params.id
        );

        if (!commerceType) {
            return next();
        }

        const impact = await commerceTypeService.getDeleteImpact(
            commerceType.id
        );

        return res.render('admin/commerce-types/delete', {
            title: 'Eliminar tipo de comercio',
            commerceType,
            impact,
            hasDependencies: impact.commerces > 0
        });

    } catch (error) {
        return next(error);
    }
}

async function postDeleteCommerceType(req, res, next) {
    try {
        const commerceType = await commerceTypeService.getById(
            req.params.id
        );

        if (!commerceType) {
            return next();
        }

        await commerceTypeService.remove(commerceType.id);

        return res.redirect('/admin/commerce-types?status=deleted');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getCommerceTypes,
    getCreateCommerceType,
    postCreateCommerceType,
    getEditCommerceType,
    postEditCommerceType,
    getDeleteCommerceType,
    postDeleteCommerceType
};
