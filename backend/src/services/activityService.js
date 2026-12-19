const ActivityLog = require('../models/ActivityLog');

async function logActivity({ user, action, entityType, entity, description }) {
  await ActivityLog.create({
    user: user._id || user,
    action,
    entityType,
    entity,
    description,
  });
}

module.exports = { logActivity };
