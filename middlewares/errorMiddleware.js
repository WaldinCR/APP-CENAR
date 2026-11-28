const multer = require('multer');

function notFound(req, res) {
    return res.status(404).render('errors/404', {
        title: 'Pagina no encontrada'
    });
}

function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    let status = error.status || error.statusCode || 500;

    let message = 'La solicitud no es valida.';

    if (error instanceof multer.MulterError) {
        status = 400;

        switch (error.code) {
            case 'LIMIT_FILE_SIZE':
                status = 413;
                message = 'La imagen no puede superar los 5 MB.';
                break;

            case 'LIMIT_UNEXPECTED_FILE':
                message = 'El archivo enviado no esta permitido.';
                break;

            case 'LIMIT_FILE_COUNT':
                message = 'Solo puede seleccionar una imagen.';
                break;

            default:
                message = 'No se pudo procesar el archivo enviado.';
        }
    }

    if (status === 415) {
        message = 'Solo se permiten imagenes JPG, PNG y WEBP.';
    }

    if (!Number.isInteger(status) || status < 400 || status > 599) {
        status = 500;
    }

    if ([400, 413, 415, 422].includes(status)) {
        return res.status(status).render('errors/400', {
            title: 'Solicitud no valida',
            message,
            backUrl: req.path === '/auth/register-commerce'
                ? '/auth/register-commerce'
                : req.path === '/auth/register'
                    ? '/auth/register'
                    : '/'
        });
    }

    if (status === 403) {
        return res.status(403).render('errors/403', {
            title: 'Acceso denegado'
        });
    }

    if (status === 404) {
        return notFound(req, res);
    }

    console.error('Error de solicitud:', status);

    return res.status(status).render('errors/500', {
        title: 'Error del servidor'
    });
}

module.exports = {
    notFound,
    errorHandler
};