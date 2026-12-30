const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config');
const HttpError = require('../utils/HttpError');

const dirs = {
  incidents: path.join(config.uploadDir, 'incidents'),
  videos: path.join(config.uploadDir, 'videos'),
  snapshots: path.join(config.uploadDir, 'snapshots'),
};
Object.values(dirs).forEach((dir) => fs.mkdirSync(dir, { recursive: true }));

const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const VIDEO_TYPES = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-msvideo': '.avi',
  'video/avi': '.avi',
  'video/x-matroska': '.mkv',
};

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
const isGeneric = (mimetype) => !mimetype || mimetype === 'application/octet-stream';

// Works out the file extension to store. Some browsers send an empty or generic MIME type for
// .avi and .mkv files, so for videos we also accept a known file extension in that case.
function extensionFor(file, types) {
  if (types[file.mimetype]) return types[file.mimetype];
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (types === VIDEO_TYPES && isGeneric(file.mimetype) && VIDEO_EXTENSIONS.includes(ext)) return ext;
  return null;
}

// Files are stored under random names, never the name the user chose.
const makeUploader = (dir, types, message, maxBytes, field) =>
  multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + extensionFor(file, types)),
    }),
    fileFilter: (req, file, cb) => (extensionFor(file, types) ? cb(null, true) : cb(new HttpError(400, message))),
    limits: { fileSize: maxBytes, files: 1 },
  }).single(field);

const uploadIncidentImage = makeUploader(dirs.incidents, IMAGE_TYPES, 'Only JPG, PNG or WebP images are allowed.', 5 * 1024 * 1024, 'image');
const uploadVideo = makeUploader(dirs.videos, VIDEO_TYPES, 'Upload a video file (MP4, MOV, AVI, MKV or WebM).', 300 * 1024 * 1024, 'video');

// The MIME type comes from the browser, so also check the real file signature.
function verifyImageSignature(req, res, next) {
  if (!req.file) return next();
  const fd = fs.openSync(req.file.path, 'r');
  const head = Buffer.alloc(12);
  fs.readSync(fd, head, 0, 12, 0);
  fs.closeSync(fd);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isWebp = head.slice(0, 4).toString() === 'RIFF' && head.slice(8, 12).toString() === 'WEBP';
  if (isJpeg || isPng || isWebp) return next();
  fs.unlink(req.file.path, () => {});
  next(new HttpError(400, 'That file is not a valid image.'));
}

module.exports = { dirs, uploadIncidentImage, uploadVideo, verifyImageSignature };
