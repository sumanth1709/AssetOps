const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema(
  {
    relatedAsset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    maintenanceType: {
      type: String,
      required: true,
      enum: ['Preventive', 'Corrective', 'Routine', 'Emergency'],
    },
    scheduledDate: { type: Date, required: true },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    estimatedCost: { type: Number, min: 0, default: 0 },
    actualCost: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['Scheduled', 'In Progress', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
    completionNotes: { type: String, default: '' },
    completedAt: { type: Date, default: null },
    previousAssetStatus: {
      type: String,
      enum: ['Available', 'Assigned', 'Under Maintenance', 'Retired'],
      default: null,
    },
  },
  { timestamps: true },
);

maintenanceSchema.index({ status: 1, scheduledDate: 1 });
maintenanceSchema.index({ relatedAsset: 1 });
maintenanceSchema.index({ assignedEmployee: 1 });
maintenanceSchema.index(
  { relatedAsset: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'In Progress' },
    name: 'one_active_maintenance_per_asset',
  },
);

module.exports = mongoose.model('Maintenance', maintenanceSchema);
