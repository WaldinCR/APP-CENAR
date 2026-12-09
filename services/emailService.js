
const { Resend } = require('resend');

function getEmailConfig() {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM;
    const baseUrl = process.env.APP_BASE_URL;

    if (!apiKey || !from || !baseUrl) {
        const error = new Error(
            'El servicio de correo no esta configurado.'
        );

        error.status = 503;
        throw error;
    }

    return {
        apiKey,
        from,
        baseUrl
    };
}

// Enviar correo utilizando Resend
async function sendEmail({ to, subject, text }) {
    const config = getEmailConfig();

    const resend = new Resend(config.apiKey);

    const { data, error } = await resend.emails.send({
        from: config.from,
        to,
        subject,
        text
    });

    if (error) {
        const emailError = new Error(
            `No fue posible enviar el correo: ${error.message}`
        );

        emailError.status = 502;
        throw emailError;
    }

    return data;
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
