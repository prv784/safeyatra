const mongoose = require('mongoose');
const { CATEGORIES, INCIDENT_STATUSES } = require('../constants');

const incidentSchema = new mongoose.Schema(
  {
    tourist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
      address: { type: String, trim: true, maxlength: 200 },
    },
    image: { type: String }, // file name inside uploads/incidents
    incidentTime: { type: Date, default: Date.now },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'Pending', index: true },
    assignedTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'ResponseTeam' },
    statusHistory: [
      {
        status: { type: String, enum: INCIDENT_STATUSES },
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    // Internal notes: visible to administrators only.
    adminNotes: [
      {
        text: { type: String, trim: true, maxlength: 500 },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);
