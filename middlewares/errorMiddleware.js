function notFound(req, res) {
    return res.status(404).render('errors/404', {
        title: 'Página no encontrada'
    });
}

function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    console.error(error.name, error.code || '');

    return res.status(500).render('errors/500', {
        title: 'Error del servidor'
    });
}

module.exports = {
    notFound,
    errorHandler
};