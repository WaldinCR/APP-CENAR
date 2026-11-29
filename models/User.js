const { Schema, model } = require('mongoose');
const { ROLES } = require('./constants');
const { toJSONPlugin } = require('./plugins');

const SENSITIVE_FIELDS = [
    'password',
    'activationTokenHash',
    'activationTokenExpiresAt',
    'resetPasswordTokenHash',
    'resetPasswordTokenExpiresAt'
];

function requiredForPeople() {
    return this.role !== ROLES.COMMERCE;
}

const userSchema = new Schema({
    firstName: {
        type: String,
        trim: true,
        maxlength: 80,
        required: requiredForPeople
    },
    lastName: {
        type: String,
        trim: true,
        maxlength: 80,
        required: requiredForPeople
    },
    userName: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 50
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 254
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    nationalId: {
        type: String,
        trim: true
    },
    profileImage: {
        type: String
    },
    role: {
        type: String,
        enum: Object.values(ROLES),
        required: true
    },
    isActive: {
        type: Boolean,
        default: false
    },
    isDefault: {
        type: Boolean,
        default: false
    },
    isAvailable: {
        type: Boolean,
        default: function () {
            return this.role === ROLES.DELIVERY ? true : undefined;
        }
    },
    activationTokenHash: {
        type: String,
        select: false
    },
    activationTokenExpiresAt: {
        type: Date,
        select: false
    },
    resetPasswordTokenHash: {
        type: String,
        select: false
    },
    resetPasswordTokenExpiresAt: {
        type: Date,
        select: false
    }
}, {
    timestamps: true
});

userSchema.index(
    { userName: 1 },
    { unique: true, collation: { locale: 'en', strength: 2 } }
);
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1, isActive: 1, isAvailable: 1 });
userSchema.index({ activationTokenHash: 1 }, { sparse: true });
userSchema.index({ resetPasswordTokenHash: 1 }, { sparse: true });

toJSONPlugin(userSchema, SENSITIVE_FIELDS);

module.exports = model('User', userSchema);
