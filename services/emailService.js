function getEmailConfig() {
    const apiKey = process.env.BREVO_API_KEY;
    const fromEmail = process.env.MAIL_FROM_EMAIL;
    const fromName = process.env.MAIL_FROM_NAME || 'AppCenar';
    const baseUrl = process.env.APP_BASE_URL;

    if (!apiKey || !fromEmail || !baseUrl) {
        const error = new Error(
            'El servicio de correo no esta configurado.'
        );

        error.status = 503;
        throw error;
    }

    return {
        apiKey,
        fromEmail,
        fromName,
        baseUrl
    };
}

// Enviar correo utilizando la API HTTP de Brevo
async function sendEmail({ to, subject, text }) {
    const config = getEmailConfig();

    let response;

    try {
        response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'api-key': config.apiKey,
                'content-type': 'application/json',
                accept: 'application/json'
            },
            body: JSON.stringify({
                sender: {
                    name: config.fromName,
                    email: config.fromEmail
                },
                to: [{ email: to }],
                subject,
                textContent: text
            }),
            signal: AbortSignal.timeout(15000)
        });
    } catch (error) {
        const emailError = new Error(
            `No fue posible enviar el correo: ${error.message}`
        );

        emailError.status = 502;
        throw emailError;
    }

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        const emailError = new Error(
            `No fue posible enviar el correo: ${body.message || response.status}`
        );

        emailError.status = 502;
        throw emailError;
    }

    return body;
}

// Enviar correo de activación de cuenta
async function sendActivationEmail(email, token) {
    const config = getEmailConfig();

    const activationUrl = new URL(
        '/auth/activate',
        config.baseUrl
    );

    activationUrl.searchParams.set('token', token);

    await sendEmail({
        to: email,
        subject: 'Activa tu cuenta de AppCenar',
        text: `Bienvenido a AppCenar.

Para activar tu cuenta, abre el siguiente enlace:

${activationUrl.href}

Este enlace tiene una validez de 24 horas.

Si no solicitaste este registro, ignora este mensaje.`
    });
}

// Enviar correo de recuperación de contraseña
async function sendResetPasswordEmail(email, token) {
    const config = getEmailConfig();

    const resetUrl = new URL(
        '/auth/reset-password',
        config.baseUrl
    );

    resetUrl.searchParams.set('token', token);

    await sendEmail({
        to: email,
        subject: 'Restablece tu contrasena de AppCenar',
        text: `Hemos recibido una solicitud para restablecer tu contrasena.

Para establecer una nueva contrasena, abre el siguiente enlace:

${resetUrl.href}

Este enlace tiene una validez de 30 minutos.

Si no solicitaste este cambio, ignora este mensaje.`
    });
}

module.exports = {
    getEmailConfig,
    sendActivationEmail,
    sendResetPasswordEmail
};
