const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authenticate(req, res, next) {
  let payload;
  try {
    const token =
      req.cookies?.assetops_token ||
      req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token)
      return res
        .status(401)
        .json({
          success: false,
          message: 'Authentication required',
          errors: [],
        });
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return res
      .status(401)
      .json({
        success: false,
        message: 'Invalid or expired token',
        errors: [],
      });
  }
  try {
    const user = await User.findById(payload.sub).select('-password');
    if (!user || !user.isActive) {
      return res
        .status(401)
        .json({
          success: false,
          message: 'Account is unavailable',
          errors: [],
        });
    }
    req.user = user;
    next();
  } catch (error) {
    return next(error);
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'Forbidden', errors: [] });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
