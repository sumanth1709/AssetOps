const router = require('express').Router();
const controller = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/stats', controller.stats);
router.get('/charts', controller.charts);
router.get('/recent-activity', controller.recentActivity);

module.exports = router;
