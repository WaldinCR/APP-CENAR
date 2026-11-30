
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const {
    User,
    Commerce,
    CommerceType,
    ROLES
} = require('../models');

const {
    saveImage,
    deleteImage
} = require('../utils/fileStorage');

const {
    getEmailConfig,
    sendActivationEmail,
    sendResetPasswordEmail
} = require('./emailService');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;

    return error;
}

function hashToken(token) {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
}

function generateActivationToken() {
    const token = crypto.randomBytes(32).toString('hex');

    return {
        token,
        hash: hashToken(token),
        expiresAt: new Date(
            Date.now() + 24 * 60 * 60 * 1000
        )
    };
}

async function findUserByIdentifier(identifier) {
    identifier = identifier.trim();

    if (identifier.includes('@')) {
        return User.findOne({
            email: identifier.toLowerCase()
        }).select('+password');
    }

    return User.findOne({
        userName: identifier
    }).collation({
        locale: 'en',
        strength: 2
    }).select('+password');
}

async function login({ email, password }) {
    const user = await findUserByIdentifier(email);

    const validPassword = user &&
        Buffer.byteLength(password, 'utf8') <= 72 &&
        await bcrypt.compare(password, user.password);

    if (!validPassword) {
        throw createError(
            'Credenciales incorrectas.',
            401
        );
    }

    if (!user.isActive) {
        throw createError(
            'Su cuenta esta inactiva. Revise su correo o contacte con un administrador.',
            403
        );
    }

    let name = [
        user.firstName,
        user.lastName
    ].filter(Boolean).join(' ');

    if (user.role === ROLES.COMMERCE) {
        const commerce = await Commerce.findOne({
            user: user._id
        }).lean();

        name = commerce?.name || user.userName;
    }

   return {
    passwordVersion: hashToken(user.password),
    user: {
        id: user._id.toString(),
        name: name || user.userName,
        email: user.email,
        role: user.role
    }
};
}

async function validateUniqueUser(email, userName) {
    const existingEmail = await User.exists({
        email: email.trim().toLowerCase()
    });

    if (existingEmail) {
        throw createError(
            'El correo ya esta registrado.',
            409
        );
    }

    const existingUserName = await User.exists({
        userName: userName.trim()
    }).collation({
        locale: 'en',
        strength: 2
    });

    if (existingUserName) {
        throw createError(
            'El nombre de usuario ya esta registrado.',
            409
        );
    }
}

function validatePassword(password, confirmPassword) {
    if (
        typeof password !== 'string' ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw createError(
            'La contrasena debe tener al menos 8 caracteres y no superar 72 bytes.',
            400
        );
    }

    if (password !== confirmPassword) {
        throw createError(
            'Las contrasenas no coinciden.',
            400
        );
    }
}

function handleRegistrationError(error) {
    if (error.code === 11000) {
        throw createError(
            'El correo o nombre de usuario ya existe.',
            409
        );
    }

    if (error.name === 'ValidationError') {
        throw createError(
            'Los datos del registro no son validos.',
            422
        );
    }

    throw error;
}

async function notifyActivation(email, token) {
    try {
        await sendActivationEmail(email, token);

    } catch {
        throw createError(
            'La cuenta fue creada, pero no se pudo enviar el correo de activacion. Contacte con un administrador.',
            503
        );
    }
}

async function register(data, file) {
    const roles = {
        client: ROLES.CLIENT,
        delivery: ROLES.DELIVERY
    };

    const role = roles[data.role];

    if (!role) {
        throw createError('Rol no permitido.', 400);
    }

    validatePassword(
        data.password,
        data.confirmPassword
    );

    await validateUniqueUser(
        data.email,
        data.userName
    );

    getEmailConfig();

    const password = await bcrypt.hash(
        data.password,
        12
    );

    const activation = generateActivationToken();

    const profileImage = await saveImage(
        file,
        'profiles'
    );

    let user;

    try {
        user = await User.create({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            email: data.email,
            userName: data.userName,
            password,
            profileImage,
            role,
            isActive: false,
            activationTokenHash: activation.hash,
            activationTokenExpiresAt: activation.expiresAt
        });

    } catch (error) {
        await deleteImage(profileImage);

        handleRegistrationError(error);
    }

    await notifyActivation(
        user.email,
        activation.token
    );

    return user.toJSON();
}

async function getCommerceTypes() {
    const commerceTypes = await CommerceType.find()
        .select('name')
        .sort({ name: 1 })
        .lean();

    return commerceTypes.map(type => ({
        id: type._id.toString(),
        name: type.name
    }));
}

async function registerCommerce(data, file) {
    validatePassword(
        data.password,
        data.confirmPassword
    );

    await validateUniqueUser(
        data.email,
        data.userName
    );

    if (!mongoose.isValidObjectId(data.commerceTypeId)) {
        throw createError(
            'Tipo de comercio no valido.',
            400
        );
    }

    const commerceType = await CommerceType.findById(
        data.commerceTypeId
    );

    if (!commerceType) {
        throw createError(
            'El tipo de comercio no existe.',
            404
        );
    }

    getEmailConfig();

    const password = await bcrypt.hash(
        data.password,
        12
    );

    const activation = generateActivationToken();

    const logo = await saveImage(
        file,
        'commerces'
    );

    let user;
    let commerce;

    try {
        user = await User.create({
            userName: data.userName,
            email: data.email,
            phone: data.phone,
            password,
            role: ROLES.COMMERCE,
            isActive: false,
            activationTokenHash: activation.hash,
            activationTokenExpiresAt: activation.expiresAt
        });

        commerce = await Commerce.create({
            user: user._id,
            name: data.name,
            logo,
            openingTime: data.openingTime,
            closingTime: data.closingTime,
            commerceType: commerceType._id
        });

    } catch (error) {
        if (user) {
            await User.deleteOne({
                _id: user._id
            });
        }

        await deleteImage(logo);

        handleRegistrationError(error);
    }

    await notifyActivation(
        user.email,
        activation.token
    );

    return {
        user: user.toJSON(),
        commerce: commerce.toJSON()
    };
}

async function activateAccount(token) {
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        throw createError(
            'Token de activacion no valido.',
            400
        );
    }

    const user = await User.findOneAndUpdate(
        {
            activationTokenHash: hashToken(token),
            activationTokenExpiresAt: {
                $gt: new Date()
            },
            isActive: false
        },
        {
            $set: {
                isActive: true
            },
            $unset: {
                activationTokenHash: 1,
                activationTokenExpiresAt: 1
            }
        },
        {
            returnDocument: 'after'
        }
    );

    if (!user) {
        throw createError(
            'El enlace es invalido, ha expirado o ya fue utilizado.',
            400
        );
    }

    return user.toJSON();
}

async function forgotPassword(identifier) {
    getEmailConfig();

    const user = await findUserByIdentifier(identifier);

    if (!user) {
        return;
    }

    const token = crypto.randomBytes(32).toString('hex');

    const tokenHash = hashToken(token);

    const expiresAt = new Date(
        Date.now() + 30 * 60 * 1000
    );

    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                resetPasswordTokenHash: tokenHash,
                resetPasswordTokenExpiresAt: expiresAt
            }
        }
    );

    try {
        await sendResetPasswordEmail(
            user.email,
            token
        );

    } catch {
        await User.updateOne(
            {
                _id: user._id,
                resetPasswordTokenHash: tokenHash
            },
            {
                $unset: {
                    resetPasswordTokenHash: 1,
                    resetPasswordTokenExpiresAt: 1
                }
            }
        );

        console.error(
            'No se pudo enviar el correo de recuperacion.'
        );
    }
}

async function isResetTokenValid(token) {
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return false;
    }

    const user = await User.exists({
        resetPasswordTokenHash: hashToken(token),
        resetPasswordTokenExpiresAt: {
            $gt: new Date()
        }
    });

    return Boolean(user);
}

async function resetPassword(
    token,
    password,
    confirmPassword
) {
    validatePassword(
        password,
        confirmPassword
    );

    if (!await isResetTokenValid(token)) {
        throw createError(
            'El enlace es invalido, ha expirado o ya fue utilizado.',
            400
        );
    }

    const hashedPassword = await bcrypt.hash(
        password,
        12
    );

    const user = await User.findOneAndUpdate(
        {
            resetPasswordTokenHash: hashToken(token),
            resetPasswordTokenExpiresAt: {
                $gt: new Date()
            }
        },
        {
            $set: {
                password: hashedPassword
            },
            $unset: {
                resetPasswordTokenHash: 1,
                resetPasswordTokenExpiresAt: 1
            }
        },
        {
            returnDocument: 'after'
        }
    );

    if (!user) {
        throw createError(
            'El enlace es invalido, ha expirado o ya fue utilizado.',
            400
        );
    }
}

async function resendActivation(identifier) {
    getEmailConfig();

    const user = await findUserByIdentifier(identifier);

    if (!user || user.isActive) {
        return;
    }

    const activation = generateActivationToken();

    const result = await User.updateOne(
        {
            _id: user._id,
            isActive: false,
            activationTokenHash: {
                $type: 'string'
            }
        },
        {
            $set: {
                activationTokenHash: activation.hash,
                activationTokenExpiresAt: activation.expiresAt
            }
        }
    );

    if (!result.matchedCount) {
        return;
    }

    try {
        await sendActivationEmail(
            user.email,
            activation.token
        );

    } catch {
        console.error(
            'No se pudo reenviar el correo de activacion.'
        );
    }
}

module.exports = {
    login,
    register,
    getCommerceTypes,
    registerCommerce,
    activateAccount,
    forgotPassword,
    isResetTokenValid,
    resetPassword,
    resendActivation
};