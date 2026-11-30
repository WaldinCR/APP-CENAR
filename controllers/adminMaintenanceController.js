const {
    validationResult
} = require('express-validator');

const adminService = require(
    '../services/adminMaintenanceService'
);

const BASE_URL = '/admin/administrators';

function getFormData(data = {}) {
    const fields = [
        'firstName',
        'lastName',
        'nationalId',
        'userName',
        'email',
        'phone'
    ];

    return Object.fromEntries(
        fields.map(field => [
            field,
            typeof data[field] === 'string'
                ? data[field]
                : ''
        ])
    );
}

function renderForm(res, options = {}) {
    const editing = Boolean(options.id);

    return res.status(options.status || 200)
        .render('admin/administrators/form', {
            title: editing
                ? 'Editar administrador'
                : 'Crear administrador',
            action: editing
                ? `${BASE_URL}/${options.id}/edit`
                : `${BASE_URL}/create`,
            editing,
            form: getFormData(options.form),
            errors: options.errors || [],
            error: options.error || null
        });
}

async function listAdmins(req, res, next) {
    try {
        const admins = await adminService.listAdmins(
            req.session.user.id
        );

        const messages = {
            created: 'Administrador creado correctamente.',
            updated: 'Administrador actualizado correctamente.',
            status: 'Estado actualizado correctamente.'
        };

        const success = Object.hasOwn(
            messages,
            req.query.result
        )
            ? messages[req.query.result]
            : null;

        return res.render('admin/administrators/index', {
            title: 'Mantenimiento de administradores',
            admins,
            total: admins.length,
            success
        });

    } catch (error) {
        return next(error);
    }
}

function getCreate(req, res) {
    return renderForm(res);
}

async function postCreate(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return renderForm(res, {
            status: 422,
            form: req.body,
            errors: errors.array().map(
                ({ msg, path }) => ({
                    msg,
                    path
                })
            )
        });
    }

    try {
        await adminService.createAdmin(req.body);

        return res.redirect(
            `${BASE_URL}?result=created`
        );

    } catch (error) {
        if ([400, 409, 422].includes(error.status)) {
            return renderForm(res, {
                status: error.status,
                form: req.body,
                error: error.message
            });
        }

        return next(error);
    }
}

async function getEdit(req, res, next) {
    try {
        const admin = await adminService.getEditableAdmin(
            req.params.id,
            req.session.user.id
        );

        return renderForm(res, {
            id: admin.id,
            form: admin
        });

    } catch (error) {
        return next(error);
    }
}

async function postEdit(req, res, next) {
    try {
        const { id } = req.params;

        await adminService.getEditableAdmin(
            id,
            req.session.user.id
        );

        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderForm(res, {
                id,
                status: 422,
                form: req.body,
                errors: errors.array().map(
                    ({ msg, path }) => ({
                        msg,
                        path
                    })
                )
            });
        }

        await adminService.updateAdmin(
            id,
            req.session.user.id,
            req.body
        );

        return res.redirect(
            `${BASE_URL}?result=updated`
        );

    } catch (error) {
        if ([409, 422].includes(error.status)) {
            return renderForm(res, {
                id: req.params.id,
                status: error.status,
                form: req.body,
                error: error.message
            });
        }

        return next(error);
    }
}

async function getStatusConfirmation(req, res, next) {
    try {
        const admin = await adminService.getEditableAdmin(
            req.params.id,
            req.session.user.id
        );

        const newStatus = !admin.isActive;

        return res.render('admin/administrators/confirm', {
            title: 'Confirmar cambio de estado',
            admin,
            newStatus,
            statusValue: String(newStatus),
            actionLabel: newStatus
                ? 'activar'
                : 'inactivar'
        });

    } catch (error) {
        return next(error);
    }
}

async function postStatus(req, res, next) {
    try {
        const { isActive } = req.body;

        if (!['true', 'false'].includes(isActive)) {
            const error = new Error(
                'Estado no valido.'
            );

            error.status = 400;

            return next(error);
        }

        await adminService.updateStatus(
            req.params.id,
            req.session.user.id,
            isActive === 'true'
        );

        return res.redirect(
            `${BASE_URL}?result=status`
        );

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    listAdmins,
    getCreate,
    postCreate,
    getEdit,
    postEdit,
    getStatusConfirmation,
    postStatus
};