const ROLES = Object.freeze({
    ADMIN: 'Admin',
    CLIENT: 'Client',
    DELIVERY: 'Delivery',
    COMMERCE: 'Commerce'
});

const ORDER_STATUS = Object.freeze({
    PENDING: 'Pending',
    IN_PROGRESS: 'InProgress',
    COMPLETED: 'Completed'
});

const CONFIGURATION_TYPES = Object.freeze(['number', 'string', 'boolean']);

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

module.exports = {
    ROLES,
    ORDER_STATUS,
    CONFIGURATION_TYPES,
    TIME_PATTERN
};
