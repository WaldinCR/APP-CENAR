const { Schema, model } = require('mongoose');
const { toJSONPlugin } = require('./plugins');

const favoriteSchema = new Schema({
    client: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    commerce: {
        type: Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    }
}, {
    timestamps: true
});

favoriteSchema.index({ client: 1, commerce: 1 }, { unique: true });
favoriteSchema.index({ commerce: 1 });

toJSONPlugin(favoriteSchema);

module.exports = model('Favorite', favoriteSchema);
