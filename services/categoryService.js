const mongoose = require('mongoose');

const {
    Category,
    Product
} = require('../models');

const { deleteUnusedImage } = require('./productService');

function duplicateNameError() {
    const error = new Error('Ya tiene una categoría con ese nombre.');
    error.status = 409;
    return error;
}

function mapCategory(category) {
    return {
        id: String(category._id),
        name: category.name,
        description: category.description
    };
}

async function getAll(commerce) {
    const [categories, counts] = await Promise.all([
        Category.find({ commerce: commerce._id }).sort({ name: 1 }).lean(),
        Product.aggregate([
            { $match: { commerce: commerce._id } },
            { $group: { _id: '$category', total: { $sum: 1 } } }
        ])
    ]);

    const totals = new Map(
        counts.map(item => [String(item._id), item.total])
    );

    return categories.map(category => ({
        ...mapCategory(category),
        productCount: totals.get(String(category._id)) || 0
    }));
}

async function getById(commerce, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const category = await Category.findOne({
        _id: id,
        commerce: commerce._id
    }).lean();

    return category ? mapCategory(category) : null;
}

async function create(commerce, data) {
    try {
        await Category.create({
            commerce: commerce._id,
            name: data.name,
            description: data.description
        });
    } catch (error) {
        throw error.code === 11000 ? duplicateNameError() : error;
    }
}

async function update(commerce, id, data) {
    try {
        const result = await Category.updateOne(
            { _id: id, commerce: commerce._id },
            { name: data.name, description: data.description },
            { runValidators: true }
        );

        return result.matchedCount > 0;
    } catch (error) {
        throw error.code === 11000 ? duplicateNameError() : error;
    }
}

async function countProducts(commerce, id) {
    return Product.countDocuments({
        commerce: commerce._id,
        category: id
    });
}

async function remove(commerce, id) {
    const category = await Category.findOne({
        _id: id,
        commerce: commerce._id
    });

    if (!category) {
        return false;
    }

    const products = await Product.find({
        commerce: commerce._id,
        category: category._id
    }).select('image').lean();

    await Product.deleteMany({
        commerce: commerce._id,
        category: category._id
    });

    await category.deleteOne();

    await Promise.all(
        products.map(product => deleteUnusedImage(product.image))
    );

    return true;
}

module.exports = {
    getAll,
    getById,
    create,
    update,
    countProducts,
    remove
};
