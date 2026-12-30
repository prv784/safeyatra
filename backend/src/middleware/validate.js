const fs = require('fs');
const { validationResult } = require('express-validator');

// Runs after express-validator rules. Replies with the first problem found.
module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  if (req.file) fs.unlink(req.file.path, () => {}); // don't keep uploads from rejected requests
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ message: errors[0].message, errors });
};
