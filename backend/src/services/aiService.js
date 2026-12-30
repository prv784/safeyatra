const fs = require('fs');
const config = require('../config');
const HttpError = require('../utils/HttpError');

// Sends a video to the Python service and returns its detection results.
async function analyzeVideo(filePath, originalName, threshold) {
  const form = new FormData();
  form.append('file', await fs.openAsBlob(filePath), originalName);
  form.append('threshold', String(threshold));

  let response;
  try {
    response = await fetch(`${config.aiServiceUrl}/analyze`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(15 * 60 * 1000),
    });
  } catch {
    throw new HttpError(503, 'The AI service is not running. Start it from the ai-service folder (see the README) and try again.');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new HttpError(502, body.detail || 'The AI service could not analyse this video.');
  }
  return response.json();
}

module.exports = { analyzeVideo };
