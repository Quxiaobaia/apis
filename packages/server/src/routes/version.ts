/**
 * Version history routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { VersionService } from '../services/version.service.js';
import { requireProjectRole } from '../services/rbac.service.js';

const versionRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const versionService = new VersionService();

  /**
   * GET /api/versions/:targetType/:targetId
   * Get version history for a target
   */
  fastify.get(
    '/:targetType/:targetId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { targetType, targetId } = request.params as {
        targetType: string;
        targetId: string;
      };
      const query = request.query as { page?: string; limit?: string };

      return versionService.getHistory(
        targetType as 'endpoint' | 'schema' | 'project',
        targetId,
        {
          page: query.page ? parseInt(query.page) : 1,
          limit: query.limit ? parseInt(query.limit) : 20,
        },
      );
    },
  );

  /**
   * GET /api/versions/detail/:versionId
   * Get a specific version
   */
  fastify.get(
    '/detail/:versionId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { versionId } = request.params as { versionId: string };
      return versionService.getVersion(versionId);
    },
  );

  /**
   * GET /api/versions/compare/:versionId1/:versionId2
   * Compare two versions
   */
  fastify.get(
    '/compare/:versionId1/:versionId2',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { versionId1, versionId2 } = request.params as {
        versionId1: string;
        versionId2: string;
      };
      return versionService.compareVersions(versionId1, versionId2);
    },
  );
};

export default versionRoutes;
