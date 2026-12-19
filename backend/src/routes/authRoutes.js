const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('../controllers/authController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { rateLimit } = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  message: {
    success: false,
    message: 'Too many authentication attempts',
    errors: [],
  },
  standardHeaders: true,
  legacyHeaders: false,
});
const password = body('password')
  .isString()
  .bail()
  .isLength({ min: 8, max: 72 })
  .custom((v) => Buffer.byteLength(v) <= 72)
  .matches(/[A-Za-z]/)
  .matches(/\d/);

router.post(
  '/register',
  authLimiter,
  body('name').isString().bail().trim().isLength({ min: 1, max: 80 }),
  body('email').isString().bail().isEmail().trim().toLowerCase(),
  password,
  body('department').optional().isString().isLength({ max: 100 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  validate,
  controller.register,
);
router.post(
  '/login',
  authLimiter,
  body('email').isString().bail().isEmail().trim().toLowerCase(),
  body('password')
    .isString()
    .notEmpty()
    .custom((v) => Buffer.byteLength(v) <= 72),
  validate,
  controller.login,
);
router.post('/logout', controller.logout);
router.get('/me', authenticate, controller.me);
router.patch(
  '/profile',
  authenticate,
  body('name')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 80 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('department').optional().isString().isLength({ max: 100 }),
  validate,
  controller.updateProfile,
);
router.patch(
  '/change-password',
  authenticate,
  body('currentPassword').isString().notEmpty(),
  body('newPassword')
    .isString()
    .bail()
    .isLength({ min: 8, max: 72 })
    .custom((v) => Buffer.byteLength(v) <= 72)
    .matches(/[A-Za-z]/)
    .matches(/\d/),
  validate,
  controller.changePassword,
);

module.exports = router;
