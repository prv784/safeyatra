// Creates (or promotes) an administrator account.
// Usage: npm run create-admin
const readline = require('readline');
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, (a) => resolve(a.trim())));

async function main() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('\nCreate a SafeYatra administrator account\n');

  const name = await ask('Full name: ');
  const email = (await ask('Email: ')).toLowerCase();
  const phone = await ask('Phone (e.g. +91 98765 43210): ');
  const password = await ask('Password (8+ characters, letters and numbers): ');

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('That email address is not valid.');
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('The password needs at least 8 characters with a letter and a number.');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    const answer = await ask(`${email} already has an account. Make it an administrator? (y/n): `);
    if (answer.toLowerCase() !== 'y') return console.log('Nothing changed.');
    existing.role = 'admin';
    existing.isActive = true;
    await existing.save();
    return console.log('Done. Existing account is now an administrator.');
  }

  await User.create({ name, email, phone, password, role: 'admin' });
  console.log('\nAdministrator created. You can log in at http://localhost:5173/login');
}

main()
  .catch((err) => console.error(`\nCould not create the administrator: ${err.message}`))
  .finally(async () => {
    rl.close();
    await mongoose.disconnect();
  });
