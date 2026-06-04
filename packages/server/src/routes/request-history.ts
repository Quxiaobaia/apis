/**
 * Request History routes
 * 保存和查询接口调试历史
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { RequestHistoryService } from '../services/request-history.service.js';

const historyService = new RequestHistoryService();

const requestHistoryRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  /**
   * POST / - Save request history
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const user = (request as any).user;
      const body = request.body as any;
      const history = await historyService.create(body, user.userId);
      return reply.status(201).send(history);
    }
  );

  /**
   * GET / - List request history (paginated)
   */
  fastify.get(
    '/',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const user = (request as any).user;
      const query = request.query as any;
      return historyService.findMany(query, user.userId);
    }
  );

  /**
   * GET /stats - Request statistics
   */
  fastify.get(
    '/stats',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const user = (request as any).user;
      const { projectId } = request.query as { projectId?: string };
      return historyService.getStats(user.userId, projectId);
    }
  );

  /**
   * GET /:historyId - Get history detail
   */
  fastify.get(
    '/:historyId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const user = (request as any).user;
      const { historyId } = request.params as { historyId: string };
      return historyService.findById(historyId, user.userId);
    }
  );

  /**
   * PATCH /:historyId - Update note / pin
   */
  fastify.patch(
    '/:historyId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const user = (request as any).user;
      const { historyId } = request.params as { historyId: string };
      const body = request.body as { note?: string; isPinned?: boolean };
      return historyService.update(historyId, user.userId, body);
    }
  );

  /**
   * DELETE /:historyId - Delete single history
   */
  fastify.delete(
    '/:historyId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const user = (request as any).user;
      const { historyId } = request.params as { historyId: string };
      await historyService.delete(historyId, user.userId);
      return reply.status(204).send();
    }
  );

  /**
   * POST /batch-delete - Batch delete
   */
  fastify.post(
    '/batch-delete',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const user = (request as any).user;
      const { ids } = request.body as { ids: string[] };
      const result = await historyService.deleteMany(ids, user.userId);
      return reply.send(result);
    }
  );

  /**
   * DELETE /project/:projectId - Clear all history for a project
   */
  fastify.delete(
    '/project/:projectId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const user = (request as any).user;
      const { projectId } = request.params as { projectId: string };
      const result = await historyService.clearByProject(projectId, user.userId);
      return reply.send(result);
    }
  );
};

export default requestHistoryRoutes;
