const nodemailer = require('nodemailer');

function getEmailConfig() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    const from = process.env.SMTP_FROM;
    const baseUrl = process.env.APP_BASE_URL;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (
        !host ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !from ||
        !baseUrl ||
        Boolean(user) !== Boolean(pass)
    ) {
        const error = new Error(
            'El servicio de correo no esta configurado.'
        );

        error.status = 503;
        throw error;
    }

    return {
        host,
        port,
        from,
        baseUrl,
        user,
        pass
    };
}

async function sendActivationEmail(email, token) {
    const config = getEmailConfig();

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        auth: config.user
            ? {
                user: config.user,
                pass: config.pass
            }
            : undefined
    });

    const activationUrl = new URL(
        '/auth/activate',
        config.baseUrl
    );

    activationUrl.searchParams.set('token', token);

    await transporter.sendMail({
        from: config.from,
        to: email,
        subject: 'Activa tu cuenta de AppCenar',
        text: `Bienvenido a AppCenar.

Para activar tu cuenta, abre el siguiente enlace:

${activationUrl.href}

Este enlace tiene una validez de 24 horas.

Si no solicitaste este registro, ignora este mensaje.`
    });
}

async function sendResetPasswordEmail(email, token) {
    const config = getEmailConfig();

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        auth: config.user
            ? {
                user: config.user,
                pass: config.pass
            }
            : undefined
    });

    const resetUrl = new URL(
        '/auth/reset-password',
        config.baseUrl
    );

    resetUrl.searchParams.set('token', token);

    await transporter.sendMail({
        from: config.from,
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