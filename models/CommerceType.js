const { Schema, model } = require('mongoose');
const { toJSONPlugin } = require('./plugins');

const commerceTypeSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    description: {
        type: String,
        trim: true,
        maxlength: 250
    },
    icon: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

commerceTypeSchema.index(
    { name: 1 },
    { unique: true, collation: { locale: 'es', strength: 2 } }
);

toJSONPlugin(commerceTypeSchema);

module.exports = model('CommerceType', commerceTypeSchema);
