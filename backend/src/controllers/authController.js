const User = require('../models/User');
const { signToken, setAuthCookie, cookieOptions } = require('../utils/tokens');
const { success } = require('../utils/api');
const asyncHandler = require('../utils/asyncHandler');

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  phone: user.phone,
  isActive: user.isActive,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, department = '', phone = '' } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res
      .status(409)
      .json({
        success: false,
        message: 'Email already registered',
        errors: [],
      });
  }
  const user = await User.create({
    name,
    email,
    password,
    department,
    phone,
    role: 'employee',
  });
  const token = signToken(user);
  setAuthCookie(res, token);
  success(res, 'Registration successful', { user: publicUser(user) }, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    email: req.body.email.toLowerCase(),
  }).select('+password');
  if (
    !user ||
    !user.isActive ||
    !(await user.comparePassword(req.body.password))
  ) {
    return res
      .status(401)
      .json({
        success: false,
        message: 'Invalid email or password',
        errors: [],
      });
  }
  const token = signToken(user);
  setAuthCookie(res, token);
  success(res, 'Login successful', { user: publicUser(user) });
});

exports.logout = (req, res) => {
  res.clearCookie('assetops_token', cookieOptions());
  success(res, 'Logout successful');
};

exports.me = asyncHandler(async (req, res) =>
  success(res, 'Current user', { user: publicUser(req.user) }),
);

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'department', 'phone'];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  });
  await req.user.save();
  success(res, 'Profile updated', { user: publicUser(req.user) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Current password is incorrect',
        errors: [],
      });
  }
  user.password = req.body.newPassword;
  await user.save();
  success(res, 'Password changed');
});
