const { literalSearch } = require('../middleware/query');
const Incident = require('../models/Incident');
const Asset = require('../models/Asset');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginated } = require('../utils/api');
const { logActivity } = require('../services/activityService');

const { incidentScope: scope } = require('../utils/scope');
const { randomUUID } = require('node:crypto');

function referenceNumber() {
  return `INC-${randomUUID()}`;
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const query = scope(req.user);
  if (req.query.search)
    query.$or = ['title', 'referenceNumber'].map((field) => ({
      [field]: { $regex: literalSearch(req.query.search), $options: 'i' },
    }));
  if (req.query.priority) query.priority = req.query.priority;
  if (req.query.category) query.category = req.query.category;
  if (req.query.status) query.status = req.query.status;
  const [items, total] = await Promise.all([
    Incident.find(query)
      .populate('relatedAsset', 'name assetTag')
      .populate('reportedBy assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(query),
  ]);
  paginated(res, 'Incidents retrieved', items, {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  });
});

exports.create = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.body.relatedAsset);
  if (!asset)
    return res
      .status(400)
      .json({ success: false, message: 'Related asset not found', errors: [] });
  if (asset.status === 'Retired')
    return res
      .status(400)
      .json({ success: false, message: 'Asset is retired', errors: [] });
  if (
    req.user.role === 'employee' &&
    asset.assignedEmployee?.toString() !== req.user._id.toString()
  ) {
    return res
      .status(403)
      .json({
        success: false,
        message: 'You can only report incidents for assigned assets',
        errors: [],
      });
  }
  const incident = await Incident.create({
    title: req.body.title,
    description: req.body.description,
    relatedAsset: req.body.relatedAsset,
    category: req.body.category,
    priority: req.body.priority,
    referenceNumber: referenceNumber(),
    reportedBy: req.user._id,
    status: 'Open',
  });
  await logActivity({
    user: req.user,
    action: 'INCIDENT_CREATED',
    entityType: 'Incident',
    entity: incident._id,
    description: `Reported incident ${incident.referenceNumber}`,
  });
  success(res, 'Incident reported', { incident }, 201);
});

exports.getById = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    _id: req.params.id,
    ...scope(req.user),
  })
    .populate('relatedAsset', 'name assetTag')
    .populate('reportedBy assignedTo', 'name email department')
    .populate('comments.user', 'name');
  if (!incident)
    return res
      .status(404)
      .json({ success: false, message: 'Incident not found', errors: [] });
  success(res, 'Incident retrieved', { incident });
});

exports.update = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident)
    return res
      .status(404)
      .json({ success: false, message: 'Incident not found', errors: [] });
  const allowed =
    req.user.role === 'administrator'
      ? ['title', 'description', 'category', 'priority', 'resolutionNotes']
      : [];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) incident[key] = req.body[key];
  });
  await incident.save();
  await logActivity({
    user: req.user,
    action: 'INCIDENT_UPDATED',
    entityType: 'Incident',
    entity: incident._id,
    description: `Updated ${incident.referenceNumber}`,
  });
  success(res, 'Incident updated', { incident });
});

exports.assign = asyncHandler(async (req, res) => {
  const employee = req.body.assignedTo
    ? await User.findOne({
        _id: req.body.assignedTo,
        role: 'technician',
        isActive: true,
      })
    : null;
  if (req.body.assignedTo && !employee)
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignee', errors: [] });
  const incident = await Incident.findByIdAndUpdate(
    req.params.id,
    { assignedTo: employee?._id || null },
    { new: true, runValidators: true },
  );
  if (!incident)
    return res
      .status(404)
      .json({ success: false, message: 'Incident not found', errors: [] });
  await logActivity({
    user: req.user,
    action: 'INCIDENT_ASSIGNED',
    entityType: 'Incident',
    entity: incident._id,
    description: `Assigned incident ${incident.referenceNumber}`,
  });
  success(res, 'Incident assigned', { incident });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident)
    return res
      .status(404)
      .json({ success: false, message: 'Incident not found', errors: [] });
  const isAdmin = req.user.role === 'administrator';
  const isAssignee =
    req.user.role === 'technician' &&
    incident.assignedTo?.toString() === req.user._id.toString();
  if (!isAdmin && !isAssignee)
    return res
      .status(403)
      .json({ success: false, message: 'Forbidden', errors: [] });
  const transitions = {
    Open: ['In Progress', 'Closed'],
    'In Progress': ['Resolved', 'Closed'],
    Resolved: ['Closed'],
    Closed: [],
  };
  if (!transitions[incident.status].includes(req.body.status)) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Invalid status transition',
        errors: [],
      });
  }
  if (req.body.status === 'Resolved' && !req.body.resolutionNotes?.trim()) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Resolution notes are required',
        errors: [],
      });
  }
  incident.status = req.body.status;
  if (req.body.resolutionNotes)
    incident.resolutionNotes = req.body.resolutionNotes;
  if (req.body.status === 'Resolved') incident.resolvedAt = new Date();
  await incident.save();
  await logActivity({
    user: req.user,
    action: 'INCIDENT_STATUS_CHANGED',
    entityType: 'Incident',
    entity: incident._id,
    description: `Changed ${incident.referenceNumber} to ${req.body.status}`,
  });
  success(res, 'Incident status updated', { incident });
});

exports.addComment = asyncHandler(async (req, res) => {
  const incident = await Incident.findOneAndUpdate(
    { _id: req.params.id, ...scope(req.user) },
    { $push: { comments: { user: req.user._id, message: req.body.message } } },
    { new: true, runValidators: true },
  );
  if (!incident)
    return res
      .status(404)
      .json({ success: false, message: 'Incident not found', errors: [] });
  success(res, 'Comment added', { incident }, 201);
});
