const {
    validationResult
} = require('express-validator');

const categoryService = require('../services/categoryService');

const SUCCESS_MESSAGES = {
    created: 'La categoría se creó correctamente.',
    updated: 'La categoría se actualizó correctamente.',
    deleted: 'La categoría se eliminó correctamente.'
};

function renderForm(res, options) {
    return res.status(options.status || 200).render(
        'commerce/categories/form',
        {
            title: options.isEdit ? 'Editar categoría' : 'Crear categoría',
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

async function getCategories(req, res, next) {
    try {
        const categories = await categoryService.getAll(req.commerce);

        return res.render('commerce/categories/index', {
            title: 'Categorías',
            categories,
            success: SUCCESS_MESSAGES[req.query.status] || null
        });

    } catch (error) {
        return next(error);
    }
}

function getCreateCategory(req, res) {
    return renderForm(res, {
        isEdit: false,
        action: '/commerce/categories/create'
    });
}

async function postCreateCategory(req, res, next) {
    const errors = validationResult(req);

    const options = {
        isEdit: false,
        action: '/commerce/categories/create',
        form: {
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
        await categoryService.create(req.commerce, req.body);

        return res.redirect('/commerce/categories?status=created');

    } catch (error) {
        if (error.status === 409) {
            return renderForm(res, {
                ...options,
                status: 409,
                error: error.message
            });
        }

        return next(error);
    }
}

async function getEditCategory(req, res, next) {
    try {
        const category = await categoryService.getById(
            req.commerce,
            req.params.id
        );

        if (!category) {
            return next();
        }

        return renderForm(res, {
            isEdit: true,
            action: `/commerce/categories/${category.id}/edit`,
            form: category
        });

    } catch (error) {
        return next(error);
    }
}

async function postEditCategory(req, res, next) {
    const errors = validationResult(req);

    try {
        const category = await categoryService.getById(
            req.commerce,
            req.params.id
        );

        if (!category) {
            return next();
        }

        const options = {
            isEdit: true,
            action: `/commerce/categories/${category.id}/edit`,
            form: {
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
            await categoryService.update(req.commerce, category.id, req.body);

        } catch (error) {
            if (error.status === 409) {
                return renderForm(res, {
                    ...options,
                    status: 409,
                    error: error.message
                });
            }

            throw error;
        }

        return res.redirect('/commerce/categories?status=updated');

    } catch (error) {
        return next(error);
    }
}

async function getDeleteCategory(req, res, next) {
    try {
        const category = await categoryService.getById(
            req.commerce,
            req.params.id
        );

        if (!category) {
            return next();
        }

        const productCount = await categoryService.countProducts(
            req.commerce,
            category.id
        );

        return res.render('commerce/categories/delete', {
            title: 'Eliminar categoría',
            category,
            productCount
        });

    } catch (error) {
        return next(error);
    }
}

async function postDeleteCategory(req, res, next) {
    try {
        const category = await categoryService.getById(
            req.commerce,
            req.params.id
        );

        if (!category) {
            return next();
        }

        await categoryService.remove(req.commerce, category.id);

        return res.redirect('/commerce/categories?status=deleted');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getCategories,
    getCreateCategory,
    postCreateCategory,
    getEditCategory,
    postEditCategory,
    getDeleteCategory,
    postDeleteCategory
};
