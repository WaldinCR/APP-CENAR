const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const {
    User,
    ROLES
} = require('../models');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;

    return error;
}

function formatAdmin(user, currentUserId) {
    return {
        id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        nationalId: user.nationalId,
        userName: user.userName,
        email: user.email,
        phone: user.phone,
        isActive: user.isActive,
        isDefault: user.isDefault,
        isCurrent: user._id.toString() === currentUserId,
        canModify: !user.isDefault &&
            user._id.toString() !== currentUserId
    };
}

async function listAdmins(currentUserId) {
    const admins = await User.find({
        role: ROLES.ADMIN
    })
        .sort({
            isDefault: -1,
            firstName: 1,
            lastName: 1
        })
        .lean();

    return admins.map(admin =>
        formatAdmin(admin, currentUserId)
    );
}

async function getEditableAdmin(id, currentUserId) {
    if (!mongoose.isObjectIdOrHexString(id)) {
        throw createError(
            'Identificador no valido.',
            400
        );
    }

    const admin = await User.findOne({
        _id: id,
        role: ROLES.ADMIN
    }).lean();

    if (!admin) {
        throw createError(
            'El administrador no existe.',
            404
        );
    }

    const result = formatAdmin(
        admin,
        currentUserId
    );

    if (!result.canModify) {
        throw createError(
            'Este administrador no puede ser modificado.',
            403
        );
    }

    return result;
}

async function validateUniqueUser(data, excludedId) {
    const filter = excludedId
        ? { _id: { $ne: excludedId } }
        : {};

    const emailExists = await User.exists({
        ...filter,
        email: data.email.trim().toLowerCase()
    });

    if (emailExists) {
        throw createError(
            'El correo ya esta registrado.',
            409
        );
    }

    const usernameExists = await User.exists({
        ...filter,
        userName: data.userName.trim()
    }).collation({
        locale: 'en',
        strength: 2
    });

    if (usernameExists) {
        throw createError(
            'El nombre de usuario ya esta registrado.',
            409
        );
    }
}

async function prepareData(data) {
    if (
        typeof data.password !== 'string' ||
        data.password.length < 8 ||
        Buffer.byteLength(data.password, 'utf8') > 72 ||
        data.password !== data.confirmPassword
    ) {
        throw createError(
            'Las contrasenas no son validas o no coinciden.',
            400
        );
    }

    return {
        firstName: data.firstName,
        lastName: data.lastName,
        nationalId: data.nationalId,
        userName: data.userName,
        email: data.email.trim().toLowerCase(),
        phone: data.phone,
        password: await bcrypt.hash(
            data.password,
            12
        )
    };
}

function handleDatabaseError(error) {
    if (error.code === 11000) {
        throw createError(
            'El correo o nombre de usuario ya existe.',
            409
        );
    }

    if (error.name === 'ValidationError') {
        throw createError(
            'Los datos ingresados no son validos.',
            422
        );
    }

    throw error;
}

async function createAdmin(data) {
    await validateUniqueUser(data);

    const adminData = await prepareData(data);

    try {
        await User.create({
            ...adminData,
            role: ROLES.ADMIN,
            isActive: true,
            isDefault: false
        });

    } catch (error) {
        handleDatabaseError(error);
    }
}

async function updateAdmin(id, currentUserId, data) {
    await getEditableAdmin(id, currentUserId);

    await validateUniqueUser(data, id);

    const adminData = await prepareData(data);

    try {
        const result = await User.updateOne(
            {
                _id: id,
                role: ROLES.ADMIN,
                isDefault: { $ne: true }
            },
            {
                $set: adminData,
                $unset: {
                    resetPasswordTokenHash: 1,
                    resetPasswordTokenExpiresAt: 1
                }
            },
            {
                runValidators: true
            }
        );

        if (!result.matchedCount) {
            throw createError(
                'No se pudo modificar el administrador.',
                404
            );
        }

    } catch (error) {
        handleDatabaseError(error);
    }
}

async function updateStatus(id, currentUserId, isActive) {
    await getEditableAdmin(id, currentUserId);

    if (typeof isActive !== 'boolean') {
        throw createError(
            'Estado no valido.',
            400
        );
    }

    const result = await User.updateOne(
        {
            _id: id,
            role: ROLES.ADMIN,
            isDefault: { $ne: true }
        },
        {
            $set: {
                isActive
            },
            $unset: {
                activationTokenHash: 1,
                activationTokenExpiresAt: 1,
                resetPasswordTokenHash: 1,
                resetPasswordTokenExpiresAt: 1
            }
        }
    );

    if (!result.matchedCount) {
        throw createError(
            'No se pudo actualizar el administrador.',
            404
        );
    }
}

module.exports = {
    listAdmins,
    getEditableAdmin,
    createAdmin,
    updateAdmin,
    updateStatus
};