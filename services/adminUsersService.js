const mongoose = require('mongoose');

const {
    User,
    Commerce,
    Order,
    ROLES,
    ORDER_STATUS
} = require('../models');

const { paginate } = require('../utils/pagination');

const types = new Map([
    ['clients', {
        role: ROLES.CLIENT,
        title: 'Listado de clientes',
        orderField: 'client',
        orderLabel: 'Pedidos realizados'
    }],
    ['deliveries', {
        role: ROLES.DELIVERY,
        title: 'Listado de delivery',
        orderField: 'delivery',
        orderLabel: 'Pedidos entregados'
    }],
    ['commerces', {
        role: ROLES.COMMERCE,
        title: 'Listado de comercios',
        orderField: 'commerce',
        orderLabel: 'Pedidos recibidos'
    }]
]);

function createError(message, status) {
    const error = new Error(message);
    error.status = status;

    return error;
}

function getType(type) {
    const config = types.get(type);

    if (!config) {
        throw createError(
            'Tipo de usuario no valido.',
            404
        );
    }

    return config;
}

async function getOrderCounts(field, ids, filters = {}) {
    const results = await Order.aggregate([
        {
            $match: {
                [field]: {
                    $in: ids
                },
                ...filters
            }
        },
        {
            $group: {
                _id: `$${field}`,
                count: {
                    $sum: 1
                }
            }
        }
    ]);

    return new Map(
        results.map(item => [
            item._id.toString(),
            item.count
        ])
    );
}

async function getPeople(users, config) {
    const filters = config.role === ROLES.DELIVERY
        ? { status: ORDER_STATUS.COMPLETED }
        : {};

    const counts = await getOrderCounts(
        config.orderField,
        users.map(user => user._id),
        filters
    );

    return users.map(user => ({
        id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        email: user.email,
        isActive: user.isActive,
        orderCount: counts.get(
            user._id.toString()
        ) || 0
    }));
}

async function getCommerces(users) {
    const commerces = await Commerce.find({
        user: {
            $in: users.map(user => user._id)
        }
    }).lean();

    const commerceMap = new Map(
        commerces.map(commerce => [
            commerce.user.toString(),
            commerce
        ])
    );

    const counts = await getOrderCounts(
        'commerce',
        commerces.map(commerce => commerce._id)
    );

    return users.map(user => {
        const commerce = commerceMap.get(
            user._id.toString()
        );

        return {
            id: user._id.toString(),
            name: commerce?.name || user.userName,
            logo: commerce?.logo || null,
            phone: user.phone,
            email: user.email,
            openingTime: commerce?.openingTime,
            closingTime: commerce?.closingTime,
            isActive: user.isActive,
            orderCount: commerce
                ? counts.get(
                    commerce._id.toString()
                ) || 0
                : 0
        };
    }).sort((a, b) =>
        a.name.localeCompare(b.name, 'es')
    );
}

async function findCommerceUsers(skip, limit) {
    const page = await User.aggregate([
        { $match: { role: ROLES.COMMERCE } },
        {
            $lookup: {
                from: Commerce.collection.name,
                localField: '_id',
                foreignField: 'user',
                as: 'commerce'
            }
        },
        {
            $addFields: {
                sortName: {
                    $ifNull: [{ $first: '$commerce.name' }, '$userName']
                }
            }
        },
        { $sort: { sortName: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: { _id: 1 } }
    ]).collation({ locale: 'es' });

    const users = await User.find({
        _id: { $in: page.map(user => user._id) }
    }).lean();

    const byId = new Map(users.map(user => [String(user._id), user]));

    return page.map(user => byId.get(String(user._id))).filter(Boolean);
}

async function listUsers(type, requestedPage) {
    const config = getType(type);

    const total = await User.countDocuments({ role: config.role });

    const { skip, limit, view } = paginate(
        requestedPage,
        total,
        `/admin/users/${type}`
    );

    const users = config.role === ROLES.COMMERCE
        ? await findCommerceUsers(skip, limit)
        : await User.find({ role: config.role })
            .sort({ firstName: 1, lastName: 1, _id: 1 })
            .collation({ locale: 'es' })
            .skip(skip)
            .limit(limit)
            .lean();

    const items = config.role === ROLES.COMMERCE
        ? await getCommerces(users)
        : await getPeople(users, config);

    return {
        title: config.title,
        orderLabel: config.orderLabel,
        isCommerce: config.role === ROLES.COMMERCE,
        items,
        total,
        pagination: view
    };
}

async function updateStatus(type, userId, isActive) {
    const config = getType(type);

    if (
        typeof userId !== 'string' ||
        !mongoose.isObjectIdOrHexString(userId)
    ) {
        throw createError(
            'Identificador de usuario no valido.',
            400
        );
    }

    if (typeof isActive !== 'boolean') {
        throw createError(
            'Estado de usuario no valido.',
            400
        );
    }

    const hasOrderInProgress = () => Order.exists({
        delivery: userId,
        status: ORDER_STATUS.IN_PROGRESS
    });

    const blockedError = () => createError(
        'No se puede desactivar este delivery porque tiene un pedido en proceso. Inténtelo cuando lo entregue.',
        409
    );

    const checkDelivery = config.role === ROLES.DELIVERY && !isActive;

    if (checkDelivery && await hasOrderInProgress()) {
        throw blockedError();
    }

    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            role: config.role,
            isDefault: {
                $ne: true
            }
        },
        {
            $set: {
                isActive
            },
            $unset: {
                activationTokenHash: 1,
                activationTokenExpiresAt: 1
            }
        },
        {
            returnDocument: 'after',
            runValidators: true
        }
    );

    if (!user) {
        throw createError(
            'El usuario no existe o no puede ser modificado.',
            404
        );
    }

    // Un comercio pudo asignarle un pedido justo antes de desactivarlo
    if (checkDelivery && await hasOrderInProgress()) {
        await User.updateOne({ _id: userId }, { $set: { isActive: true } });
        throw blockedError();
    }
}

module.exports = {
    listUsers,
    updateStatus
};