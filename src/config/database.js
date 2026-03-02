import mongoose from 'mongoose';
import config from './config.js';
import logger from '../utils/logger.js';

mongoose.set('strictQuery', false);

// Production-optimized connection options
const connectionOptions = {
  maxPoolSize: 50,              // Max connections in pool (tune based on load)
  minPoolSize: 10,              // Keep connections warm
  serverSelectionTimeoutMS: 5000, // Fail fast if server unavailable
  socketTimeoutMS: 45000,       // Close sockets after 45s inactivity
  autoIndex: process.env.NODE_ENV !== 'production', // Don't build indexes in production
};

export const connectDB = async (retries = 3, delay = 2000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(config?.db?.mongoUri, connectionOptions);
      logger.info('MongoDB Connected Successfully');
      return mongoose.connection;
    } catch (error) {
      logger.error(`MongoDB Connection Error (attempt ${attempt}): ${error.message}`);
      if (attempt < retries) {
        const wait = delay * attempt;
        logger.info(`Retrying MongoDB connection in ${wait}ms...`);
        await new Promise((res) => setTimeout(res, wait));
        continue;
      }
      throw error;
    }
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB Disconnected');
  } catch (error) {
    logger.error('MongoDB Disconnection Error:', error.message);
    throw error;
  }
};

export default connectDB;
