const apiService = require('./apiService');

async function login({ email, password }) {
    return apiService.request('/api/auth/login', {
        method: 'POST',
        body: {
            identifier: email,
            password
        }
    });
}

async function register(data, file) {
    const formData = new FormData();

    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    formData.append('phone', data.phone);
    formData.append('email', data.email);
    formData.append('userName', data.userName);
    formData.append('password', data.password);

    formData.append(
        'confirmPassword',
        data.confirmPassword
    );

    const photo = new Blob(
        [file.buffer],
        { type: file.mimetype }
    );

    formData.append(
        'photo',
        photo,
        file.originalname
    );

    const endpoints = {
        client: '/api/auth/register/client',
        delivery: '/api/auth/register/delivery'
    };

    const endpoint = endpoints[data.role];

    if (!endpoint) {
        const error = new Error('Rol no permitido.');
        error.status = 400;
        throw error;
    }

    return apiService.request(endpoint, {
        method: 'POST',
        body: formData
    });
}

async function getCommerceTypes() {
    const result = await apiService.request(
        '/api/auth/commerce-types'
    );

    const items = Array.isArray(result)
        ? result
        : result?.items;

    if (!Array.isArray(items)) {
        const error = new Error(
            'Respuesta de tipos de comercio no valida.'
        );

        error.status = 502;

        throw error;
    }

    return items
        .map(item => ({
            id: item.id || item._id,
            name: item.name
        }))
        .filter(item => item.id && item.name);
}

async function registerCommerce(data, file) {
    const formData = new FormData();

    const fields = [
        'name',
        'userName',
        'phone',
        'email',
        'commerceTypeId',
        'openingTime',
        'closingTime',
        'password',
        'confirmPassword'
    ];

    fields.forEach(field => {
        formData.append(field, data[field]);
    });

    const logo = new Blob(
        [file.buffer],
        { type: file.mimetype }
    );

    formData.append(
        'logo',
        logo,
        file.originalname
    );

    return apiService.request(
        '/api/auth/register/commerce',
        {
            method: 'POST',
            body: formData
        }
    );
}

module.exports = {
    login,
    register,
    getCommerceTypes,
    registerCommerce
};