/**
 * CORS plugin for Fastify
 */
import fp from 'fastify-plugin';
import cors from '@fastify/cors';
import type { FastifyInstance } from 'fastify';
import { getConfig } from '../config/index.js';

async function corsPlugin(fastify: FastifyInstance) {
  const config = getConfig();

  await fastify.register(cors, {
    origin: config.CORS_ORIGIN.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });
}

export default fp(corsPlugin, {
  name: 'cors',
});
