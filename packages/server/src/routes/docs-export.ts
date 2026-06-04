/**
 * Docs Export Routes
 * API Documentation export endpoints
 */
import type { FastifyInstance } from 'fastify';
import { exportToOpenApi, exportToMarkdown } from '../services/docs-export.service.js';

export default async function docsExportRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', fastify.authenticate);

  // Export as OpenAPI/Swagger 3.0 JSON
  fastify.get('/projects/:projectId/docs/openapi', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const doc = await exportToOpenApi(projectId);
    return reply.header('Content-Type', 'application/json').send(doc);
  });

  // Download OpenAPI JSON file
  fastify.get('/projects/:projectId/docs/openapi/download', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const doc = await exportToOpenApi(projectId);
    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', 'attachment; filename="api-docs.json"')
      .send(doc);
  });

  // Export as Markdown
  fastify.get('/projects/:projectId/docs/markdown', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const md = await exportToMarkdown(projectId);
    return reply
      .header('Content-Type', 'text/markdown')
      .header('Content-Disposition', 'attachment; filename="api-docs.md"')
      .send(md);
  });
}
