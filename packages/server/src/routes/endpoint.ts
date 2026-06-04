/**
 * Endpoint routes - API endpoint CRUD
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { EndpointService } from '../services/endpoint.service.js';
import { requireProjectRole } from '../services/rbac.service.js';

const endpointRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const endpointService = new EndpointService();

  /**
   * GET /api/endpoints/project/:projectId
   * List all endpoints in a project
   */
  fastify.get(
    '/project/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return endpointService.findByProject(projectId);
    },
  );

  /**
   * GET /api/endpoints/group/:groupId
   * List endpoints in a group
   */
  fastify.get(
    '/group/:groupId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { groupId } = request.params as { groupId: string };
      return endpointService.findByGroup(groupId);
    },
  );

  /**
   * GET /api/endpoints/:endpointId
   * Get endpoint details
   */
  fastify.get(
    '/:endpointId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { endpointId } = request.params as { endpointId: string };
      return endpointService.findById(endpointId);
    },
  );

  /**
   * POST /api/endpoints
   * Create a new endpoint
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const body = request.body as {
        name: string;
        group: string;
        project: string;
        method: string;
        path: string;
        description?: string;
        status?: string;
        tags?: { key: string; value: string }[];
      };

      const endpoint = await endpointService.create(body);
      return reply.status(201).send(endpoint);
    },
  );

  /**
   * PATCH /api/endpoints/:endpointId
   * Update an endpoint
   */
  fastify.patch(
    '/:endpointId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { endpointId } = request.params as { endpointId: string };
      const userId = (request.user as any).userId;
      const body = request.body as Record<string, unknown>;

      return endpointService.update(endpointId, body, userId);
    },
  );

  /**
   * DELETE /api/endpoints/:endpointId
   * Delete an endpoint
   */
  fastify.delete(
    '/:endpointId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const { endpointId } = request.params as { endpointId: string };
      await endpointService.delete(endpointId);
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/endpoints/batch-sort
   * Batch update sort order
   */
  fastify.post(
    '/batch-sort',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const body = request.body as { items: { id: string; sort: number; group?: string }[] };
      await endpointService.batchSort(body.items);
      return { success: true };
    },
  );
};

export default endpointRoutes;
