const { literalSearch } = require('../middleware/query');
const User = require('../models/User');
const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const Maintenance = require('../models/Maintenance');
const { logActivity } = require('../services/activityService');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginated } = require('../utils/api');

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const query = { role: { $in: ['employee', 'technician'] } };
  if (['employee', 'technician'].includes(req.query.role))
    query.role = req.query.role;
  if (req.query.search) {
    query.$or = [
      { name: { $regex: literalSearch(req.query.search), $options: 'i' } },
      { email: { $regex: literalSearch(req.query.search), $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    User.find(query)
      .select('-password')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(query),
  ]);
  paginated(res, 'Employees retrieved', items, {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  });
});

exports.getById = asyncHandler(async (req, res) => {
  const employee = await User.findOne({
    _id: req.params.id,
    role: { $in: ['employee', 'technician'] },
  }).select('-password');
  if (!employee)
    return res
      .status(404)
      .json({ success: false, message: 'Employee not found', errors: [] });
  const [assets, incidents] = await Promise.all([
    Asset.find({ assignedEmployee: employee._id }),
    Incident.find({
      $or: [{ reportedBy: employee._id }, { assignedTo: employee._id }],
    }),
  ]);
  success(res, 'Employee retrieved', { employee, assets, incidents });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const employee = await User.findOne({
    _id: req.params.id,
    role: { $in: ['employee', 'technician'] },
  });
  if (!employee)
    return res
      .status(404)
      .json({ success: false, message: 'Employee not found', errors: [] });
  employee.isActive = req.body.isActive;
  await employee.save();
  await logActivity({
    user: req.user,
    action: 'USER_STATUS_CHANGED',
    entityType: 'User',
    entity: employee._id,
    description: `Updated account status: ${employee.name}`,
  });
  success(res, 'Employee status updated', {
    employee: {
      id: employee._id,
      name: employee.name,
      isActive: employee.isActive,
    },
  });
});

exports.updateRole = asyncHandler(async (req, res) => {
  const employee = await User.findOne({
    _id: req.params.id,
    role: { $in: ['employee', 'technician'] },
  });
  if (!employee)
    return res
      .status(404)
      .json({ success: false, message: 'User not found', errors: [] });
  if (employee.role !== req.body.role) {
    const dependencies = await Promise.all([
      Asset.exists({ assignedEmployee: employee._id }),
      Incident.exists({
        assignedTo: employee._id,
        status: { $in: ['Open', 'In Progress'] },
      }),
      Maintenance.exists({
        assignedEmployee: employee._id,
        status: { $in: ['Scheduled', 'In Progress'] },
      }),
    ]);
    if (dependencies.some(Boolean))
      return res
        .status(409)
        .json({
          success: false,
          message: 'Reassign assets and active work before changing role',
          errors: [],
        });
    employee.role = req.body.role;
    await employee.save();
    await logActivity({
      user: req.user,
      action: 'USER_ROLE_CHANGED',
      entityType: 'User',
      entity: employee._id,
      description: `${employee.name}: ${employee.role}`,
    });
  }
  success(res, 'User role updated', {
    user: { id: employee._id, role: employee.role },
  });
});
