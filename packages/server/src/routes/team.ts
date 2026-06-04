/**
 * Team routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TeamService } from '../services/team.service.js';
import { requireTeamRole } from '../services/rbac.service.js';

const teamRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const teamService = new TeamService();

  /**
   * POST /api/teams
   * Create a new team
   */
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const userId = (request.user as any).userId;
    const body = request.body as { name: string; description?: string; icon?: string };

    const team = await teamService.create(body, userId);
    return reply.status(201).send(team);
  });

  /**
   * GET /api/teams
   * List teams for current user
   */
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const userId = (request.user as any).userId;
    return teamService.findByUser(userId);
  });

  /**
   * GET /api/teams/:teamId
   * Get team details
   */
  fastify.get(
    '/:teamId',
    { preHandler: [fastify.authenticate, requireTeamRole('guest')] },
    async (request) => {
      const { teamId } = request.params as { teamId: string };
      return teamService.findById(teamId);
    },
  );

  /**
   * PATCH /api/teams/:teamId
   * Update team
   */
  fastify.patch(
    '/:teamId',
    { preHandler: [fastify.authenticate, requireTeamRole('admin')] },
    async (request) => {
      const { teamId } = request.params as { teamId: string };
      const body = request.body as { name?: string; description?: string; icon?: string };
      return teamService.update(teamId, body);
    },
  );

  /**
   * DELETE /api/teams/:teamId
   * Delete team (owner only)
   */
  fastify.delete(
    '/:teamId',
    { preHandler: [fastify.authenticate, requireTeamRole('owner')] },
    async (request, reply) => {
      const { teamId } = request.params as { teamId: string };
      await teamService.delete(teamId);
      return reply.status(204).send();
    },
  );

  /**
   * POST /api/teams/:teamId/members
   * Add a member to the team
   */
  fastify.post(
    '/:teamId/members',
    { preHandler: [fastify.authenticate, requireTeamRole('admin')] },
    async (request) => {
      const { teamId } = request.params as { teamId: string };
      const body = request.body as { userId: string; role: 'owner' | 'admin' | 'member' | 'guest' };
      return teamService.addMember(teamId, body.userId, body.role);
    },
  );

  /**
   * DELETE /api/teams/:teamId/members/:userId
   * Remove a member from the team
   */
  fastify.delete(
    '/:teamId/members/:userId',
    { preHandler: [fastify.authenticate, requireTeamRole('admin')] },
    async (request) => {
      const { teamId, userId } = request.params as { teamId: string; userId: string };
      return teamService.removeMember(teamId, userId);
    },
  );

  /**
   * PATCH /api/teams/:teamId/members/:userId/role
   * Update member role
   */
  fastify.patch(
    '/:teamId/members/:userId/role',
    { preHandler: [fastify.authenticate, requireTeamRole('owner')] },
    async (request) => {
      const { teamId, userId } = request.params as { teamId: string; userId: string };
      const body = request.body as { role: 'owner' | 'admin' | 'member' | 'guest' };
      return teamService.updateMemberRole(teamId, userId, body.role);
    },
  );
};

export default teamRoutes;
