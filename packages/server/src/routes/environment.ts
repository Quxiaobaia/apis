/**
 * Environment routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { EnvironmentModel } from '../models/index.js';
import { requireProjectRole } from '../services/rbac.service.js';
import { NotFoundError } from '../utils/errors.js';

const environmentRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  /**
   * GET /api/environments/project/:projectId
   * List environments for a project
   */
  fastify.get(
    '/project/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return EnvironmentModel.find({ project: projectId }).sort({ sort: 1 });
    },
  );

  /**
   * POST /api/environments
   * Create a new environment
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request, reply) => {
      const body = request.body as {
        name: string;
        project: string;
        variables?: { key: string; value: string; description: string; isSecret: boolean }[];
        baseUrl?: string;
      };

      const env = await EnvironmentModel.create(body);
      return reply.status(201).send(env);
    },
  );

  /**
   * PATCH /api/environments/:envId
   * Update an environment
   */
  fastify.patch(
    '/:envId',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { envId } = request.params as { envId: string };
      const body = request.body as {
        name?: string;
        variables?: { key: string; value: string; description: string; isSecret: boolean }[];
        baseUrl?: string;
      };

      const env = await EnvironmentModel.findByIdAndUpdate(envId, body, { new: true });
      if (!env) throw new NotFoundError('Environment', envId);
      return env;
    },
  );

  /**
   * DELETE /api/environments/:envId
   * Delete an environment
   */
  fastify.delete(
    '/:envId',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request, reply) => {
      const { envId } = request.params as { envId: string };
      const env = await EnvironmentModel.findByIdAndDelete(envId);
      if (!env) throw new NotFoundError('Environment', envId);
      return reply.status(204).send();
    },
  );
};

export default environmentRoutes;
