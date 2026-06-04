/**
 * MongoDB/Mongoose connection plugin for Fastify
 */
import fp from 'fastify-plugin';
import mongoose from 'mongoose';
import type { FastifyInstance } from 'fastify';
import { getConfig } from '../config/index.js';

async function mongoosePlugin(fastify: FastifyInstance) {
  const config = getConfig();

  try {
    const conn = await mongoose.connect(config.MONGODB_URI, {
      dbName: config.MONGODB_DB_NAME,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });

    fastify.log.info(`MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      fastify.log.error({ err }, 'MongoDB connection error');
    });

    mongoose.connection.on('disconnected', () => {
      fastify.log.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      fastify.log.info('MongoDB reconnected');
    });

    // Close connection on Fastify shutdown
    fastify.addHook('onClose', async () => {
      await mongoose.connection.close();
      fastify.log.info('MongoDB connection closed');
    });

    // Decorate fastify with mongoose instance
    fastify.decorate('mongoose', mongoose);
  } catch (err) {
    fastify.log.error({ err }, 'Failed to connect to MongoDB');
    throw err;
  }
}

export default fp(mongoosePlugin, {
  name: 'mongoose',
  timeout: 15000,
});
