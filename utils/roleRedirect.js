const roleRoutes = Object.freeze({
    client: '/client',
    delivery: '/delivery',
    commerce: '/commerce',
    admin: '/admin'
});

function normalizeRole(role) {
    if (typeof role !== 'string') {
        return null;
    }

    const normalizedRole = role.trim().toLowerCase();

    return Object.hasOwn(roleRoutes, normalizedRole)
        ? normalizedRole
        : null;
}

function getHomeByRole(role) {
    const normalizedRole = normalizeRole(role);

    return normalizedRole
        ? roleRoutes[normalizedRole]
        : null;
}

module.exports = {
    normalizeRole,
    getHomeByRole
};