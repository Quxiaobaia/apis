/**
 * Test Case routes - YApi-style test cases
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TestCaseModel } from '../models/index.js';
import { ApiEndpointModel } from '../models/index.js';
import { requireProjectRole } from '../services/rbac.service.js';

const testCaseRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {

  /**
   * GET /api/test-cases
   * List test cases by collection, project, or interface
   */
  fastify.get(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { colId, projectId, interfaceId } = request.query as {
        colId?: string; projectId?: string; interfaceId?: string;
      };
      const query: Record<string, unknown> = {};
      if (colId) query.colId = colId;
      if (projectId) query.projectId = projectId;
      if (interfaceId) query.interfaceId = interfaceId;
      return TestCaseModel.find(query).sort({ index: 1, updatedAt: -1 }).lean();
    },
  );

  /**
   * GET /api/test-cases/:caseId
   * Get a single test case
   */
  fastify.get(
    '/:caseId',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { caseId } = request.params as { caseId: string };
      const tc = await TestCaseModel.findById(caseId).lean();
      if (!tc) throw new Error('Test case not found');
      return tc;
    },
  );

  /**
   * POST /api/test-cases
   * Create a new test case
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const userId = (request.user as any).userId;
      const body = request.body as {
        casename: string;
        colId?: string;
        projectId: string;
        interfaceId: string;
        testScript?: string;
        enableScript?: boolean;
      };

      // Get max index (using colId if present, otherwise projectId)
      const indexQuery: Record<string, unknown> = {};
      if (body.colId) indexQuery.colId = body.colId;
      else indexQuery.projectId = body.projectId;
      const maxCase = await TestCaseModel.findOne(indexQuery)
        .sort({ index: -1 })
        .lean();
      const index = maxCase ? (maxCase as any).index + 1 : 0;

      const tc = await TestCaseModel.create({
        ...body,
        colId: body.colId || 'default',
        uid: userId,
        index,
      });

      return reply.status(201).send(tc);
    },
  );

  /**
   * PATCH /api/test-cases/:caseId
   * Update a test case
   */
  fastify.patch(
    '/:caseId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { caseId } = request.params as { caseId: string };
      const body = request.body as Record<string, unknown>;
      return TestCaseModel.findByIdAndUpdate(caseId, body, { new: true }).lean();
    },
  );

  /**
   * DELETE /api/test-cases/:caseId
   * Delete a test case
   */
  fastify.delete(
    '/:caseId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const { caseId } = request.params as { caseId: string };
      await TestCaseModel.findByIdAndDelete(caseId);
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/test-cases/run
   * Run a single test case (placeholder - will integrate with mock service)
   */
  fastify.post(
    '/run',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const body = request.body as { caseId: string };
      const tc = await TestCaseModel.findById(body.caseId).lean();
      if (!tc) throw new Error('Test case not found');

      // TODO: actually run the test case against the interface
      // For now, return a placeholder result
      return {
        caseId: body.caseId,
        status: 'ok',
        message: 'Test case run endpoint - to be implemented',
      };
    },
  );

  /**
   * POST /api/test-cases/batch-sort
   * Batch update test case sort order
   */
  fastify.post(
    '/batch-sort',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const body = request.body as { items: { id: string; index: number }[] };
      const bulkOps = body.items.map(item => ({
        updateOne: {
          filter: { _id: item.id },
          update: { index: item.index },
        },
      }));
      await TestCaseModel.bulkWrite(bulkOps);
      return { success: true };
    },
  );
};

export default testCaseRoutes;
