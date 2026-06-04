/**
 * Log routes - Activity/operation logs
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { LogModel } from '../models/index.js';
import { requireProjectRole } from '../services/rbac.service.js';

const logRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {

  /**
   * GET /api/logs?projectId=&type=&limit=&page=
   * List operation logs for a project
   */
  fastify.get(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId, type, limit, page } = request.query as {
        projectId?: string; type?: string; limit?: string; page?: string;
      };

      const query: Record<string, unknown> = {};
      if (projectId) query['data.project_id'] = projectId;
      if (type) query.type = type;

      const pageNum = parseInt(page || '1', 10);
      const pageSize = parseInt(limit || '20', 10);
      const skip = (pageNum - 1) * pageSize;

      const [total, list] = await Promise.all([
        LogModel.countDocuments(query),
        LogModel.find(query)
          .sort({ addTime: -1 })
          .skip(skip)
          .limit(pageSize)
          .populate('uid', 'username email')
          .lean(),
      ]);

      return { success: true, data: { total, list, page: pageNum, limit: pageSize } };
    },
  );
};

export default logRoutes;
