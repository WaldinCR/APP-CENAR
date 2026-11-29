const mongoose = require('mongoose');

const {
    Category,
    Order,
    Product
} = require('../models');

const {
    saveImage,
    deleteImage
} = require('../utils/fileStorage');

const { formatMoney } = require('../utils/formatters');

const IMAGE_FOLDER = 'products';

function invalidCategoryError() {
    const error = new Error('Seleccione una de sus categorías.');
    error.status = 400;
    return error;
}

async function deleteUnusedImage(image) {
    if (!image || await Order.exists({ 'items.image': image })) {
        return;
    }

    await deleteImage(image);
}

async function assertOwnCategory(commerce, categoryId) {
    const exists = mongoose.isValidObjectId(categoryId) &&
        await Category.exists({ _id: categoryId, commerce: commerce._id });

    if (!exists) {
        throw invalidCategoryError();
    }
}

async function getCategoryOptions(commerce, selectedId) {
    const categories = await Category.find({ commerce: commerce._id })
        .sort({ name: 1 })
        .lean();

    return categories.map(category => ({
        id: String(category._id),
        name: category.name,
        selected: String(category._id) === String(selectedId)
    }));
}

async function getAll(commerce) {
    const products = await Product.find({ commerce: commerce._id })
        .populate('category', 'name')
        .sort({ name: 1 })
        .lean();

    return products.map(product => ({
        id: String(product._id),
        name: product.name,
        description: product.description,
        image: product.image,
        price: formatMoney(product.price),
        categoryName: product.category?.name || 'Sin categoría'
    }));
}

async function getById(commerce, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const product = await Product.findOne({
        _id: id,
        commerce: commerce._id
    }).lean();

    if (!product) {
        return null;
    }

    return {
        id: String(product._id),
        name: product.name,
        description: product.description,
        price: product.price,
        image: product.image,
        categoryId: String(product.category)
    };
}

async function create(commerce, data, file) {
    await assertOwnCategory(commerce, data.categoryId);

    const image = await saveImage(file, IMAGE_FOLDER);

    try {
        await Product.create({
            commerce: commerce._id,
            category: data.categoryId,
            name: data.name,
            description: data.description,
            price: data.price,
            image
        });
    } catch (error) {
        await deleteImage(image);
        throw error;
    }
}

async function update(commerce, id, data, file) {
    const product = await Product.findOne({
        _id: id,
        commerce: commerce._id
    });

    if (!product) {
        return false;
    }

    await assertOwnCategory(commerce, data.categoryId);

    const previousImage = product.image;
    const newImage = file ? await saveImage(file, IMAGE_FOLDER) : null;

    product.category = data.categoryId;
    product.name = data.name;
    product.description = data.description;
    product.price = data.price;

    if (newImage) {
        product.image = newImage;
    }

    try {
        await product.save();
    } catch (error) {
        await deleteImage(newImage);
        throw error;
    }

    if (newImage) {
        await deleteUnusedImage(previousImage);
    }

    return true;
}

async function remove(commerce, id) {
    const product = await Product.findOneAndDelete({
        _id: id,
        commerce: commerce._id
    }).lean();

    if (!product) {
        return false;
    }

    await deleteUnusedImage(product.image);

    return true;
}

module.exports = {
    deleteUnusedImage,
    getCategoryOptions,
    getAll,
    getById,
    create,
    update,
    remove
};
