const { Schema, model } = require('mongoose');
const { toJSONPlugin } = require('./plugins');

const productSchema = new Schema({
    commerce: {
        type: Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    },
    category: {
        type: Schema.Types.ObjectId,
        ref: 'Category',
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
        required: true,
        trim: true,
        maxlength: 500
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    image: {
        type: String,
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

productSchema.index({ commerce: 1, category: 1 });
productSchema.index({ commerce: 1, isActive: 1 });

toJSONPlugin(productSchema);

module.exports = model('Product', productSchema);
