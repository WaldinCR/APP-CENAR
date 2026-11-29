const { Schema, model } = require('mongoose');
const { CONFIGURATION_TYPES } = require('./constants');
const { toJSONPlugin } = require('./plugins');

const configurationSchema = new Schema({
    key: {
        type: String,
        required: true,
        trim: true,
        uppercase: true
    },
    value: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        enum: CONFIGURATION_TYPES,
        required: true
    },
    description: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

configurationSchema.index({ key: 1 }, { unique: true });

toJSONPlugin(configurationSchema);

module.exports = model('Configuration', configurationSchema);
