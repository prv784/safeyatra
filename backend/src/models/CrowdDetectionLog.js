const mongoose = require('mongoose');

const crowdLogSchema = new mongoose.Schema(
  {
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    videoName: { type: String, required: true, maxlength: 200 },
    videoFile: { type: String, required: true }, // file name inside uploads/videos
    snapshotFile: { type: String }, // annotated peak frame inside uploads/snapshots
    engine: { type: String },
    threshold: { type: Number, required: true, min: 1 },
    peakCount: { type: Number, required: true },
    peakAtSec: { type: Number },
    averageCount: { type: Number },
    currentCount: { type: Number }, // count in the last analysed frame
    framesAnalyzed: { type: Number },
    sampleIntervalSec: { type: Number },
    durationSec: { type: Number },
    timeline: [{ _id: false, t: Number, count: Number }],
    status: { type: String, enum: ['Normal', 'Overcrowded'], required: true },
    // AI output is only a potential alert, so an admin verifies it.
    reviewStatus: { type: String, enum: ['pending', 'confirmed', 'false_alarm'], default: 'pending' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('CrowdDetectionLog', crowdLogSchema);
