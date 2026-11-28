const API_URL = (
    process.env.API_URL || 'http://localhost:4000'
).replace(/\/+$/, '');

async function request(endpoint, options = {}) {
    const headers = {
        Accept: 'application/json',
        ...options.headers
    };

    let body = options.body;

    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    if (options.token) {
        headers.Authorization = `Bearer ${options.token}`;
    }

    let response;

    try {
        response = await fetch(`${API_URL}${endpoint}`, {
            method: options.method || 'GET',
            headers,
            body,
            signal: AbortSignal.timeout(15000)
        });
    } catch {
        const error = new Error(
            'No se pudo conectar con ApiCenar.'
        );

        error.status = 503;

        throw error;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(
            data?.message || 'Error en la solicitud.'
        );

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
}

module.exports = {
    request
};