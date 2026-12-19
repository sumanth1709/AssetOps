const router = require('express').Router();
const { listQuery, idParam } = require('../middleware/query');
const { string } = require('../middleware/fields');
const { body } = require('express-validator');
const controller = require('../controllers/incidentController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', listQuery, controller.list);
router.post(
  '/',
  authorize('administrator', 'employee'),
  body('title').isString().bail().trim().isLength({ min: 1, max: 150 }),
  body('description').isString().bail().trim().isLength({ min: 1, max: 4000 }),
  body('relatedAsset').isMongoId(),
  body('category').isIn([
    'Hardware',
    'Software',
    'Network',
    'Security',
    'Performance',
    'Other',
  ]),
  body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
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
  body('description')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 4000 }),
  body('category')
    .optional()
    .isIn([
      'Hardware',
      'Software',
      'Network',
      'Security',
      'Performance',
      'Other',
    ]),
  body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
  string('resolutionNotes'),
  validate,
  controller.update,
);
router.patch(
  '/:id/assign',
  idParam,
  authorize('administrator'),
  body('assignedTo').custom(
    (value) =>
      value === null || require('mongoose').isObjectIdOrHexString(value),
  ),
  validate,
  controller.assign,
);
router.patch(
  '/:id/status',
  idParam,
  body('status').isIn(['Open', 'In Progress', 'Resolved', 'Closed']),
  string('resolutionNotes'),
  validate,
  controller.updateStatus,
);

router.post(
  '/:id/comments',
  idParam,
  body('message').isString().bail().trim().isLength({ min: 1, max: 2000 }),
  validate,
  controller.addComment,
);

module.exports = router;
