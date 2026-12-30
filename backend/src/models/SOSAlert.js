const mongoose = require('mongoose');
const { SOS_STATUSES } = require('../constants');

const sosAlertSchema = new mongoose.Schema(
  {
    tourist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Location is optional: a tourist can still send an SOS if GPS permission is refused.
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
      accuracy: { type: Number, min: 0 },
    },
    message: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: SOS_STATUSES, default: 'Active', index: true },
    assignedTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'ResponseTeam' },
    adminNote: { type: String, trim: true, maxlength: 500 },
    acknowledgedAt: Date,
    resolvedAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('SOSAlert', sosAlertSchema);
