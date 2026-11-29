const { Schema, model } = require('mongoose');
const { TIME_PATTERN } = require('./constants');
const { toJSONPlugin } = require('./plugins');

const commerceSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500
    },
    logo: {
        type: String,
        required: true
    },
    openingTime: {
        type: String,
        required: true,
        match: TIME_PATTERN
    },
    closingTime: {
        type: String,
        required: true,
        match: TIME_PATTERN
    },
    commerceType: {
        type: Schema.Types.ObjectId,
        ref: 'CommerceType',
        required: true
    }
}, {
    timestamps: true
});

commerceSchema.index({ user: 1 }, { unique: true });
commerceSchema.index({ commerceType: 1, name: 1 });

toJSONPlugin(commerceSchema);

module.exports = model('Commerce', commerceSchema);
