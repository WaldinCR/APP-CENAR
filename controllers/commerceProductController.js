const {
    validationResult
} = require('express-validator');

const productService = require('../services/productService');

const SUCCESS_MESSAGES = {
    created: 'El producto se creó correctamente.',
    updated: 'El producto se actualizó correctamente.',
    deleted: 'El producto se eliminó correctamente.'
};

async function renderForm(req, res, options) {
    const categories = await productService.getCategoryOptions(
        req.commerce,
        options.form?.categoryId
    );

    return res.status(options.status || 200).render(
        'commerce/products/form',
        {
            title: options.isEdit ? 'Editar producto' : 'Crear producto',
            isEdit: options.isEdit,
            action: options.action,
            form: options.form || {},
            categories,
            errors: options.errors,
            error: options.error
        }
    );
}

function mapErrors(errors) {
    return errors.array().map(({ msg, path }) => ({ msg, path }));
}

function formFromBody(body) {
    return {
        name: body.name,
        description: body.description,
        price: body.price,
        categoryId: body.categoryId
    };
}

async function getProducts(req, res, next) {
    try {
        const products = await productService.getAll(req.commerce);

        return res.render('commerce/products/index', {
            title: 'Productos',
            products,
            success: SUCCESS_MESSAGES[req.query.status] || null
        });

    } catch (error) {
        return next(error);
    }
}

async function getCreateProduct(req, res, next) {
    try {
        return await renderForm(req, res, {
            isEdit: false,
            action: '/commerce/products/create'
        });

    } catch (error) {
        return next(error);
    }
}

async function postCreateProduct(req, res, next) {
    const errors = validationResult(req);

    const options = {
        isEdit: false,
        action: '/commerce/products/create',
        form: formFromBody(req.body)
    };

    try {
        if (!errors.isEmpty()) {
            return await renderForm(req, res, {
                ...options,
                status: 422,
                errors: mapErrors(errors)
            });
        }

        try {
            await productService.create(req.commerce, req.body, req.file);

        } catch (error) {
            if ([400, 415].includes(error.status)) {
                return await renderForm(req, res, {
                    ...options,
                    status: error.status,
                    error: error.message
                });
            }

            throw error;
        }

        return res.redirect('/commerce/products?status=created');

    } catch (error) {
        return next(error);
    }
}

async function getEditProduct(req, res, next) {
    try {
        const product = await productService.getById(
            req.commerce,
            req.params.id
        );

        if (!product) {
            return next();
        }

        return await renderForm(req, res, {
            isEdit: true,
            action: `/commerce/products/${product.id}/edit`,
            form: product
        });

    } catch (error) {
        return next(error);
    }
}

async function postEditProduct(req, res, next) {
    const errors = validationResult(req);

    try {
        const product = await productService.getById(
            req.commerce,
            req.params.id
        );

        if (!product) {
            return next();
        }

        const options = {
            isEdit: true,
            action: `/commerce/products/${product.id}/edit`,
            form: {
                ...formFromBody(req.body),
                id: product.id,
                image: product.image
            }
        };

        if (!errors.isEmpty()) {
            return await renderForm(req, res, {
                ...options,
                status: 422,
                errors: mapErrors(errors)
            });
        }

        try {
            await productService.update(
                req.commerce,
                product.id,
                req.body,
                req.file
            );

        } catch (error) {
            if ([400, 415].includes(error.status)) {
                return await renderForm(req, res, {
                    ...options,
                    status: error.status,
                    error: error.message
                });
            }

            throw error;
        }

        return res.redirect('/commerce/products?status=updated');

    } catch (error) {
        return next(error);
    }
}

async function getDeleteProduct(req, res, next) {
    try {
        const product = await productService.getById(
            req.commerce,
            req.params.id
        );

        if (!product) {
            return next();
        }

        return res.render('commerce/products/delete', {
            title: 'Eliminar producto',
            product
        });

    } catch (error) {
        return next(error);
    }
}

async function postDeleteProduct(req, res, next) {
    try {
        const removed = await productService.remove(
            req.commerce,
            req.params.id
        );

        if (!removed) {
            return next();
        }

        return res.redirect('/commerce/products?status=deleted');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getProducts,
    getCreateProduct,
    postCreateProduct,
    getEditProduct,
    postEditProduct,
    getDeleteProduct,
    postDeleteProduct
};
