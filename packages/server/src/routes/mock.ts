/**
 * Mock routes - Mock rule CRUD and mock endpoint
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { MockService } from '../services/mock.service.js';
import { MockRequestLogService } from '../services/mock-request-log.service.js';
import { requireProjectRole } from '../services/rbac.service.js';

const mockRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const mockService = new MockService();
  const logService = new MockRequestLogService();

  /**
   * GET /api/mock/project/:projectId/rules
   * List all mock rules for a project
   */
  fastify.get(
    '/project/:projectId/rules',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return mockService.findByProject(projectId);
    },
  );

  /**
   * GET /api/mock/endpoint/:endpointId/rules
   * List mock rules for an endpoint
   */
  fastify.get(
    '/endpoint/:endpointId/rules',
    { preHandler: [fastify.authenticate] },
    async (request) => {
      const { endpointId } = request.params as { endpointId: string };
      return mockService.findByEndpoint(endpointId);
    },
  );

  /**
   * POST /api/mock/rules
   * Create a new mock rule
   */
  fastify.post(
    '/rules',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const body = request.body as {
        endpoint: string;
        project: string;
        name: string;
        type: 'script' | 'template' | 'fixed' | 'proxy';
        matchRules?: Record<string, unknown>;
        response?: Record<string, unknown>;
        enabled?: boolean;
        priority?: number;
      };

      const rule = await mockService.create(body);
      return reply.status(201).send(rule);
    },
  );

  /**
   * PATCH /api/mock/rules/:ruleId
   * Update a mock rule
   */
  fastify.patch(
    '/rules/:ruleId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { ruleId } = request.params as { ruleId: string };
      const body = request.body as Record<string, unknown>;
      return mockService.update(ruleId, body);
    },
  );

  /**
   * DELETE /api/mock/rules/:ruleId
   * Delete a mock rule
   */
  fastify.delete(
    '/rules/:ruleId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const { ruleId } = request.params as { ruleId: string };
      await mockService.delete(ruleId);
      return reply.status(204).send();
    },
  );

  /**
   * GET /api/mock/logs
   * Get mock request logs (with filtering & pagination)
   */
  fastify.get(
    '/logs',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const {
        projectId,
        endpointId,
        matched,
        page = '1',
        limit = '50',
      } = request.query as {
        projectId?: string;
        endpointId?: string;
        matched?: string;
        page?: string;
        limit?: string;
      };

      if (!projectId) {
        throw new Error('projectId is required');
      }

      return logService.findByProject(projectId, {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        endpointId,
        matched: matched !== undefined ? matched === 'true' : undefined,
      });
    },
  );

  /**
   * GET /api/mock/logs/stats
   * Get mock request statistics
   */
  fastify.get(
    '/logs/stats',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.query as { projectId: string };
      if (!projectId) {
        throw new Error('projectId is required');
      }
      return logService.getStats(projectId);
    },
  );

  /**
   * ANY /api/mock/:projectId/*
   * Mock endpoint - serves mock responses
   * This is the actual mock server endpoint
   */
  fastify.all('/:projectId/*', async (request, reply) => {
    const startTime = Date.now();
    const { projectId } = request.params as { projectId: string };
    const path = '/' + ((request.params as any)['*'] || '');
    const method = request.method;
    let matched = false;
    let matchedRuleId: string | undefined;
    let responseStatusCode = 404;
    let responseBody: unknown;
    let responseHeaders: Record<string, string> | undefined;
    let matchFailReason: string | undefined;

    try {
      // Find matching endpoint
      const { ApiEndpointModel } = await import('../models/index.js');
      const endpoint = await ApiEndpointModel.findOne({
        project: projectId,
        method,
        path,
      });

      if (!endpoint) {
        responseStatusCode = 404;
        matchFailReason = 'Endpoint not found';
        responseBody = {
          statusCode: 404,
          code: 'MOCK_NOT_FOUND',
          message: `No mock found for ${method} ${path}`,
        };
      } else {
        // Find matching mock rule
        const rule = await mockService.findMatchingRule(endpoint._id.toString(), {
          headers: request.headers as Record<string, string>,
          query: request.query as Record<string, string>,
          body: request.body,
        });

        if (!rule) {
          responseStatusCode = 200;
          matchFailReason = 'No matching rule';
          responseBody = {
            _mock: true,
            message: 'No mock rule configured, returning default response',
            endpoint: endpoint.name,
          };
        } else {
          matched = true;
          matchedRuleId = rule._id.toString();

          // Apply delay if configured
          if (rule.response.delay > 0) {
            await new Promise((resolve) => setTimeout(resolve, rule.response.delay));
          }

          // Set custom headers
          if (rule.response.headers) {
            responseHeaders = rule.response.headers as Record<string, string>;
            for (const [key, value] of Object.entries(rule.response.headers)) {
              reply.header(key, value);
            }
          }

          responseStatusCode = rule.response.statusCode;
          responseBody = rule.response.body;
        }
      }
    } catch (err: any) {
      responseStatusCode = 500;
      matchFailReason = err.message || 'Internal error';
      responseBody = { error: 'Mock server error', message: err.message };
    }

    const responseTimeMs = Date.now() - startTime;

    // Log the request (fire and forget)
    logService.logRequest({
      projectId,
      endpointId: (await import('../models/index.js')).ApiEndpointModel.findOne({
        project: projectId,
        method,
        path,
      }).then((ep: any) => ep?._id.toString()) as Promise<string>,
      matchedRuleId,
      method,
      path,
      requestHeaders: request.headers as Record<string, string>,
      requestQuery: request.query as Record<string, string>,
      requestBody: request.body,
      clientIp: request.ip,
      responseStatusCode,
      responseHeaders,
      responseBody,
      responseTimeMs,
      matched,
      matchFailReason,
    }).catch((err: any) => {
      console.error('Failed to log mock request:', err);
    });

    return reply.status(responseStatusCode).send(responseBody);
  });
};

export default mockRoutes;
