const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entity: { type: mongoose.Schema.Types.ObjectId, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true },
);

activitySchema.index({ createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activitySchema);
