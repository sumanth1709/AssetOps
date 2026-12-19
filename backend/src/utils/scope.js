const Incident = require('../models/Incident');
const Maintenance = require('../models/Maintenance');

function incidentScope(user) {
  if (user.role === 'administrator') return {};
  return user.role === 'technician'
    ? { assignedTo: user._id }
    : { reportedBy: user._id };
}
function maintenanceScope(user) {
  if (user.role === 'administrator') return {};
  return user.role === 'technician'
    ? { assignedEmployee: user._id }
    : { _id: null };
}
async function assetScope(user) {
  if (user.role === 'administrator') return {};
  if (user.role === 'technician') {
    const [incidentAssets, maintenanceAssets] = await Promise.all([
      Incident.distinct('relatedAsset', incidentScope(user)),
      Maintenance.distinct('relatedAsset', maintenanceScope(user)),
    ]);
    return { _id: { $in: [...incidentAssets, ...maintenanceAssets] } };
  }
  return { assignedEmployee: user._id };
}
module.exports = { incidentScope, maintenanceScope, assetScope };
