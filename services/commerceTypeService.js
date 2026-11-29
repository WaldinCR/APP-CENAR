const mongoose = require('mongoose');

const {
    CommerceType,
    Commerce,
    Category,
    Product,
    Order,
    Favorite,
    User,
    ROLES,
    ORDER_STATUS
} = require('../models');

const {
    saveImage,
    deleteImage
} = require('../utils/fileStorage');

const ICON_FOLDER = 'commerce-types';

function duplicateNameError() {
    const error = new Error('Ya existe un tipo de comercio con ese nombre.');
    error.status = 409;
    return error;
}

function isDuplicateKey(error) {
    return error?.code === 11000;
}

async function getAll() {
    const [types, counts] = await Promise.all([
        CommerceType.find().sort({ name: 1 }).lean(),
        Commerce.aggregate([
            { $group: { _id: '$commerceType', total: { $sum: 1 } } }
        ])
    ]);

    const totals = new Map(
        counts.map(item => [String(item._id), item.total])
    );

    return types.map(type => ({
        id: String(type._id),
        name: type.name,
        description: type.description,
        icon: type.icon,
        commerceCount: totals.get(String(type._id)) || 0
    }));
}

async function getById(id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const type = await CommerceType.findById(id).lean();

    if (!type) {
        return null;
    }

    return {
        id: String(type._id),
        name: type.name,
        description: type.description,
        icon: type.icon
    };
}

async function create(data, file) {
    const icon = await saveImage(file, ICON_FOLDER);

    try {
        await CommerceType.create({
            name: data.name,
            description: data.description,
            icon
        });
    } catch (error) {
        await deleteImage(icon);
        throw isDuplicateKey(error) ? duplicateNameError() : error;
    }
}

async function update(id, data, file) {
    const type = await CommerceType.findById(id);

    if (!type) {
        return null;
    }

    const previousIcon = type.icon;
    const newIcon = file ? await saveImage(file, ICON_FOLDER) : null;

    type.name = data.name;
    type.description = data.description;

    if (newIcon) {
        type.icon = newIcon;
    }

    try {
        await type.save();
    } catch (error) {
        await deleteImage(newIcon);
        throw isDuplicateKey(error) ? duplicateNameError() : error;
    }

    if (newIcon) {
        await deleteImage(previousIcon);
    }

    return type;
}

async function getDeleteImpact(id) {
    const commerceIds = await Commerce.find({ commerceType: id }).distinct('_id');

    const [products, orders] = await Promise.all([
        Product.countDocuments({ commerce: { $in: commerceIds } }),
        Order.countDocuments({ commerce: { $in: commerceIds } })
    ]);

    return {
        commerces: commerceIds.length,
        products,
        orders
    };
}

async function remove(id) {
    const type = await CommerceType.findById(id);

    if (!type) {
        return false;
    }

    const commerces = await Commerce.find({ commerceType: id })
        .select('_id user logo')
        .lean();

    const commerceIds = commerces.map(commerce => commerce._id);
    const commerceUserIds = commerces.map(commerce => commerce.user);

    const products = await Product.find({ commerce: { $in: commerceIds } })
        .select('image')
        .lean();

    const busyDeliveries = await Order.find({
        commerce: { $in: commerceIds },
        status: ORDER_STATUS.IN_PROGRESS,
        delivery: { $ne: null }
    }).distinct('delivery');

    await User.updateMany(
        { _id: { $in: busyDeliveries }, role: ROLES.DELIVERY },
        { isAvailable: true }
    );

    await Promise.all([
        Order.deleteMany({ commerce: { $in: commerceIds } }),
        Favorite.deleteMany({ commerce: { $in: commerceIds } }),
        Product.deleteMany({ commerce: { $in: commerceIds } }),
        Category.deleteMany({ commerce: { $in: commerceIds } })
    ]);

    await Commerce.deleteMany({ _id: { $in: commerceIds } });

    await User.deleteMany({
        _id: { $in: commerceUserIds },
        role: ROLES.COMMERCE
    });

    await type.deleteOne();

    await Promise.all([
        deleteImage(type.icon),
        ...commerces.map(commerce => deleteImage(commerce.logo)),
        ...products.map(product => deleteImage(product.image))
    ]);

    return true;
}

module.exports = {
    getAll,
    getById,
    create,
    update,
    getDeleteImpact,
    remove
};
