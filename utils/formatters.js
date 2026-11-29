const ORDER_STATUS_DISPLAY = {
    Pending: { label: 'Pendiente', badge: 'text-bg-warning' },
    InProgress: { label: 'En proceso', badge: 'text-bg-primary' },
    Completed: { label: 'Completado', badge: 'text-bg-success' }
};

function formatMoney(value) {
    return `RD$ ${Number(value || 0).toLocaleString('es-DO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatDateTime(value) {
    return new Date(value).toLocaleString('es-DO', {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

function orderStatusDisplay(status) {
    return ORDER_STATUS_DISPLAY[status] || {
        label: status,
        badge: 'text-bg-secondary'
    };
}

module.exports = {
    formatMoney,
    formatDateTime,
    orderStatusDisplay
};
