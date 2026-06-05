/**
 * Docs Export Routes
 * API Documentation export endpoints (OpenAPI, Markdown, HTML, Swagger 2.0, YApi JSON)
 */
import type { FastifyInstance } from 'fastify';
import { exportToOpenApi, exportToMarkdown, exportToHtml, exportToSwagger2, exportToYApiJson } from '../services/docs-export.service';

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

  // Export as HTML
  fastify.get('/projects/:projectId/docs/html', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const html = await exportToHtml(projectId);
    return reply.header('Content-Type', 'text/html; charset=utf-8').send(html);
  });

  // Download HTML file
  fastify.get('/projects/:projectId/docs/html/download', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const html = await exportToHtml(projectId);
    return reply
      .header('Content-Type', 'text/html; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="api-docs.html"')
      .send(html);
  });

  // Export as Swagger 2.0 JSON
  fastify.get('/projects/:projectId/docs/swagger2', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const doc = await exportToSwagger2(projectId);
    return reply.header('Content-Type', 'application/json').send(doc);
  });

  // Download Swagger 2.0 JSON file
  fastify.get('/projects/:projectId/docs/swagger2/download', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const doc = await exportToSwagger2(projectId);
    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', 'attachment; filename="swagger-api.json"')
      .send(doc);
  });

  // Export as YApi JSON format
  fastify.get('/projects/:projectId/docs/yapi-json', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const json = await exportToYApiJson(projectId);
    return reply.header('Content-Type', 'application/json; charset=utf-8').send(json);
  });

  // Download YApi JSON file
  fastify.get('/projects/:projectId/docs/yapi-json/download', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const json = await exportToYApiJson(projectId);
    return reply
      .header('Content-Type', 'application/json; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="yapi-api.json"')
      .send(json);
  });

  // YApi-style export endpoint (for /api/plugin/export)
  fastify.get('/api/plugin/export', async (req, reply) => {
    const { type, project_id } = req.query as { type?: string; project_id?: string };
    const pid = project_id || (req.params as any).projectId;

    if (!pid) return reply.code(400).send({ errcode: 400, errmsg: 'project_id is required' });

    switch (type) {
      case 'html': {
        const html = await exportToHtml(pid);
        return reply.header('Content-Type', 'text/html; charset=utf-8').send(html);
      }
      case 'markdown': {
        const md = await exportToMarkdown(pid);
        return reply.header('Content-Type', 'text/markdown').send(md);
      }
      case 'json':
      case 'yapi-json': {
        const json = await exportToYApiJson(pid);
        return reply.header('Content-Type', 'application/json; charset=utf-8').send(json);
      }
      case 'swgger2': {
        const doc = await exportToSwagger2(pid);
        return reply.header('Content-Type', 'application/json').send(doc);
      }
      default: {
        // Default: OpenAPI 3.0
        const doc = await exportToOpenApi(pid);
        return reply.header('Content-Type', 'application/json').send(doc);
      }
    }
  });
}
