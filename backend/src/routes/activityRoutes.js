const router = require('express').Router();
const { listQuery } = require('../middleware/query');
const controller = require('../controllers/activityController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('administrator'));
router.get('/', listQuery, controller.list);

module.exports = router;
