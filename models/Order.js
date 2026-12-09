
const { Schema, model } = require('mongoose');
const { ORDER_STATUS } = require('./constants');
const { toJSONPlugin } = require('./plugins');

const orderItemSchema = new Schema({
    product: {
        type: Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    name: {
        type: String,
        required: true
    },
    image: {
        type: String
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: 'quantity debe ser un entero.'
        }
    }
}, {
    _id: false
});

const addressSnapshotSchema = new Schema({
    label: String,
    street: String,
    sector: String,
    city: String,
    reference: String
}, {
    _id: false
});

const orderSchema = new Schema({
    seedKey: {
        type: String,
        trim: true,
        select: false
    },
    client: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    commerce: {
        type: Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    },
    delivery: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    address: {
        type: Schema.Types.ObjectId,
        ref: 'Address',
        required: true
    },
    deliveryAddress: {
        type: addressSnapshotSchema,
        required: true
    },
    items: {
        type: [orderItemSchema],
        validate: {
            validator: items => items.length > 0,
            message: 'El pedido debe tener al menos un producto.'
        }
    },
    subtotal: {
        type: Number,
        required: true,
        min: 0
    },
    itbisPercentage: {
        type: Number,
        required: true,
        min: 0
    },
    itbisAmount: {
        type: Number,
        required: true,
        min: 0
    },
    total: {
        type: Number,
        required: true,
        min: 0
    },
    status: {
        type: String,
        enum: Object.values(ORDER_STATUS),
        default: ORDER_STATUS.PENDING
    },
    assignedAt: Date,
    completedAt: Date
}, {
    timestamps: true
});

orderSchema.virtual('productCount').get(function () {
    return (this.items || []).reduce(
        (sum, item) => sum + item.quantity,
        0
    );
});

orderSchema.index(
    { seedKey: 1 },
    {
        unique: true,
        sparse: true
    }
);

orderSchema.index({ client: 1, createdAt: -1 });
orderSchema.index({ commerce: 1, createdAt: -1 });
orderSchema.index({ delivery: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

orderSchema.index(
    { delivery: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: ORDER_STATUS.IN_PROGRESS
        }
    }
);

toJSONPlugin(orderSchema);

module.exports = model('Order', orderSchema);
