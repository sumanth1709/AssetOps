const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const Maintenance = require('../models/Maintenance');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/api');

const {
  incidentScope: scope,
  assetScope,
  maintenanceScope,
} = require('../utils/scope');

exports.stats = asyncHandler(async (req, res) => {
  const assetQuery = await assetScope(req.user);
  const incidentQuery = scope(req.user);
  const [assetCounts, incidentCounts, maintenanceCount, criticalCount] =
    await Promise.all([
      Asset.aggregate([
        { $match: assetQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: incidentQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Maintenance.countDocuments({
        ...maintenanceScope(req.user),
        status: 'Scheduled',
        scheduledDate: { $gte: new Date() },
      }),
      Incident.countDocuments({
        ...incidentQuery,
        priority: 'Critical',
        status: { $in: ['Open', 'In Progress'] },
      }),
    ]);
  const asset = Object.fromEntries(assetCounts.map((x) => [x._id, x.count]));
  const incident = Object.fromEntries(
    incidentCounts.map((x) => [x._id, x.count]),
  );
  success(res, 'Dashboard statistics', {
    totalAssets: Object.values(asset).reduce((a, b) => a + b, 0),
    activeAssets: asset.Assigned || 0,
    maintenanceAssets: asset['Under Maintenance'] || 0,
    retiredAssets: asset.Retired || 0,
    totalIncidents: Object.values(incident).reduce((a, b) => a + b, 0),
    openIncidents: incident.Open || 0,
    inProgressIncidents: incident['In Progress'] || 0,
    resolvedIncidents: incident.Resolved || 0,
    criticalIncidents: criticalCount,
    upcomingMaintenance: maintenanceCount,
  });
});

exports.charts = asyncHandler(async (req, res) => {
  const incidentQuery = scope(req.user);
  const assetQuery = await assetScope(req.user);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const firstDay = new Date(today.getTime() - 6 * 86400000);
  const [
    assetsByStatus,
    incidentsByPriority,
    recentIncidents,
    incidentTrend,
    upcomingMaintenance,
  ] = await Promise.all([
    Asset.aggregate([
      { $match: assetQuery },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: incidentQuery },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Incident.find(incidentQuery)
      .populate('relatedAsset', 'name assetTag')
      .sort({ createdAt: -1 })
      .limit(8),
    Incident.aggregate([
      { $match: { ...incidentQuery, createdAt: { $gte: firstDay } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Maintenance.find({
      ...maintenanceScope(req.user),
      status: 'Scheduled',
      scheduledDate: { $gte: new Date() },
    })
      .populate('relatedAsset', 'name assetTag')
      .sort({ scheduledDate: 1 })
      .limit(5),
  ]);
  const trendCounts = Object.fromEntries(
    incidentTrend.map((x) => [x._id, x.count]),
  );
  const trend = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(firstDay.getTime() + i * 86400000)
      .toISOString()
      .slice(0, 10);
    return { date, count: trendCounts[date] || 0 };
  });
  success(res, 'Dashboard chart data', {
    assetsByStatus: assetsByStatus.map((x) => ({
      name: x._id,
      value: x.count,
    })),
    incidentsByPriority: incidentsByPriority.map((x) => ({
      name: x._id,
      value: x.count,
    })),
    recentIncidents,
    incidentTrend: trend,
    upcomingMaintenance,
  });
});

exports.recentActivity = asyncHandler(async (req, res) => {
  const query = req.user.role === 'administrator' ? {} : { user: req.user._id };
  const items = await ActivityLog.find(query)
    .populate('user', 'name role')
    .sort({ createdAt: -1 })
    .limit(10);
  success(res, 'Recent activity', { items });
});
