/**
 * Data Import Routes
 * Import APIs from OpenAPI, Postman, cURL
 */
import type { FastifyInstance } from 'fastify';
import { importFromOpenApi, importFromPostman, importFromCurl } from '../services/data-import.service.js';

export default async function dataImportRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', fastify.authenticate);

  // Import OpenAPI/Swagger spec
  fastify.post('/projects/:projectId/data/import/openapi', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { spec, groupId } = req.body as { spec: Record<string, unknown>; groupId?: string };
    if (!spec) return reply.code(400).send({ success: false, error: 'Spec is required' });
    const result = await importFromOpenApi(spec, { projectId, groupId });
    return result;
  });

  // Import Postman collection
  fastify.post('/projects/:projectId/data/import/postman', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { collection, groupId } = req.body as { collection: Record<string, unknown>; groupId?: string };
    if (!collection) return reply.code(400).send({ success: false, error: 'Collection is required' });
    const result = await importFromPostman(collection, { projectId, groupId });
    return result;
  });

  // Import cURL command
  fastify.post('/projects/:projectId/data/import/curl', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { curl, groupId } = req.body as { curl: string; groupId?: string };
    if (!curl) return reply.code(400).send({ success: false, error: 'cURL command is required' });
    const result = await importFromCurl(curl, { projectId, groupId });
    return result;
  });
}
