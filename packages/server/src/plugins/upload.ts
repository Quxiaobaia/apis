/**
 * Multipart file upload plugin for Fastify
 */
import fp from 'fastify-plugin';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';

async function uploadPlugin(fastify: FastifyInstance) {
  await fastify.register(multipart, {
    limits: {
      fieldNameSize: 100,
      fieldSize: 1024 * 1024,       // 1MB for fields
      fields: 20,
      fileSize: 50 * 1024 * 1024,   // 50MB max file size
      files: 5,
      headerPairs: 2000,
    },
  });
}

export default fp(uploadPlugin, {
  name: 'upload',
});
