const router = require('express').Router();
const { listQuery, idParam } = require('../middleware/query');
const { maintenanceFields, string } = require('../middleware/fields');
const { body } = require('express-validator');
const controller = require('../controllers/maintenanceController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', listQuery, controller.list);
router.post(
  '/',
  authorize('administrator'),
  body('title').isString().bail().trim().isLength({ min: 1, max: 150 }),
  body('relatedAsset').isMongoId(),
  body('maintenanceType').isIn([
    'Preventive',
    'Corrective',
    'Routine',
    'Emergency',
  ]),
  body('scheduledDate').isISO8601({ strict: true }),
  ...maintenanceFields,
  validate,
  controller.create,
);
router.get('/:id', idParam, controller.getById);
router.patch(
  '/:id',
  idParam,
  authorize('administrator'),
  body('title')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 150 }),
  body('relatedAsset').optional().isMongoId(),
  body('maintenanceType')
    .optional()
    .isIn(['Preventive', 'Corrective', 'Routine', 'Emergency']),
  body('scheduledDate').optional().isISO8601({ strict: true }),
  ...maintenanceFields,
  validate,
  controller.update,
);
router.patch(
  '/:id/status',
  idParam,
  body('status').isIn(['Scheduled', 'In Progress', 'Completed', 'Cancelled']),
  string('completionNotes'),
  validate,
  controller.updateStatus,
);

module.exports = router;
