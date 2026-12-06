// Los formularios envían un solo valor por campo; si un campo llega repetido o anidado
// se conserva el último texto para que no se guarde como "a,b" ni como "[object Object]"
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
