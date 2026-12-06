const adminUsersService = require(
    '../services/adminUsersService'
);

const { getRequestedPage } = require('../utils/pagination');

async function listUsers(req, res, next) {
    try {
        const { type } = req.params;

        const result = await adminUsersService.listUsers(
            type,
            req.query.page
        );

        return res.render('admin/users/index', {
            ...result,
            type,
            success: req.query.updated === '1'
                ? 'Estado del usuario actualizado correctamente.'
                : null,
            error: req.query.blocked === '1'
                ? 'No se puede desactivar este delivery porque tiene un pedido en proceso. Inténtelo cuando lo entregue.'
                : null
        });

    } catch (error) {
        return next(error);
    }
}

async function updateStatus(req, res, next) {
    try {
        const { type, id } = req.params;

        const { isActive } = req.body;

        if (!['true', 'false'].includes(isActive)) {
            const error = new Error(
                'Estado de usuario no valido.'
            );

            error.status = 400;

            return next(error);
        }

        await adminUsersService.updateStatus(
            type,
            id,
            isActive === 'true'
        );

        return res.redirect(
            `/admin/users/${type}?updated=1&page=${getRequestedPage(req.body.page)}`
        );

    } catch (error) {
        if (error.status === 409) {
            return res.redirect(
                `/admin/users/${req.params.type}?blocked=1&page=${getRequestedPage(req.body.page)}`
            );
        }

        return next(error);
    }
}

module.exports = {
    listUsers,
    updateStatus
};