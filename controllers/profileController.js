const {
    validationResult
} = require('express-validator');

const profileService = require(
    '../services/profileService'
);

const {
    getHomeByRole
} = require('../utils/roleRedirect');

async function renderProfile(req, res, options = {}) {
    const { id, role } = req.session.user;

    const profile = await profileService.getProfile(
        id,
        role
    );

    const form = {
        ...profile
    };

    if (options.form) {
        const fields = role === 'commerce'
            ? [
                'phone',
                'email',
                'openingTime',
                'closingTime'
            ]
            : [
                'firstName',
                'lastName',
                'phone'
            ];

        fields.forEach(field => {
            if (typeof options.form[field] === 'string') {
                form[field] = options.form[field];
            }
        });
    }

    return res.status(options.status || 200)
        .render('profile/index', {
            title: 'Mi perfil',
            form,
            isCommerce: role === 'commerce',
            home: getHomeByRole(role),
            errors: options.errors || [],
            error: options.error || null,
            success: req.query.updated === '1'
                ? 'Perfil actualizado correctamente.'
                : null
        });
}

async function getProfile(req, res, next) {
    try {
        return await renderProfile(req, res);

    } catch (error) {
        return next(error);
    }
}

async function postProfile(req, res, next) {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return await renderProfile(req, res, {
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

        const { id, role } = req.session.user;

        const result = await profileService.updateProfile(
            id,
            role,
            req.body,
            req.file
        );

        req.session.user.name = result.name;
        req.session.user.email = result.email;

        return res.redirect('/profile?updated=1');

    } catch (error) {
        if ([400, 409, 415, 422].includes(error.status)) {
            try {
                return await renderProfile(req, res, {
                    status: error.status,
                    error: error.message,
                    form: req.body
                });

            } catch (renderError) {
                return next(renderError);
            }
        }

        return next(error);
    }
}

module.exports = {
    getProfile,
    postProfile
};