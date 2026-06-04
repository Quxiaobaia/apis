/**
 * JWT authentication plugin for Fastify
 */
import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getConfig } from '../config/index.js';
import { UnauthorizedError } from '../utils/errors.js';

async function jwtPlugin(fastify: FastifyInstance) {
  const config = getConfig();

  // Register cookie plugin first (for refresh token)
  await fastify.register(cookie);

  // Register JWT plugin
  fastify.register(jwt, {
    secret: config.JWT_SECRET,
    sign: {
      expiresIn: config.JWT_EXPIRES_IN,
    },
    cookie: {
      cookieName: 'refreshToken',
      signed: false,
    },
  });

  // Decorate request with user info after verification
  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing or invalid authorization header');
      }
      await request.jwtVerify();
    } catch (err) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  });

  // Refresh token verification
  fastify.decorate(
    'verifyRefreshToken',
    async (request: FastifyRequest, _reply: FastifyReply) => {
      const refreshToken = request.cookies.refreshToken;
      if (!refreshToken) {
        throw new UnauthorizedError('Missing refresh token');
      }
      try {
        const decoded = fastify.jwt.verify<{ userId: string; type: string }>(refreshToken);
        if (decoded.type !== 'refresh') {
          throw new UnauthorizedError('Invalid token type');
        }
        request.user = { _id: decoded.userId } as any;
      } catch {
        throw new UnauthorizedError('Invalid or expired refresh token');
      }
    },
  );
}

export default fp(jwtPlugin, {
  name: 'jwt-auth',
});

// Type augmentation for Fastify
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    verifyRefreshToken: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}
