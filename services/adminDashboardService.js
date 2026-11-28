const apiService = require('./apiService');

async function getDashboard(token) {
    return apiService.request('/api/admin/dashboard', {
        token
    });
}

module.exports = {
    getDashboard
};