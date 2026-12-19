const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    assetTag: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Laptop',
        'Desktop',
        'Server',
        'Network Equipment',
        'Printer',
        'Monitor',
        'Storage Device',
        'Other',
      ],
    },
    manufacturer: { type: String, trim: true, default: '' },
    model: { type: String, trim: true, default: '' },
    serialNumber: { type: String, trim: true, default: '' },
    purchaseDate: { type: Date },
    purchaseCost: { type: Number, min: 0, default: 0 },
    location: { type: String, trim: true, default: '' },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: ['Available', 'Assigned', 'Under Maintenance', 'Retired'],
      default: 'Available',
    },
    description: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

assetSchema.index({ name: 'text', assetTag: 'text', serialNumber: 'text' });
assetSchema.index({ category: 1, status: 1 });
assetSchema.index({ assignedEmployee: 1 });

module.exports = mongoose.model('Asset', assetSchema);
