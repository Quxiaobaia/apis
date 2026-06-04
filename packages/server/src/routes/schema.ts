/**
 * Schema routes - Data model CRUD
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { SchemaService } from '../services/schema.service.js';
import { requireProjectRole } from '../services/rbac.service.js';

const schemaRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const schemaService = new SchemaService();

  /**
   * GET /api/schemas/project/:projectId
   * List all schemas in a project
   */
  fastify.get(
    '/project/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return schemaService.findByProject(projectId);
    },
  );

  /**
   * GET /api/schemas/:schemaId
   * Get schema details
   */
  fastify.get(
    '/:schemaId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { schemaId } = request.params as { schemaId: string };
      return schemaService.findById(schemaId);
    },
  );

  /**
   * POST /api/schemas
   * Create a new schema
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const body = request.body as {
        name: string;
        project: string;
        group?: string;
        definition: Record<string, unknown>;
      };

      const schema = await schemaService.create(body);
      return reply.status(201).send(schema);
    },
  );

  /**
   * PATCH /api/schemas/:schemaId
   * Update a schema
   */
  fastify.patch(
    '/:schemaId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { schemaId } = request.params as { schemaId: string };
      const body = request.body as {
        name?: string;
        group?: string;
        definition?: Record<string, unknown>;
      };

      return schemaService.update(schemaId, body);
    },
  );

  /**
   * DELETE /api/schemas/:schemaId
   * Delete a schema
   */
  fastify.delete(
    '/:schemaId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const { schemaId } = request.params as { schemaId: string };
      await schemaService.delete(schemaId);
      return reply.status(204).send();
    },
  );
};

export default schemaRoutes;
