// Si un campo llega repetido o anidado se conserva el último texto
function singleValueBody(req, res, next) {
    if (!req.body || typeof req.body !== 'object') {
        return next();
    }

    for (const [key, value] of Object.entries(req.body)) {
        const last = Array.isArray(value) ? value[value.length - 1] : value;

        if (typeof last === 'string') {
            req.body[key] = last;
        } else {
            delete req.body[key];
        }
    }

    next();
}

module.exports = singleValueBody;
