/**
 * Project routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ProjectService } from '../services/project.service.js';
import { requireProjectRole, requireTeamRole } from '../services/rbac.service.js';
import { ProjectModel } from '../models/index.js';
import crypto from 'crypto';

const projectRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const projectService = new ProjectService();

  /**
   * POST /api/projects
   * Create a new project within a team
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireTeamRole('member')] },
    async (request, reply) => {
      const userId = (request.user as any).userId;
      const body = request.body as { name: string; description?: string; teamId: string };

      const project = await projectService.create({
        ...body,
        ownerId: userId,
      });
      return reply.status(201).send(project);
    },
  );

  /**
   * GET /api/projects
   * List projects for current user
   */
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const userId = (request.user as any).userId;
    return projectService.findByUser(userId);
  });

  /**
   * GET /api/projects/team/:teamId
   * List projects for a team
   */
  fastify.get(
    '/team/:teamId',
    { preHandler: [fastify.authenticate, requireTeamRole('guest')] },
    async (request) => {
      const { teamId } = request.params as { teamId: string };
      return projectService.findByTeam(teamId);
    },
  );

  /**
   * GET /api/projects/:projectId
   * Get project details
   */
  fastify.get(
    '/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return projectService.findById(projectId);
    },
  );

  /**
   * PATCH /api/projects/:projectId
   * Update project
   */
  fastify.patch(
    '/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const body = request.body as {
        name?: string;
        description?: string;
        settings?: Record<string, unknown>;
        isArchived?: boolean;
      };
      return projectService.update(projectId, body);
    },
  );

  /**
   * DELETE /api/projects/:projectId
   * Delete project (owner only)
   */
  fastify.delete(
    '/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('owner')] },
    async (request, reply) => {
      const { projectId } = request.params as { projectId: string };
      await projectService.delete(projectId);
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/projects/:projectId/members
   * Add a member to the project
   */
  fastify.post(
    '/:projectId/members',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const body = request.body as { userId: string; role: 'owner' | 'admin' | 'editor' | 'viewer' };
      return projectService.addMember(projectId, body.userId, body.role);
    },
  );

  /**
   * DELETE /api/projects/:projectId/members/:userId
   * Remove a member from the project
   */
  fastify.delete(
    '/:projectId/members/:userId',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { projectId, userId } = request.params as { projectId: string; userId: string };
      return projectService.removeMember(projectId, userId);
    },
  );

  // ---- YApi-style project endpoints ----

  /**
   * GET /api/projects/:projectId/env
   * Get project environment variables
   */
  fastify.get(
    '/:projectId/env',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const project = await ProjectModel.findById(projectId).select('env').lean();
      if (!project) throw new Error('Project not found');
      return (project as any).env || [];
    },
  );

  /**
   * POST /api/projects/:projectId/env
   * Update project environment variables
   */
  fastify.post(
    '/:projectId/env',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const body = request.body as Array<Record<string, unknown>>;
      await ProjectModel.findByIdAndUpdate(projectId, { env: body });
      return { success: true };
    },
  );

  /**
   * GET /api/projects/:projectId/tag
   * Get project tags
   */
  fastify.get(
    '/:projectId/tag',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const project = await ProjectModel.findById(projectId).select('tag').lean();
      if (!project) throw new Error('Project not found');
      return (project as any).tag || [];
    },
  );

  /**
   * POST /api/projects/:projectId/tag
   * Update project tags
   */
  fastify.post(
    '/:projectId/tag',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const body = request.body as Array<Record<string, unknown>>;
      await ProjectModel.findByIdAndUpdate(projectId, { tag: body });
      return { success: true };
    },
  );

  /**
   * GET /api/projects/:projectId/token
   * Get project OpenAPI token
   */
  fastify.get(
    '/:projectId/token',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const project = await ProjectModel.findById(projectId).select('openApiToken').lean();
      if (!project) throw new Error('Project not found');
      return { token: (project as any).openApiToken || '' };
    },
  );

  /**
   * POST /api/projects/:projectId/token/refresh
   * Refresh project OpenAPI token
   */
  fastify.post(
    '/:projectId/token/refresh',
    { preHandler: [fastify.authenticate, requireProjectRole('admin')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      const newToken = crypto.randomBytes(32).toString('hex');
      await ProjectModel.findByIdAndUpdate(projectId, { openApiToken: newToken });
      return { token: newToken };
    },
  );
};

export default projectRoutes;
