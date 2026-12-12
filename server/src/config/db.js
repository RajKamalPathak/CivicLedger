import mongoose from 'mongoose';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI environment variable is not configured.');
    }
    uri = 'mongodb://127.0.0.1:27017/civicledger';
    console.warn(`[DB] MONGODB_URI not set — falling back to local MongoDB: ${uri}`);
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);

  // Ensure geospatial 2dsphere and compound text indexes are synced on startup
  try {
    await Promise.all([
      User.syncIndexes(),
      Issue.syncIndexes(),
      Comment.syncIndexes(),
    ]);
    console.log('[DB] Mongoose indexes synchronized (including 2dsphere).');
  } catch (err) {
    console.warn('[DB] Index synchronization warning:', err.message);
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[DB] MongoDB connection closed.');
  }
}
