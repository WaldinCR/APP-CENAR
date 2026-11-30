const {
    validationResult
} = require('express-validator');

const addressService = require('../services/addressService');

const SUCCESS_MESSAGES = {
    created: 'La dirección se creó correctamente.',
    updated: 'La dirección se actualizó correctamente.',
    deleted: 'La dirección se eliminó correctamente.'
};

function renderForm(res, options) {
    return res.status(options.status || 200).render(
        'client/addresses/form',
        {
            title: options.isEdit ? 'Editar dirección' : 'Crear dirección',
            isEdit: options.isEdit,
            action: options.action,
            form: options.form || {},
            errors: options.errors
        }
    );
}

function mapErrors(errors) {
    return errors.array().map(({ msg, path }) => ({ msg, path }));
}

async function getAddresses(req, res, next) {
    try {
        const addresses = await addressService.getAll(req.client);

        return res.render('client/addresses/index', {
            title: 'Mis direcciones',
            addresses,
            success: SUCCESS_MESSAGES[req.query.status] || null
        });

    } catch (error) {
        return next(error);
    }
}

function getCreateAddress(req, res) {
    return renderForm(res, {
        isEdit: false,
        action: '/client/addresses/create'
    });
}

async function postCreateAddress(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return renderForm(res, {
            isEdit: false,
            action: '/client/addresses/create',
            form: addressService.pickAddressFields(req.body),
            status: 422,
            errors: mapErrors(errors)
        });
    }

    try {
        await addressService.create(req.client, req.body);

        return res.redirect('/client/addresses?status=created');

    } catch (error) {
        return next(error);
    }
}

async function getEditAddress(req, res, next) {
    try {
        const address = await addressService.getById(
            req.client,
            req.params.id
        );

        if (!address) {
            return next();
        }

        return renderForm(res, {
            isEdit: true,
            action: `/client/addresses/${address.id}/edit`,
            form: address
        });

    } catch (error) {
        return next(error);
    }
}

async function postEditAddress(req, res, next) {
    const errors = validationResult(req);

    try {
        const address = await addressService.getById(
            req.client,
            req.params.id
        );

        if (!address) {
            return next();
        }

        if (!errors.isEmpty()) {
            return renderForm(res, {
                isEdit: true,
                action: `/client/addresses/${address.id}/edit`,
                form: addressService.pickAddressFields(req.body),
                status: 422,
                errors: mapErrors(errors)
            });
        }

        const updated = await addressService.update(
            req.client,
            address.id,
            req.body
        );

        if (!updated) {
            return next();
        }

        return res.redirect('/client/addresses?status=updated');

    } catch (error) {
        return next(error);
    }
}

async function getDeleteAddress(req, res, next) {
    try {
        const address = await addressService.getById(
            req.client,
            req.params.id
        );

        if (!address) {
            return next();
        }

        return res.render('client/addresses/delete', {
            title: 'Eliminar dirección',
            address
        });

    } catch (error) {
        return next(error);
    }
}

async function postDeleteAddress(req, res, next) {
    try {
        const removed = await addressService.remove(
            req.client,
            req.params.id
        );

        if (!removed) {
            return next();
        }

        return res.redirect('/client/addresses?status=deleted');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getAddresses,
    getCreateAddress,
    postCreateAddress,
    getEditAddress,
    postEditAddress,
    getDeleteAddress,
    postDeleteAddress
};
