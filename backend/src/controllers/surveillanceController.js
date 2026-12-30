const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const CrowdDetectionLog = require('../models/CrowdDetectionLog');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { buildPagination } = require('../utils/helpers');
const { analyzeVideo } = require('../services/aiService');
const notifier = require('../services/notificationService');
const { dirs } = require('../middleware/upload');

const removeFile = (file) => file && fs.unlink(file, () => {});

exports.analyze = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a video file to analyse.');
  const threshold = parseInt(req.body.threshold, 10);

  let result;
  try {
    result = await analyzeVideo(req.file.path, req.file.originalname, threshold);
  } catch (err) {
    removeFile(req.file.path);
    throw err;
  }

  let snapshotFile;
  if (result.snapshot) {
    snapshotFile = `${crypto.randomBytes(16).toString('hex')}.jpg`;
    fs.writeFileSync(path.join(dirs.snapshots, snapshotFile), Buffer.from(result.snapshot, 'base64'));
  }

  const status = result.peakCount > threshold ? 'Overcrowded' : 'Normal';
  const log = await CrowdDetectionLog.create({
    uploadedBy: req.user._id,
    videoName: req.file.originalname.slice(0, 200),
    videoFile: req.file.filename,
    snapshotFile,
    engine: result.engine,
    threshold,
    peakCount: result.peakCount,
    peakAtSec: result.peakAtSec,
    averageCount: result.averageCount,
    currentCount: result.currentCount,
    framesAnalyzed: result.framesAnalyzed,
    sampleIntervalSec: result.sampleIntervalSec,
    durationSec: result.durationSec,
    timeline: (result.timeline || []).slice(0, 600),
    status,
  });

  if (status === 'Overcrowded') {
    await notifier.notifyAdmins(
      {
        type: 'crowd_alert',
        title: 'Possible overcrowding detected',
        message: `"${log.videoName}" shows up to ${log.peakCount} people (limit ${threshold}). This is an automated estimate. Please verify before acting.`,
        link: '/admin/surveillance',
        dedupeKey: `crowd:${log._id}`,
      },
      { email: true }
    );
    notifier.emitToAdmins('crowd:new', { id: log._id });
  }
  res.status(201).json({ log });
});

exports.listLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query, 8, 50);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    // the timeline is long, so the list leaves it out
    CrowdDetectionLog.find(filter).select('-timeline').populate('uploadedBy', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    CrowdDetectionLog.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

exports.getLog = asyncHandler(async (req, res) => {
  const log = await CrowdDetectionLog.findById(req.params.id).populate('uploadedBy', 'name');
  if (!log) throw new HttpError(404, 'Detection record not found.');
  res.json({ log });
});

exports.reviewLog = asyncHandler(async (req, res) => {
  const log = await CrowdDetectionLog.findByIdAndUpdate(
    req.params.id,
    { reviewStatus: req.body.reviewStatus, reviewedBy: req.user._id, reviewedAt: new Date() },
    { new: true }
  );
  if (!log) throw new HttpError(404, 'Detection record not found.');
  notifier.emitToAdmins('crowd:updated', { id: log._id });
  res.json({ log });
});

exports.deleteLog = asyncHandler(async (req, res) => {
  const log = await CrowdDetectionLog.findByIdAndDelete(req.params.id);
  if (!log) throw new HttpError(404, 'Detection record not found.');
  removeFile(path.join(dirs.videos, path.basename(log.videoFile)));
  if (log.snapshotFile) removeFile(path.join(dirs.snapshots, path.basename(log.snapshotFile)));
  res.json({ message: 'Detection record deleted.' });
});

// <video> and <img> tags cannot send an Authorization header, so an admin first
// asks for a short-lived media token and puts it in the file URL.
exports.mediaToken = asyncHandler(async (req, res) => {
  if (!(await CrowdDetectionLog.exists({ _id: req.params.id }))) throw new HttpError(404, 'Detection record not found.');
  const token = jwt.sign({ purpose: 'media', logId: req.params.id }, config.jwtSecret, { expiresIn: '15m' });
  res.json({ token });
});

exports.media = asyncHandler(async (req, res) => {
  try {
    const payload = jwt.verify(String(req.query.token || ''), config.jwtSecret);
    if (payload.purpose !== 'media' || payload.logId !== req.params.id) throw new Error('wrong token');
  } catch {
    throw new HttpError(401, 'This link has expired. Reload the page.');
  }
  const log = await CrowdDetectionLog.findById(req.params.id);
  const isVideo = req.params.kind === 'video';
  const file = isVideo ? log?.videoFile : log?.snapshotFile;
  if (!file) throw new HttpError(404, 'File not found.');
  res.sendFile(path.join(isVideo ? dirs.videos : dirs.snapshots, path.basename(file))); // sendFile supports video seeking
});
