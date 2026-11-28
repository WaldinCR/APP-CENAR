const crypto = require('crypto');

function csrfProtection(req, res, next) {
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto
            .randomBytes(32)
            .toString('hex');
    }

    res.locals.csrfToken = req.session.csrfToken;

    const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const receivedToken =
        req.body?._csrf ||
        req.get('X-CSRF-Token');

    const sessionToken = req.session.csrfToken;

    if (typeof receivedToken !== 'string') {
        return res.status(403).render('errors/403', {
            title: 'Solicitud no válida'
        });
    }

    const receivedBuffer = Buffer.from(receivedToken);
    const sessionBuffer = Buffer.from(sessionToken);

    if (
        receivedBuffer.length !== sessionBuffer.length ||
        !crypto.timingSafeEqual(
            receivedBuffer,
            sessionBuffer
        )
    ) {
        return res.status(403).render('errors/403', {
            title: 'Solicitud no válida'
        });
    }

    next();
}

module.exports = csrfProtection;