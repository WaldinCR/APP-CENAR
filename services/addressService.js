const mongoose = require('mongoose');

const { Address } = require('../models');

const ADDRESS_FIELDS = ['label', 'street', 'sector', 'city', 'reference'];

function pickAddressFields(data) {
    return Object.fromEntries(
        ADDRESS_FIELDS.map(field => [field, data[field]])
    );
}

function mapAddress(address) {
    return {
        id: String(address._id),
        ...pickAddressFields(address)
    };
}

async function getAll(client) {
    const addresses = await Address.find({ client: client._id })
        .sort({ createdAt: -1 })
        .lean();

    return addresses.map(mapAddress);
}

async function getById(client, id) {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const address = await Address.findOne({
        _id: id,
        client: client._id
    }).lean();

    return address ? mapAddress(address) : null;
}

async function create(client, data) {
    await Address.create({
        client: client._id,
        ...pickAddressFields(data)
    });
}

async function update(client, id, data) {
    const result = await Address.updateOne(
        { _id: id, client: client._id },
        pickAddressFields(data),
        { runValidators: true }
    );

    return result.matchedCount > 0;
}

async function remove(client, id) {
    const result = await Address.deleteOne({
        _id: id,
        client: client._id
    });

    return result.deletedCount > 0;
}

module.exports = {
    pickAddressFields,
    getAll,
    getById,
    create,
    update,
    remove
};
