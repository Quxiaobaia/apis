/**
 * User routes
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { UserModel } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';

const userRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  /**
   * GET /api/users/me
   * Get current user profile
   */
  fastify.get('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    const userId = (request.user as any).userId;
    const user = await UserModel.findById(userId);
    if (!user) throw new NotFoundError('User', userId);
    return user.toJSON();
  });

  /**
   * PATCH /api/users/me
   * Update current user profile
   */
  fastify.patch('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    const userId = (request.user as any).userId;
    const body = request.body as any;

    const updateData: Record<string, unknown> = {};
    if (body.username) updateData.username = body.username;
    if (body.avatar) updateData.avatar = body.avatar;
    if (body.locale) updateData.locale = body.locale;
    if (body.settings) updateData.settings = body.settings;

    const user = await UserModel.findByIdAndUpdate(userId, updateData, { new: true });
    if (!user) throw new NotFoundError('User', userId);
    return user.toJSON();
  });

  /**
   * GET /api/users/:userId
   * Get user public profile
   */
  fastify.get('/:userId', { preHandler: [fastify.authenticate] }, async (request) => {
    const { userId } = request.params as { userId: string };
    const user = await UserModel.findById(userId).select('username avatar');
    if (!user) throw new NotFoundError('User', userId);
    return user;
  });
};

export default userRoutes;
