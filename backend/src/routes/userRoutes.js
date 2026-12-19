const router = require('express').Router();
const { listQuery, idParam } = require('../middleware/query');
const { body } = require('express-validator');
const controller = require('../controllers/userController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('administrator'));
router.get('/', listQuery, controller.list);
router.get('/:id', idParam, controller.getById);
router.patch(
  '/:id/status',
  idParam,
  body('isActive').custom((value) => typeof value === 'boolean'),
  validate,
  controller.updateStatus,
);

router.patch(
  '/:id/role',
  idParam,
  body('role').isIn(['employee', 'technician']),
  validate,
  controller.updateRole,
);

module.exports = router;
