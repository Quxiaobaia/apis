/**
 * Fastify application setup
 * Registers all plugins, decorators, and routes
 */
import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import { getConfig } from './config/index.js';
import { AppError } from './utils/errors.js';

// Plugins
import mongoosePlugin from './plugins/mongoose.js';
import jwtPlugin from './plugins/jwt.js';
import corsPlugin from './plugins/cors.js';
import rateLimitPlugin from './plugins/rate-limit.js';
import uploadPlugin from './plugins/upload.js';
import socketPlugin from './plugins/socket.js';

// WebSocket namespaces
import { setupCollabNamespace, setupNotifyNamespace } from './ws/index.js';

// Routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import teamRoutes from './routes/team.js';
import projectRoutes from './routes/project.js';
import apiGroupRoutes from './routes/api-group.js';
import endpointRoutes from './routes/endpoint.js';
import schemaRoutes from './routes/schema.js';
import environmentRoutes from './routes/environment.js';
import mockRoutes from './routes/mock.js';
import versionRoutes from './routes/version.js';
import requestHistoryRoutes from './routes/request-history.js';
import globalVariableRoutes from './routes/global-variable.js';
import testSuiteRoutes from './routes/test-suite.js';
import docsExportRoutes from './routes/docs-export.js';
import dataImportRoutes from './routes/data-import.js';
import testCaseRoutes from './routes/test-case.js';
import logRoutes from './routes/log.js';

export async function buildApp(): Promise<FastifyInstance> {
  const config = getConfig();

  const fastify = Fastify({
    logger: {
      level: config.NODE_ENV === 'production' ? 'info' : 'debug',
      transport:
        config.NODE_ENV !== 'production'
          ? {
              target: 'pino-pretty',
              options: {
                colorize: true,
                translateTime: 'HH:MM:ss Z',
                ignore: 'pid,hostname',
              },
            }
          : undefined,
    },
    ajv: {
      customOptions: {
        removeAdditional: 'all',
        useDefaults: true,
        coerceTypes: true,
      },
    },
  });

  // Global error handler
  fastify.setErrorHandler((error, request, reply) => {
    // Custom application errors
    if (error instanceof AppError) {
      reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        code: error.code,
        message: error.message,
        details: error.details,
      });
      return;
    }

    // Fastify native 4xx errors (validation, auth, content-type, etc.)
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        code: error.code || error.name || 'CLIENT_ERROR',
        message: error.message,
      });
      return;
    }

    // Internal server errors
    fastify.log.error({ err: error }, 'Unhandled error');
    reply.status(500).send({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message:
        config.NODE_ENV === 'production' ? 'Internal server error' : error.message,
    });
  });

  // Register plugins
  await fastify.register(mongoosePlugin);
  await fastify.register(corsPlugin);
  await fastify.register(rateLimitPlugin);
  await fastify.register(jwtPlugin);
  await fastify.register(uploadPlugin);
  await fastify.register(socketPlugin);

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Register API routes with prefix
  fastify.register(authRoutes, { prefix: '/api/auth' });
  fastify.register(userRoutes, { prefix: '/api/users' });
  fastify.register(teamRoutes, { prefix: '/api/teams' });
  fastify.register(projectRoutes, { prefix: '/api/projects' });
  fastify.register(apiGroupRoutes, { prefix: '/api/groups' });
  fastify.register(endpointRoutes, { prefix: '/api/endpoints' });
  fastify.register(schemaRoutes, { prefix: '/api/schemas' });
  fastify.register(environmentRoutes, { prefix: '/api/environments' });
  fastify.register(mockRoutes, { prefix: '/api/mock' });
  fastify.register(versionRoutes, { prefix: '/api/versions' });
  fastify.register(requestHistoryRoutes, { prefix: '/api/request-history' });
  fastify.register(globalVariableRoutes, { prefix: '/api/globals' });
  fastify.register(testSuiteRoutes, { prefix: '/api' });
  fastify.register(testCaseRoutes, { prefix: '/api/test-cases' });
  fastify.register(logRoutes, { prefix: '/api/logs' });
  fastify.register(docsExportRoutes, { prefix: '/api' });
  fastify.register(dataImportRoutes, { prefix: '/api' });

  // Setup WebSocket namespaces after socket.io plugin is registered
  fastify.ready().then(() => {
    setupCollabNamespace(fastify.io);
    setupNotifyNamespace(fastify.io);
    fastify.log.info('WebSocket namespaces initialized');
  });

  return fastify;
}
