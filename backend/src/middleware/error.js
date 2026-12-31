const multer = require('multer');

const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// Central place that turns any thrown error into a clean JSON response.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large.' : 'The file could not be uploaded.';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message)[0];
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID or value.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That record already exists.';
  }

  if (status >= 500) console.error(err);
  const exposeMessage = status < 500 || (err.name === 'HttpError' && (status === 502 || status === 503));
  res.status(status).json({ message: exposeMessage ? message : 'Something went wrong on our side. Please try again.' });
};

module.exports = { notFound, errorHandler };
