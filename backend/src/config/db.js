const mongoose = require('mongoose');
const config = require('./index');
const HttpError = require('../utils/HttpError');

let connectionPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!config.mongoUri) {
    const err = new HttpError(503, 'Database is not configured. Set MONGODB_URI in the server environment variables.');
    if (config.isVercel) throw err;
    console.error('\nMONGODB_URI is missing.\n');
    process.exit(1);
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 })
      .then((conn) => {
        console.log('MongoDB connected');
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        if (config.isVercel) {
          console.error('Could not connect to MongoDB:', err.message);
          throw new HttpError(503, 'Could not connect to the database. Verify MONGODB_URI and Atlas network access.');
        }
        console.error('\nCould not connect to MongoDB:', err.message);
        console.error('Check that MongoDB is running and MONGODB_URI in backend/.env is correct.\n');
        process.exit(1);
      });
  }

  return connectionPromise;
}

module.exports = connectDB;
