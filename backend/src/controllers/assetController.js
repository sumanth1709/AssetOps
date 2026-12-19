const { literalSearch } = require('../middleware/query');
const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const Maintenance = require('../models/Maintenance');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginated } = require('../utils/api');
const { logActivity } = require('../services/activityService');

const {
  assetScope,
  incidentScope,
  maintenanceScope,
} = require('../utils/scope');

function normalizeFields(fields, current) {
  if (fields.assignedEmployee === '') fields.assignedEmployee = null;
  if (fields.purchaseDate === '') fields.purchaseDate = null;
  if (fields.purchaseCost === '') fields.purchaseCost = 0;
  const assigned =
    fields.assignedEmployee !== undefined
      ? fields.assignedEmployee
      : current?.assignedEmployee;
  const status = fields.status || current?.status || 'Available';
  if (status === 'Retired') {
    fields.assignedEmployee = null;
    fields.status = 'Retired';
  } else if (status === 'Under Maintenance') {
    fields.status = status;
  } else {
    fields.status = assigned ? 'Assigned' : 'Available';
  }
  return fields;
}

function assetFields(body) {
  const allowed = [
    'name',
    'assetTag',
    'category',
    'manufacturer',
    'model',
    'serialNumber',
    'purchaseDate',
    'purchaseCost',
    'location',
    'assignedEmployee',
    'status',
    'description',
  ];
  return Object.fromEntries(
    allowed
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]),
  );
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const query = await assetScope(req.user);
  if (req.query.search)
    query.$or = [
      { name: { $regex: literalSearch(req.query.search), $options: 'i' } },
      { assetTag: { $regex: literalSearch(req.query.search), $options: 'i' } },
      {
        serialNumber: {
          $regex: literalSearch(req.query.search),
          $options: 'i',
        },
      },
    ];
  if (req.query.category) query.category = req.query.category;
  if (req.query.status) query.status = req.query.status;
  const sort = req.query.sort === 'name' ? { name: 1 } : { createdAt: -1 };
  const [items, total] = await Promise.all([
    Asset.find(query)
      .populate('assignedEmployee', 'name email department')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Asset.countDocuments(query),
  ]);
  paginated(res, 'Assets retrieved', items, {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  });
});

exports.create = asyncHandler(async (req, res) => {
  if (req.body.assignedEmployee) {
    const employee = await User.findOne({
      _id: req.body.assignedEmployee,
      role: 'employee',
      isActive: true,
    });
    if (!employee)
      return res
        .status(400)
        .json({
          success: false,
          message: 'Invalid asset assignment',
          errors: [],
        });
  }
  const fields = normalizeFields(assetFields(req.body));
  if (fields.status === 'Under Maintenance')
    return res
      .status(400)
      .json({
        success: false,
        message: 'Start a maintenance record to set this status',
        errors: [],
      });
  const asset = await Asset.create(fields);
  await logActivity({
    user: req.user,
    action: 'ASSET_CREATED',
    entityType: 'Asset',
    entity: asset._id,
    description: `Created asset ${asset.assetTag}`,
  });
  success(res, 'Asset created successfully', { asset }, 201);
});

exports.getById = asyncHandler(async (req, res) => {
  const asset = await Asset.findOne({
    $and: [{ _id: req.params.id }, await assetScope(req.user)],
  }).populate('assignedEmployee', 'name email department');
  if (!asset)
    return res
      .status(404)
      .json({ success: false, message: 'Asset not found', errors: [] });
  const [incidents, maintenance] = await Promise.all([
    Incident.find({ relatedAsset: asset._id, ...incidentScope(req.user) })
      .sort({ createdAt: -1 })
      .limit(20),
    Maintenance.find({ relatedAsset: asset._id, ...maintenanceScope(req.user) })
      .sort({ scheduledDate: -1 })
      .limit(20),
  ]);
  success(res, 'Asset retrieved', { asset, incidents, maintenance });
});

exports.update = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.params.id);
  if (!asset)
    return res
      .status(404)
      .json({ success: false, message: 'Asset not found', errors: [] });
  const fields = normalizeFields(assetFields(req.body), asset);
  if (
    asset.status === 'Retired' &&
    (fields.status !== 'Retired' || req.body.assignedEmployee)
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Retired assets cannot be reassigned or reactivated',
        errors: [],
      });
  }
  if (
    (asset.status === 'Under Maintenance') !==
    (fields.status === 'Under Maintenance')
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Use maintenance workflows to change this status',
        errors: [],
      });
  }
  if (fields.assignedEmployee) {
    const employee = await User.findOne({
      _id: fields.assignedEmployee,
      role: 'employee',
      isActive: true,
    });
    if (!employee)
      return res
        .status(400)
        .json({
          success: false,
          message: 'Invalid asset assignment',
          errors: [],
        });
  }
  Object.assign(asset, fields);
  await asset.save();
  await logActivity({
    user: req.user,
    action: 'ASSET_UPDATED',
    entityType: 'Asset',
    entity: asset._id,
    description: `Updated asset ${asset.assetTag}`,
  });
  success(res, 'Asset updated', { asset });
});

exports.remove = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.params.id);
  if (!asset)
    return res
      .status(404)
      .json({ success: false, message: 'Asset not found', errors: [] });
  const dependent = await Promise.all([
    Incident.exists({ relatedAsset: asset._id }),
    Maintenance.exists({ relatedAsset: asset._id }),
  ]);
  if (asset.status === 'Under Maintenance')
    return res
      .status(409)
      .json({
        success: false,
        message: 'Finish or cancel active maintenance first',
        errors: [],
      });
  if (dependent.some(Boolean)) {
    asset.assignedEmployee = null;
    asset.status = 'Retired';
    await asset.save();
    await logActivity({
      user: req.user,
      action: 'ASSET_RETIRED',
      entityType: 'Asset',
      entity: asset._id,
      description: `Retired asset ${asset.assetTag}`,
    });
    return success(res, 'Asset retired because dependent records exist', {
      asset,
    });
  }
  await asset.deleteOne();
  await logActivity({
    user: req.user,
    action: 'ASSET_DELETED',
    entityType: 'Asset',
    entity: asset._id,
    description: `Deleted asset ${asset.assetTag}`,
  });
  success(res, 'Asset deleted');
});

exports.assign = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.params.id);
  if (!asset)
    return res
      .status(404)
      .json({ success: false, message: 'Asset not found', errors: [] });
  if (['Retired', 'Under Maintenance'].includes(asset.status))
    return res
      .status(409)
      .json({
        success: false,
        message: 'Asset cannot be assigned in its current status',
        errors: [],
      });
  if (req.body.employeeId) {
    const employee = await User.findOne({
      _id: req.body.employeeId,
      role: 'employee',
      isActive: true,
    });
    if (!employee)
      return res
        .status(400)
        .json({ success: false, message: 'Invalid employee', errors: [] });
  }
  asset.assignedEmployee = req.body.employeeId || null;
  asset.status = req.body.employeeId ? 'Assigned' : 'Available';
  await asset.save();
  await logActivity({
    user: req.user,
    action: 'ASSET_ASSIGNED',
    entityType: 'Asset',
    entity: asset._id,
    description: `Changed assignment for ${asset.assetTag}`,
  });
  success(res, 'Asset assignment updated', { asset });
});
