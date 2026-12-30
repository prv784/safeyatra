const mongoose = require('mongoose');
const config = require('./index');

async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log('MongoDB connected');
  } catch (err) {
    console.error('\nCould not connect to MongoDB:', err.message);
    console.error('Check that MongoDB is running and MONGODB_URI in backend/.env is correct.\n');
    process.exit(1);
  }
}

module.exports = connectDB;
