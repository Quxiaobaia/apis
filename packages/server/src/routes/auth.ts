/**
 * Auth routes - Registration, Login, Token Refresh
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { AuthService } from '../services/auth.service.js';
import { registerSchema, loginSchema } from '../dto/auth.dto.js';
import { BadRequestError } from '../utils/errors.js';

const authRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const authService = new AuthService(fastify);

  /**
   * POST /api/auth/register
   * Register a new user
   */
  fastify.post(
    '/register',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: 60000, // 5 registrations per minute
        },
      },
    },
    async (request, reply) => {
      const parsed = registerSchema.safeParse(request.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten().fieldErrors;
        throw new BadRequestError('Validation failed', errors);
      }

      const { user, accessToken, refreshToken } = await authService.register(parsed.data);

      // Set refresh token as httpOnly cookie
      reply.setCookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/auth',
        maxAge: 7 * 24 * 60 * 60, // 7 days
      });

      return reply.status(201).send({
        accessToken,
        user: user.toJSON(),
      });
    },
  );

  /**
   * POST /api/auth/login
   * Login with email and password
   */
  fastify.post(
    '/login',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: 60000, // 10 login attempts per minute
        },
      },
    },
    async (request, reply) => {
      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten().fieldErrors;
        throw new BadRequestError('Validation failed', errors);
      }

      const { user, accessToken, refreshToken } = await authService.login(parsed.data);

      // Set refresh token as httpOnly cookie
      reply.setCookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/auth',
        maxAge: 7 * 24 * 60 * 60, // 7 days
      });

      return reply.status(200).send({
        accessToken,
        user: user.toJSON(),
      });
    },
  );

  /**
   * POST /api/auth/refresh
   * Refresh access token using refresh token from cookie
   */
  fastify.post('/refresh', {
    schema: {
      body: { type: 'object', additionalProperties: false },
    },
  }, async (request, reply) => {
    await fastify.verifyRefreshToken(request, reply);

    const userId = (request.user as any)._id || (request.user as any).userId;
    const { accessToken } = await authService.refreshAccessToken(userId);

    return reply.status(200).send({ accessToken });
  });

  /**
   * POST /api/auth/logout
   * Clear refresh token cookie
   */
  fastify.post('/logout', async (request, reply) => {
    reply.clearCookie('refreshToken', { path: '/api/auth' });
    return reply.status(200).send({ message: 'Logged out successfully' });
  });

  /**
   * GET /api/auth/me
   * Get current authenticated user
   */
  fastify.get('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    const userId = (request.user as any).userId;
    const { UserModel } = await import('../models/index.js');
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new BadRequestError('User not found');
    }
    return user.toJSON();
  });
};

export default authRoutes;
