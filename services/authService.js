async function login() {
    const error = new Error(
        'El servicio de autenticación todavía no está disponible.'
    );

    error.status = 503;

    throw error;
}

module.exports = {
    login
};