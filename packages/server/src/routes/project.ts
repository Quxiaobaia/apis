/**
 * Project routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ProjectService } from '../services/project.service.js';
import { requireProjectRole, requireTeamRole } from '../services/rbac.service.js';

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
};

export default projectRoutes;
