const router = require('express').Router();
const { listQuery, idParam } = require('../middleware/query');
const { assetFields } = require('../middleware/fields');
const { body } = require('express-validator');
const controller = require('../controllers/assetController');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', listQuery, controller.list);
router.post(
  '/',
  authorize('administrator'),
  body('name').isString().bail().trim().isLength({ min: 1, max: 100 }),
  body('assetTag').isString().bail().trim().isLength({ min: 1, max: 50 }),
  body('category').isIn([
    'Laptop',
    'Desktop',
    'Server',
    'Network Equipment',
    'Printer',
    'Monitor',
    'Storage Device',
    'Other',
  ]),
  body('status')
    .optional()
    .isIn(['Available', 'Assigned', 'Under Maintenance', 'Retired']),
  ...assetFields,
  validate,
  controller.create,
);
router.get('/:id', idParam, controller.getById);
router.patch(
  '/:id',
  idParam,
  authorize('administrator'),
  body('name')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 }),
  body('assetTag')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 }),
  body('category')
    .optional()
    .isIn([
      'Laptop',
      'Desktop',
      'Server',
      'Network Equipment',
      'Printer',
      'Monitor',
      'Storage Device',
      'Other',
    ]),
  body('status')
    .optional()
    .isIn(['Available', 'Assigned', 'Under Maintenance', 'Retired']),
  ...assetFields,
  validate,
  controller.update,
);
router.delete('/:id', idParam, authorize('administrator'), controller.remove);
router.patch(
  '/:id/assign',
  idParam,
  authorize('administrator'),
  body('employeeId').optional({ values: 'null' }).isMongoId(),
  validate,
  controller.assign,
);

module.exports = router;
