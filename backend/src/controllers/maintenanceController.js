const Maintenance = require('../models/Maintenance');
const Asset = require('../models/Asset');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginated } = require('../utils/api');
const { logActivity } = require('../services/activityService');

const { maintenanceScope: scope } = require('../utils/scope');

function maintenanceFields(body) {
  const allowed = [
    'relatedAsset',
    'title',
    'description',
    'maintenanceType',
    'scheduledDate',
    'assignedEmployee',
    'estimatedCost',
    'actualCost',
    'completionNotes',
  ];
  const fields = Object.fromEntries(
    allowed
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]),
  );
  if (fields.assignedEmployee === '') fields.assignedEmployee = null;
  for (const key of ['estimatedCost', 'actualCost'])
    if (fields[key] === '') fields[key] = 0;
  return fields;
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const query = scope(req.user);
  if (req.query.status) query.status = req.query.status;
  const [items, total] = await Promise.all([
    Maintenance.find(query)
      .populate('relatedAsset', 'name assetTag')
      .populate('assignedEmployee', 'name email')
      .sort({ scheduledDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Maintenance.countDocuments(query),
  ]);
  paginated(res, 'Maintenance retrieved', items, {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  });
});

exports.create = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.body.relatedAsset);
  if (!asset || asset.status === 'Retired')
    return res
      .status(400)
      .json({ success: false, message: 'Related asset not found', errors: [] });
  if (req.body.assignedEmployee) {
    const employee = await User.findOne({
      _id: req.body.assignedEmployee,
      role: 'technician',
      isActive: true,
    });
    if (!employee)
      return res
        .status(400)
        .json({ success: false, message: 'Invalid assignee', errors: [] });
  }
  const maintenance = await Maintenance.create(maintenanceFields(req.body));
  await logActivity({
    user: req.user,
    action: 'MAINTENANCE_SCHEDULED',
    entityType: 'Maintenance',
    entity: maintenance._id,
    description: `Scheduled ${maintenance.title}`,
  });
  success(res, 'Maintenance scheduled', { maintenance }, 201);
});

exports.getById = asyncHandler(async (req, res) => {
  const maintenance = await Maintenance.findOne({
    _id: req.params.id,
    ...scope(req.user),
  })
    .populate('relatedAsset', 'name assetTag status')
    .populate('assignedEmployee', 'name email');
  if (!maintenance)
    return res
      .status(404)
      .json({ success: false, message: 'Maintenance not found', errors: [] });
  success(res, 'Maintenance retrieved', { maintenance });
});

exports.update = asyncHandler(async (req, res) => {
  const maintenance = await Maintenance.findById(req.params.id);
  if (!maintenance)
    return res
      .status(404)
      .json({ success: false, message: 'Maintenance not found', errors: [] });
  if (maintenance.status !== 'Scheduled')
    return res
      .status(409)
      .json({
        success: false,
        message: 'Only scheduled maintenance can be edited',
        errors: [],
      });
  const fields = maintenanceFields(req.body);
  if (fields.relatedAsset) {
    const asset = await Asset.findById(fields.relatedAsset);
    if (!asset || asset.status === 'Retired')
      return res
        .status(400)
        .json({ success: false, message: 'Invalid related asset', errors: [] });
  }
  if (
    fields.assignedEmployee &&
    !(await User.exists({
      _id: fields.assignedEmployee,
      role: 'technician',
      isActive: true,
    }))
  ) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignee', errors: [] });
  }
  Object.assign(maintenance, fields);
  await maintenance.save();
  success(res, 'Maintenance updated', { maintenance });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const maintenance = await Maintenance.findById(req.params.id);
  if (!maintenance)
    return res
      .status(404)
      .json({ success: false, message: 'Maintenance not found', errors: [] });
  const isAssigned =
    req.user.role === 'technician' &&
    maintenance.assignedEmployee?.toString() === req.user._id.toString();
  if (req.user.role !== 'administrator' && !isAssigned) {
    return res
      .status(403)
      .json({ success: false, message: 'Forbidden', errors: [] });
  }
  const allowed = {
    Scheduled: ['In Progress', 'Cancelled'],
    'In Progress': ['Completed', 'Cancelled'],
    Completed: [],
    Cancelled: [],
  };
  if (!allowed[maintenance.status].includes(req.body.status)) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Invalid maintenance status transition',
        errors: [],
      });
  }
  const asset = await Asset.findById(maintenance.relatedAsset);
  if (!asset)
    return res
      .status(409)
      .json({
        success: false,
        message: 'Related asset is missing',
        errors: [],
      });
  if (req.body.status === 'In Progress') {
    if (asset.status === 'Retired')
      return res
        .status(409)
        .json({
          success: false,
          message: 'Retired asset cannot enter maintenance',
          errors: [],
        });
    const overlapping = await Maintenance.exists({
      relatedAsset: maintenance.relatedAsset,
      status: 'In Progress',
      _id: { $ne: maintenance._id },
    });
    if (overlapping)
      return res
        .status(409)
        .json({
          success: false,
          message: 'This asset already has active maintenance',
          errors: [],
        });
    maintenance.previousAssetStatus = asset.status;
    asset.status = 'Under Maintenance';
  }
  if (
    ['Completed', 'Cancelled'].includes(req.body.status) &&
    maintenance.status === 'In Progress'
  ) {
    const overlapping = await Maintenance.exists({
      relatedAsset: maintenance.relatedAsset,
      status: 'In Progress',
      _id: { $ne: maintenance._id },
    });
    asset.status = overlapping
      ? 'Under Maintenance'
      : asset.assignedEmployee
        ? 'Assigned'
        : 'Available';
    if (req.body.status === 'Completed') maintenance.completedAt = new Date();
  }
  maintenance.status = req.body.status;
  if (req.body.completionNotes)
    maintenance.completionNotes = req.body.completionNotes;
  await maintenance.save();
  if (asset.isModified('status')) await asset.save();
  {
    await logActivity({
      user: req.user,
      action: 'MAINTENANCE_STATUS_CHANGED',
      entityType: 'Maintenance',
      entity: maintenance._id,
      description: `${maintenance.title}: ${maintenance.status}`,
    });
  }
  success(res, 'Maintenance status updated', { maintenance, asset });
});
