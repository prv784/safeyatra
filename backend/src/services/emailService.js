const nodemailer = require('nodemailer');
const config = require('../config');

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: config.email.user, pass: config.email.pass } });
  }
  return transporter;
};

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function wrap(title, text) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0">
    <div style="background:#1f3a5f;color:#fff;padding:14px 18px;font-size:16px">SafeYatra</div>
    <div style="padding:18px;color:#1e293b"><h2 style="margin:0 0 10px;font-size:18px">${escapeHtml(title)}</h2>
    <p style="white-space:pre-line;line-height:1.5;margin:0">${escapeHtml(text)}</p></div></div>`;
}

// Never throws: a failed email must not break the request that triggered it.
async function sendEmail({ to, subject, text }) {
  const recipients = [].concat(to).filter(Boolean);
  if (!recipients.length) return false;
  if (!config.email.enabled) {
    console.log(`[email not configured] "${subject}" -> ${recipients.join(', ')}`);
    return false;
  }
  try {
    await getTransporter().sendMail({
      from: `SafeYatra <${config.email.user}>`,
      to: recipients.join(','),
      subject,
      text,
      html: wrap(subject, text),
    });
    return true;
  } catch (err) {
    console.error('[email] could not send:', err.message);
    return false;
  }
}

module.exports = { sendEmail };
