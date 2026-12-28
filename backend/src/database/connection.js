import mongoose from 'mongoose';
import { config } from '../config/environment.js';

let isConnected = false;
let lastConnectionAttempt = null;
let lastConnectionError = null;

export const connectDatabase = async () => {
  if (!config.mongoUri) {
    console.warn('[DB] No MONGODB_URI provided in configuration. Running in resilient in-memory fallback mode.');
    return false;
  }

  try {
    lastConnectionAttempt = new Date();
    mongoose.set('strictQuery', false);

    // Set connection timeout options to avoid hanging on startup
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
    });

    isConnected = true;
    lastConnectionError = null;
    console.log(`[DB] Successfully connected to MongoDB at ${config.mongoUri.replace(/\/\/.*@/, '//<credentials>@')}`);
    return true;
  } catch (error) {
    isConnected = false;
    lastConnectionError = error.message;
    console.warn(`[DB] MongoDB connection failed: ${error.message}. Backend will continue in resilient mode without crashing.`);
    return false;
  }
};

mongoose.connection.on('connected', () => {
  isConnected = true;
  lastConnectionError = null;
  console.log('[DB] MongoDB connection established.');
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[DB] MongoDB disconnected. Operating with in-memory resilient fallback.');
});

mongoose.connection.on('error', (err) => {
  isConnected = false;
  lastConnectionError = err.message;
  console.error('[DB] MongoDB error:', err.message);
});

export const getDbStatus = () => {
  const readyStateNames = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = readyStateNames[mongoose.connection.readyState] || 'unknown';
  return {
    connected: mongoose.connection.readyState === 1,
    state,
    lastAttempt: lastConnectionAttempt,
    lastError: lastConnectionError,
  };
};

export const isMongoConnected = () => {
  return mongoose.connection.readyState === 1;
};
