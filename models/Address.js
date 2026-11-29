const { Schema, model } = require('mongoose');
const { toJSONPlugin } = require('./plugins');

function requiredText(maxlength) {
    return {
        type: String,
        required: true,
        trim: true,
        maxlength
    };
}

const addressSchema = new Schema({
    client: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    label: requiredText(60),
    street: requiredText(150),
    sector: requiredText(100),
    city: requiredText(100),
    reference: requiredText(250)
}, {
    timestamps: true
});

addressSchema.index({ client: 1, createdAt: -1 });

toJSONPlugin(addressSchema);

module.exports = model('Address', addressSchema);
