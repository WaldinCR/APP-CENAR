const adminDashboardService = require(
    '../services/adminDashboardService'
);

async function getDashboard(req, res, next) {
    try {
        const metrics = await adminDashboardService.getDashboard(
            req.session.token
        );

        return res.render('admin/dashboard', {
            title: 'Dashboard de administracion',
            metrics
        });

    } catch (error) {
        if (error.status === 401) {
            return req.session.destroy(sessionError => {
                if (sessionError) {
                    return next(sessionError);
                }

                res.clearCookie('appcenar.sid', {
                    path: '/'
                });

                return res.redirect('/auth/login');
            });
        }

        if (error.status === 503 || error.status === 404) {
            return res.status(503).render('admin/dashboard', {
                title: 'Dashboard de administracion',
                error: 'Los indicadores no estan disponibles actualmente.'
            });
        }

        return next(error);
    }
}

module.exports = {
    getDashboard
};