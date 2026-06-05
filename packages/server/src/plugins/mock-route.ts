/**
 * Mock 路由插件
 * 注册 /mock/:projectId/* 通配路由
 *
 * 对齐 YApi mockServer.js 中间件 — 拦截所有 /mock/ 开头的请求
 */
import type { FastifyInstance } from 'fastify';
import { handleMockRequest } from '../utils/mock-server';

export default async function mockRoutePlugin(fastify: FastifyInstance) {
  // OPTIONS 预检请求的 CORS 处理
  fastify.options('/mock/*', async (request, reply) => {
    const origin = request.headers.origin || '*';
    reply.header('Access-Control-Allow-Origin', origin);
    reply.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, HEADER, PATCH, OPTIONS');
    reply.header('Access-Control-Allow-Headers', request.headers['access-control-request-headers'] || '*');
    reply.header('Access-Control-Allow-Credentials', 'true');
    reply.header('Access-Control-Max-Age', '1728000');
    reply.send('ok');
  });

  // Mock 通配路由 — 支持所有 HTTP 方法
  fastify.all('/mock/:projectId/*', handleMockRequest);

  // /mock/:projectId (无子路径)
  fastify.all('/mock/:projectId', handleMockRequest);
}
