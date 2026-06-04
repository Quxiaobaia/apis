/**
 * Socket.io plugin for Fastify
 */
import fp from 'fastify-plugin';
import { Server as SocketIOServer } from 'socket.io';
import type { FastifyInstance } from 'fastify';

async function socketPlugin(fastify: FastifyInstance) {
  const io = new SocketIOServer(fastify.server, {
    cors: {
      origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware for socket.io
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: missing token'));
    }
    try {
      const decoded = fastify.jwt.verify<{ userId: string }>(token);
      socket.data.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Authentication error: invalid token'));
    }
  });

  fastify.decorate('io', io);

  // Clean up on shutdown
  fastify.addHook('onClose', async () => {
    io.close();
    fastify.log.info('Socket.io server closed');
  });
}

export default fp(socketPlugin, {
  name: 'socket-io',
});

// Type augmentation
declare module 'fastify' {
  interface FastifyInstance {
    io: import('socket.io').Server;
  }
}
