const mongoose = require('mongoose');

const { mongodbUri } = require('./env');

async function connectDatabase() {
    try {
        await mongoose.connect(mongodbUri, {
            serverSelectionTimeoutMS: 5000
        });
    } catch (error) {
        throw new Error(
            `No se pudo conectar a MongoDB: ${error.message}`
        );
    }

    mongoose.connection.on('error', error => {
        console.error('Error de MongoDB:', error.message);
    });

    return mongoose.connection.name;
}

async function disconnectDatabase() {
    await mongoose.disconnect();
}

module.exports = {
    connectDatabase,
    disconnectDatabase
};
