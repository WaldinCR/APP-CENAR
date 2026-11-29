const {
    validationResult
} = require('express-validator');

const configurationService = require(
    '../services/configurationService'
);

async function getConfiguration(req, res, next) {
    try {
        const itbis = await configurationService.getItbis();

        return res.render('admin/configuration/index', {
            title: 'Configuracion',
            itbis,
            success: req.query.updated === '1'
                ? 'La configuracion se actualizo correctamente.'
                : null
        });

    } catch (error) {
        return next(error);
    }
}

async function getEditConfiguration(req, res, next) {
    try {
        const itbis = await configurationService.getItbis();

        return res.render('admin/configuration/edit', {
            title: 'Editar configuracion',
            form: { itbis: itbis.value }
        });

    } catch (error) {
        return next(error);
    }
}

async function postEditConfiguration(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(422).render('admin/configuration/edit', {
            title: 'Editar configuracion',
            errors: errors.array().map(({ msg, path }) => ({ msg, path })),
            form: { itbis: req.body.itbis }
        });
    }

    try {
        await configurationService.updateItbis(req.body.itbis);

        return res.redirect('/admin/configuration?updated=1');

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getConfiguration,
    getEditConfiguration,
    postEditConfiguration
};
