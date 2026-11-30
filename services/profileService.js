const {
    User,
    Commerce,
    ROLES
} = require('../models');

const {
    saveImage,
    deleteImage
} = require('../utils/fileStorage');

const roles = {
    client: ROLES.CLIENT,
    delivery: ROLES.DELIVERY,
    commerce: ROLES.COMMERCE
};

function createError(message, status) {
    const error = new Error(message);
    error.status = status;

    return error;
}

async function findUser(userId, role) {
    const user = await User.findOne({
        _id: userId,
        role: roles[role],
        isActive: true
    }).lean();

    if (!user) {
        throw createError(
            'El usuario no esta disponible.',
            403
        );
    }

    return user;
}

async function getProfile(userId, role) {
    const user = await findUser(userId, role);

    if (role === 'commerce') {
        const commerce = await Commerce.findOne({
            user: user._id
        }).lean();

        if (!commerce) {
            throw createError(
                'El comercio no existe.',
                404
            );
        }

        return {
            name: commerce.name,
            phone: user.phone,
            email: user.email,
            openingTime: commerce.openingTime,
            closingTime: commerce.closingTime,
            image: commerce.logo
        };
    }

    return {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        image: user.profileImage
    };
}

async function updatePerson(user, data, file) {
    const updates = {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone
    };

    let newImage;

    if (file) {
        newImage = await saveImage(
            file,
            'profiles'
        );

        updates.profileImage = newImage;
    }

    let previousUser;

    try {
        previousUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                role: user.role,
                isActive: true
            },
            {
                $set: updates
            },
            {
                returnDocument: 'before',
                runValidators: true
            }
        );

        if (!previousUser) {
            throw createError(
                'El usuario no esta disponible.',
                403
            );
        }

    } catch (error) {
        if (newImage) {
            await deleteImage(newImage);
        }

        throw error;
    }

    if (newImage) {
        await deleteImage(previousUser.profileImage);
    }

    return {
        name: `${data.firstName} ${data.lastName}`,
        email: previousUser.email
    };
}

async function updateCommerce(user, data, file) {
    const commerce = await Commerce.findOne({
        user: user._id
    }).lean();

    if (!commerce) {
        throw createError(
            'El comercio no existe.',
            404
        );
    }

    const email = data.email.trim().toLowerCase();

    const existingEmail = await User.exists({
        _id: {
            $ne: user._id
        },
        email
    });

    if (existingEmail) {
        throw createError(
            'El correo ya esta registrado.',
            409
        );
    }

    const updates = {
        openingTime: data.openingTime,
        closingTime: data.closingTime
    };

    let newLogo;
    let previousCommerce;

    if (file) {
        newLogo = await saveImage(
            file,
            'commerces'
        );

        updates.logo = newLogo;
    }

    try {
        previousCommerce = await Commerce.findOneAndUpdate(
            {
                _id: commerce._id,
                user: user._id
            },
            {
                $set: updates
            },
            {
                returnDocument: 'before',
                runValidators: true
            }
        );

        if (!previousCommerce) {
            throw createError(
                'El comercio no existe.',
                404
            );
        }

        const result = await User.updateOne(
            {
                _id: user._id,
                role: ROLES.COMMERCE,
                isActive: true
            },
            {
                $set: {
                    phone: data.phone,
                    email
                }
            },
            {
                runValidators: true
            }
        );

        if (!result.matchedCount) {
            throw createError(
                'El usuario no esta disponible.',
                403
            );
        }

    } catch (error) {
        let safeToDelete = !previousCommerce;

        if (previousCommerce) {
            const rollback = {
                openingTime: previousCommerce.openingTime,
                closingTime: previousCommerce.closingTime
            };

            if (newLogo) {
                rollback.logo = previousCommerce.logo;
            }

            try {
                const result = await Commerce.updateOne(
                    {
                        _id: commerce._id,
                        ...updates
                    },
                    {
                        $set: rollback
                    }
                );

                safeToDelete = result.matchedCount === 1;

            } catch {
                console.error(
                    'No se pudo revertir la actualizacion del comercio.'
                );
            }
        }

        if (newLogo && safeToDelete) {
            await deleteImage(newLogo);
        }

        if (error.code === 11000) {
            throw createError(
                'El correo ya esta registrado.',
                409
            );
        }

        throw error;
    }

    if (newLogo) {
        await deleteImage(previousCommerce.logo);
    }

    return {
        name: commerce.name,
        email
    };
}

async function updateProfile(userId, role, data, file) {
    const user = await findUser(userId, role);

    if (role === 'commerce') {
        return updateCommerce(user, data, file);
    }

    return updatePerson(user, data, file);
}

module.exports = {
    getProfile,
    updateProfile
};