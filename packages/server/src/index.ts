/**
 * Server entry point
 */
import 'reflect-metadata';
import 'dotenv/config';
import { buildApp } from './app.js';
import { getConfig } from './config/index.js';

async function start() {
  try {
    const config = getConfig();
    const app = await buildApp();

    await app.listen({
      port: config.PORT,
      host: config.HOST,
    });

    app.log.info(`API Server running at http://${config.HOST}:${config.PORT}`);
    app.log.info(`Environment: ${config.NODE_ENV}`);
    app.log.info(`Health check: http://${config.HOST}:${config.PORT}/health`);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
