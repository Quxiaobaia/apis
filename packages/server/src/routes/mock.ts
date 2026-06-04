/**
 * Mock routes - Mock rule CRUD and mock endpoint
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { MockService } from '../services/mock.service.js';
import { requireProjectRole } from '../services/rbac.service.js';

const mockRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const mockService = new MockService();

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
   * ANY /api/mock/:projectId/*
   * Mock endpoint - serves mock responses
   * This is the actual mock server endpoint
   */
  fastify.all('/:projectId/*', async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const path = '/' + ((request.params as any)['*'] || '');
    const method = request.method;

    // Find matching endpoint
    const { ApiEndpointModel } = await import('../models/index.js');
    const endpoint = await ApiEndpointModel.findOne({
      project: projectId,
      method,
      path,
    });

    if (!endpoint) {
      return reply.status(404).send({
        statusCode: 404,
        code: 'MOCK_NOT_FOUND',
        message: `No mock found for ${method} ${path}`,
      });
    }

    // Find matching mock rule
    const rule = await mockService.findMatchingRule(endpoint._id.toString(), {
      headers: request.headers as Record<string, string>,
      query: request.query as Record<string, string>,
      body: request.body,
    });

    if (!rule) {
      // Return a default mock response based on the endpoint's response schema
      return reply.status(200).send({
        _mock: true,
        message: 'No mock rule configured, returning default response',
        endpoint: endpoint.name,
      });
    }

    // Apply delay if configured
    if (rule.response.delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, rule.response.delay));
    }

    // Set custom headers
    if (rule.response.headers) {
      for (const [key, value] of Object.entries(rule.response.headers)) {
        reply.header(key, value);
      }
    }

    return reply.status(rule.response.statusCode).send(rule.response.body);
  });
};

export default mockRoutes;
