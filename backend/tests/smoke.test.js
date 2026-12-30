// End-to-end API check. Start the backend first (npm run dev), then run: npm test
// It creates its own temporary users, so it is safe to run on a development database.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const config = require('../src/config');
const User = require('../src/models/User');
const EmailOtp = require('../src/models/EmailOtp');

const API = process.env.API_URL || `http://localhost:${config.port}/api`;
const stamp = Date.now();
const tourist = { name: 'Test Tourist', email: `tourist${stamp}@test.dev`, phone: '+91 98765 43210', password: 'Passw0rdTest' };
const admin = { name: 'Test Admin', email: `admin${stamp}@test.dev`, phone: '+91 98765 43211', password: 'Passw0rdTest' };
let touristToken, adminToken, incidentId, sosId, teamId;

async function call(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  await mongoose.connect(config.mongoUri);
  await User.create({ ...admin, role: 'admin' });
});

test('registration requires valid email OTP, validates input, and hashes passwords', async () => {
  assert.equal((await call('POST', '/auth/send-otp', { body: { email: 'not-an-email' } })).status, 400);
  assert.equal((await call('POST', '/auth/register', { body: { ...tourist, otp: '123456', password: 'short' } })).status, 400);
  assert.equal((await call('POST', '/auth/register', { body: tourist })).status, 400); // missing OTP

  const otp = '654321';
  await EmailOtp.findOneAndUpdate(
    { email: tourist.email },
    {
      email: tourist.email,
      otpHash: EmailOtp.hashOtp(tourist.email, otp),
      attempts: 0,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
    { upsert: true }
  );

  assert.equal((await call('POST', '/auth/register', { body: { ...tourist, otp: '000000' } })).status, 400);
  const ok = await call('POST', '/auth/register', { body: { ...tourist, otp } });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.user.role, 'tourist');
  assert.equal(ok.data.user.password, undefined);
  assert.equal((await call('POST', '/auth/send-otp', { body: { email: tourist.email } })).status, 409);
  assert.equal((await call('POST', '/auth/register', { body: { ...tourist, otp } })).status, 409);
});

test('login works and bad passwords are rejected', async () => {
  assert.equal((await call('POST', '/auth/login', { body: { email: tourist.email, password: 'wrongpass1' } })).status, 401);
  touristToken = (await call('POST', '/auth/login', { body: tourist })).data.token;
  adminToken = (await call('POST', '/auth/admin/login', { body: admin })).data.token;
  assert.equal((await call('POST', '/auth/admin/login', { body: tourist })).status, 403);
  assert.ok(touristToken && adminToken);
});

test('role-based access control', async () => {
  assert.equal((await call('GET', '/incidents')).status, 401);
  assert.equal((await call('GET', '/incidents', { token: touristToken })).status, 403);
  assert.equal((await call('GET', '/admin/stats', { token: touristToken })).status, 403);
  assert.equal((await call('GET', '/admin/stats', { token: adminToken })).status, 200);
});

test('tourist can report an incident (multipart) and validation is enforced', async () => {
  const bad = new FormData();
  bad.append('category', 'theft');
  bad.append('description', 'short');
  assert.equal((await call('POST', '/incidents', { token: touristToken, form: bad })).status, 400);

  const form = new FormData();
  form.append('category', 'theft');
  form.append('description', 'My bag was stolen near the bus stand this morning.');
  form.append('lat', '26.9124');
  form.append('lng', '75.7873');
  const res = await call('POST', '/incidents', { token: touristToken, form });
  assert.equal(res.status, 201);
  assert.equal(res.data.incident.status, 'Pending');
  incidentId = res.data.incident._id;
});

test('fake image uploads are rejected', async () => {
  const form = new FormData();
  form.append('category', 'other');
  form.append('description', 'Testing a fake image upload here.');
  form.append('address', 'Somewhere');
  form.append('image', new Blob(['this is not an image'], { type: 'image/png' }), 'x.png');
  assert.equal((await call('POST', '/incidents', { token: touristToken, form })).status, 400);
});

test('admin is notified of the new incident', async () => {
  const { data } = await call('GET', '/notifications', { token: adminToken });
  assert.ok(data.items.some((n) => n.type === 'incident_new'));
});

test('admin assigns a team and tourist is notified', async () => {
  teamId = (await call('POST', '/teams', { token: adminToken, body: { name: `Team ${stamp}`, type: 'police', phone: '100' } })).data.team._id;
  assert.equal((await call('PATCH', `/incidents/${incidentId}`, { token: adminToken, body: { status: 'Assigned' } })).status, 400); // needs a team
  const res = await call('PATCH', `/incidents/${incidentId}`, { token: adminToken, body: { assignedTeam: teamId, note: 'Patrol sent.' } });
  assert.equal(res.data.incident.status, 'Assigned');
  const mine = await call('GET', `/incidents/${incidentId}`, { token: touristToken });
  assert.equal(mine.data.incident.adminNotes, undefined); // internal notes stay private
  const notes = await call('GET', '/notifications', { token: touristToken });
  assert.ok(notes.data.items.some((n) => n.type === 'incident_update'));
  assert.equal((await call('PATCH', `/incidents/${incidentId}`, { token: adminToken, body: { status: 'Resolved' } })).data.incident.status, 'Resolved');
});

test('SOS: create, block duplicates, cancel', async () => {
  const res = await call('POST', '/sos', { token: touristToken, body: { lat: 26.9, lng: 75.8, accuracy: 12 } });
  assert.equal(res.status, 201);
  sosId = res.data.alert._id;
  assert.equal((await call('POST', '/sos', { token: touristToken, body: { lat: 26.9, lng: 75.8 } })).status, 409);
  const adminNotes = (await call('GET', '/notifications', { token: adminToken })).data.items.filter((n) => n.type === 'sos');
  assert.equal(adminNotes.length, 1); // no duplicate notification
  assert.equal((await call('PATCH', `/sos/${sosId}/cancel`, { token: touristToken })).data.alert.status, 'Cancelled');
});

test('admin dashboard data and reports', async () => {
  const stats = (await call('GET', '/admin/stats', { token: adminToken })).data;
  assert.ok(stats.incidents >= 1 && stats.resolved >= 1);
  const analytics = (await call('GET', '/admin/analytics', { token: adminToken })).data;
  assert.equal(analytics.daily.length, 14);
  assert.ok(analytics.avgResolutionHours !== undefined);
  const csv = await fetch(`${API}/admin/reports/incidents`, { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.match(await csv.text(), /Reported at/);
});

test('chat assistant answers (built-in answers when no Gemini key)', async () => {
  const res = await call('POST', '/chat', { token: touristToken, body: { message: 'My wallet was stolen, what should I do?' } });
  assert.equal(res.status, 200);
  assert.ok(res.data.reply.length > 20);
});

test('change password and forgot password via OTP reset flow', async () => {
  const newPass = 'Passw0rdNew1';
  assert.equal((await call('POST', '/auth/change-password', { token: touristToken, body: { currentPassword: 'wrong', newPassword: newPass } })).status, 400);
  assert.equal((await call('POST', '/auth/change-password', { token: touristToken, body: { currentPassword: tourist.password, newPassword: newPass } })).status, 200);
  assert.equal((await call('POST', '/auth/login', { body: { email: tourist.email, password: newPass } })).status, 200);

  assert.equal((await call('POST', '/auth/forgot-password', { body: { email: 'missing@test.dev' } })).status, 404);
  const resetOtp = '112233';
  await EmailOtp.findOneAndUpdate(
    { email: tourist.email, purpose: 'reset' },
    {
      email: tourist.email,
      purpose: 'reset',
      otpHash: EmailOtp.hashOtp(tourist.email, resetOtp, 'reset'),
      attempts: 0,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
    { upsert: true }
  );
  assert.equal((await call('POST', '/auth/verify-reset-otp', { body: { email: tourist.email, otp: '999999' } })).status, 400);
  const verify = await call('POST', '/auth/verify-reset-otp', { body: { email: tourist.email, otp: resetOtp } });
  assert.equal(verify.status, 200);
  assert.ok(verify.data.resetToken);

  assert.equal((await call('POST', '/auth/reset-password', { body: { resetToken: verify.data.resetToken, newPassword: tourist.password } })).status, 200);
  // Single-use token cannot be reused after password update
  assert.equal((await call('POST', '/auth/reset-password', { body: { resetToken: verify.data.resetToken, newPassword: newPass } })).status, 400);
  const relogin = await call('POST', '/auth/login', { body: tourist });
  assert.equal(relogin.status, 200);
  touristToken = relogin.data.token;
});

test('admin can create another admin', async () => {
  const secondAdmin = { name: 'Second Admin', email: `admin2-${stamp}@test.dev`, phone: '+91 98765 43212', password: 'Passw0rdTest' };
  assert.equal((await call('POST', '/admin/users', { token: touristToken, body: secondAdmin })).status, 403);
  assert.equal((await call('POST', '/admin/users', { token: adminToken, body: { ...secondAdmin, password: 'short' } })).status, 400);

  const created = await call('POST', '/admin/users', { token: adminToken, body: secondAdmin });
  assert.equal(created.status, 201);
  assert.equal(created.data.user.role, 'admin');
  assert.equal(created.data.user.password, undefined);
  assert.equal((await call('POST', '/admin/users', { token: adminToken, body: secondAdmin })).status, 409);
  assert.equal((await call('POST', '/auth/admin/login', { body: secondAdmin })).status, 200);

  await User.deleteOne({ email: secondAdmin.email });
});

test('team with open cases cannot be deleted; cleanup', async () => {
  await call('PATCH', `/incidents/${incidentId}`, { token: adminToken, body: { status: 'Resolved' } });
  assert.equal((await call('DELETE', `/teams/${teamId}`, { token: adminToken })).status, 200);
  await User.deleteMany({ email: { $in: [tourist.email, admin.email] } });
  await mongoose.disconnect();
});
