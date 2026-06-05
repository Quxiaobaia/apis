/**
 * Data Import Routes
 * Import APIs from OpenAPI, Postman, HAR, YApi JSON, cURL
 * Aligned with YApi import plugins
 */
import type { FastifyInstance } from 'fastify';
import { importFromOpenApi, importFromPostman, importFromHar, importFromYApiJson, importFromCurl } from '../services/data-import.service';
import { resReturn, resError } from '../utils/yapi-response';

type JsonObj = Record<string, unknown>;

export default async function dataImportRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', fastify.authenticate);

  // Import OpenAPI/Swagger specification
  fastify.post('/projects/:projectId/data/import/openapi', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { spec, groupId, mode, basePath } = req.body as {
      spec: Record<string, unknown>;
      groupId?: string;
      mode?: 'normal' | 'good' | 'merge';
      basePath?: string;
    };
    if (!spec) return reply.code(400).send(resError(400, 'Spec is required'));

    const result = await importFromOpenApi(spec, {
      projectId: parseInt(projectId, 10),
      groupId: groupId ? parseInt(groupId, 10) : undefined,
      mode: mode || 'normal',
      basePath,
    });
    return reply.send(resReturn(result));
  });

  // Import Postman collection
  fastify.post('/projects/:projectId/data/import/postman', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { collection, groupId, mode } = req.body as {
      collection: Record<string, unknown>;
      groupId?: string;
      mode?: 'normal' | 'good' | 'merge';
    };
    if (!collection) return reply.code(400).send(resError(400, 'Collection is required'));

    const result = await importFromPostman(collection, {
      projectId: parseInt(projectId, 10),
      groupId: groupId ? parseInt(groupId, 10) : undefined,
      mode: mode || 'normal',
    });
    return reply.send(resReturn(result));
  });

  // Import HAR (HTTP Archive) format
  fastify.post('/projects/:projectId/data/import/har', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { har, groupId, mode } = req.body as {
      har: Record<string, unknown>;
      groupId?: string;
      mode?: 'normal' | 'good' | 'merge';
    };
    if (!har) return reply.code(400).send(resError(400, 'HAR data is required'));

    const result = await importFromHar(har, {
      projectId: parseInt(projectId, 10),
      groupId: groupId ? parseInt(groupId, 10) : undefined,
      mode: mode || 'normal',
    });
    return reply.send(resReturn(result));
  });

  // Import YApi JSON format
  fastify.post('/projects/:projectId/data/import/yapi-json', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { data, groupId, mode } = req.body as {
      data: JsonObj[];
      groupId?: string;
      mode?: 'normal' | 'good' | 'merge';
    };
    if (!data) return reply.code(400).send(resError(400, 'YApi JSON data is required'));

    const result = await importFromYApiJson(data, {
      projectId: parseInt(projectId, 10),
      groupId: groupId ? parseInt(groupId, 10) : undefined,
      mode: mode || 'normal',
    });
    return reply.send(resReturn(result));
  });

  // Import from cURL command
  fastify.post('/projects/:projectId/data/import/curl', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    const { curl, groupId, mode } = req.body as {
      curl: string;
      groupId?: string;
      mode?: 'normal' | 'good' | 'merge';
    };
    if (!curl) return reply.code(400).send(resError(400, 'cURL command is required'));

    const result = await importFromCurl(curl, {
      projectId: parseInt(projectId, 10),
      groupId: groupId ? parseInt(groupId, 10) : undefined,
      mode: mode || 'normal',
    });
    return reply.send(resReturn(result));
  });

  // YApi-style Open API import endpoint (for /api/open/import_data)
  fastify.post('/api/open/import_data', async (req, reply) => {
    const { type, url, json, project_id, merge, token } = req.body as {
      type?: string;
      url?: string;
      json?: string;
      project_id?: string;
      merge?: string;
      token?: string;
    };

    if (!type) return reply.code(400).send(resError(400, 'type is required'));

    let spec: Record<string, unknown> | null = null;

    // Fetch from URL if provided
    if (url) {
      try {
        const response = await fetch(url);
        spec = await response.json();
      } catch (e) {
        return reply.code(400).send(resError(400, `Failed to fetch from URL: ${e instanceof Error ? e.message : String(e)}`));
      }
    } else if (json) {
      try {
        spec = JSON.parse(json);
      } catch (e) {
        return reply.code(400).send(resError(400, 'Invalid JSON'));
      }
    }

    if (!spec && type !== 'yapi-json') {
      return reply.code(400).send(resError(400, 'No data provided'));
    }

    const mode = merge === 'good' ? 'good' : merge === 'merge' ? 'merge' : 'normal';

    let result;
    switch (type) {
      case 'swagger':
      case 'openapi':
        result = await importFromOpenApi(spec!, { projectId: parseInt(project_id || '0', 10), mode: mode as any });
        break;
      case 'postman':
        result = await importFromPostman(spec!, { projectId: parseInt(project_id || '0', 10), mode: mode as any });
        break;
      case 'har':
        result = await importFromHar(spec!, { projectId: parseInt(project_id || '0', 10), mode: mode as any });
        break;
      case 'yapi-json':
        const data = json ? JSON.parse(json) : spec;
        result = await importFromYApiJson(data, { projectId: parseInt(project_id || '0', 10), mode: mode as any });
        break;
      default:
        return reply.code(400).send(resError(400, `Unknown import type: ${type}`));
    }

    return reply.send(resReturn(result));
  });
}
