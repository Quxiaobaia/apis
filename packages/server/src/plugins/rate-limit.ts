/**
 * Rate limiting plugin for Fastify
 */
import fp from 'fastify-plugin';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import { getConfig } from '../config/index.js';

async function rateLimitPlugin(fastify: FastifyInstance) {
  const config = getConfig();

  await fastify.register(rateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW,
    allowList: ['127.0.0.1'],
    keyGenerator: (request) => {
      return request.ip;
    },
    errorResponseBuilder: () => ({
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, please try again later',
    }),
  });
}

export default fp(rateLimitPlugin, {
  name: 'rate-limit',
});
