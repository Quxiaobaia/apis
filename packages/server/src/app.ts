/**
 * Fastify application setup
 * Registers all plugins, decorators, and routes
 */
import Fastify from 'fastify';
import type { FastifyInstance, FastifyError } from 'fastify';
import { getConfig } from './config';
import { AppError } from './utils/errors';

// Plugins
import mongoosePlugin from './plugins/mongoose';
import yapiAuthPlugin from './plugins/yapi-auth';
import jwtPlugin from './plugins/jwt';
import corsPlugin from './plugins/cors';
import rateLimitPlugin from './plugins/rate-limit';
import uploadPlugin from './plugins/upload';
import socketPlugin from './plugins/socket';
import mockRoutePlugin from './plugins/mock-route';

// WebSocket namespaces
import { setupCollabNamespace, setupNotifyNamespace } from './ws';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import teamRoutes from './routes/team';
import projectRoutes from './routes/project';
import apiGroupRoutes from './routes/api-group';
import endpointRoutes from './routes/endpoint';
import schemaRoutes from './routes/schema';
import environmentRoutes from './routes/environment';
import mockRoutes from './routes/mock';
import versionRoutes from './routes/version';
import requestHistoryRoutes from './routes/request-history';
import globalVariableRoutes from './routes/global-variable';
import testSuiteRoutes from './routes/test-suite';
import docsExportRoutes from './routes/docs-export';
import dataImportRoutes from './routes/data-import';
import testCaseRoutes from './routes/test-case';
import logRoutes from './routes/log';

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
  fastify.setErrorHandler((error: FastifyError, request, reply) => {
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
  await fastify.register(yapiAuthPlugin);
  await fastify.register(corsPlugin);
  await fastify.register(rateLimitPlugin);
  await fastify.register(jwtPlugin);
  await fastify.register(uploadPlugin);
  await fastify.register(socketPlugin);
  await fastify.register(mockRoutePlugin);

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

  // ============================================================
  // YApi 风格路由（共存方案，与现有 REST 路由互不干扰）
  // ============================================================
  const {
    default: yapiUserRoutes,
  } = await import('./routes/yapi/user');
  const {
    default: yapiGroupRoutes,
  } = await import('./routes/yapi/group');
  const {
    default: yapiProjectRoutes,
  } = await import('./routes/yapi/project');
  const {
    default: yapiInterfaceRoutes,
  } = await import('./routes/yapi/interface');
  const {
    default: yapiColRoutes,
  } = await import('./routes/yapi/col');
  const {
    yapiLogRoutes, yapiFollowRoutes, yapiOpenRoutes, yapiTestRoutes,
  } = await import('./routes/yapi/misc');
  const {
    default: searchRoutes,
  } = await import('./routes/search');

  await fastify.register(yapiUserRoutes);
  await fastify.register(yapiGroupRoutes);
  await fastify.register(yapiProjectRoutes);
  await fastify.register(yapiInterfaceRoutes);
  await fastify.register(yapiColRoutes);
  await fastify.register(yapiLogRoutes);
  await fastify.register(yapiFollowRoutes);
  await fastify.register(yapiOpenRoutes);
  await fastify.register(yapiTestRoutes);
  await fastify.register(searchRoutes);

  // Setup WebSocket namespaces after socket.io plugin is registered
  fastify.ready().then(() => {
    setupCollabNamespace(fastify.io);
    setupNotifyNamespace(fastify.io);
    fastify.log.info('WebSocket namespaces initialized');
  });

  return fastify;
}
