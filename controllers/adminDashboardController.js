const adminDashboardService = require(
    '../services/adminDashboardService'
);

async function getDashboard(req, res, next) {
    try {
        const metrics = await adminDashboardService.getDashboard();

        return res.render('admin/dashboard', {
            title: 'Dashboard de administracion',
            metrics
        });

    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getDashboard
};