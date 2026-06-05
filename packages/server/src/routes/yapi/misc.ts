/**
 * YApi 风格剩余路由：Log / Follow / Open / Test
 */
import type { FastifyInstance } from 'fastify';
import { yapiLogService, yapiFollowService, yapiOpenService, yapiTestService } from '../../services/yapi-misc.service';

export async function yapiLogRoutes(fastify: FastifyInstance) {
  const prefix = '/api/log';
  const auth = { preHandler: fastify.yapiAuth };

  fastify.get(`${prefix}/list`, { ...auth, handler: (r, rp) => yapiLogService.list(r, rp) });
  fastify.post(`${prefix}/list_by_update`, { ...auth, handler: (r, rp) => yapiLogService.listByUpdate(r, rp) });
}

export async function yapiFollowRoutes(fastify: FastifyInstance) {
  const prefix = '/api/follow';
  const auth = { preHandler: fastify.yapiAuth };

  fastify.get(`${prefix}/list`, { ...auth, handler: (r, rp) => yapiFollowService.list(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/add`, { ...auth, handler: (r, rp) => yapiFollowService.add(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/del`, { ...auth, handler: (r, rp) => yapiFollowService.del(r, rp) });
}

export async function yapiOpenRoutes(fastify: FastifyInstance) {
  const prefix = '/api/open';

  fastify.get(`${prefix}/project_interface_data`, (r, rp) => yapiOpenService.projectInterfaceData(r, rp));
  fastify.get(`${prefix}/run_auto_test`, (r, rp) => yapiOpenService.runAutoTest(r, rp));
}

export async function yapiTestRoutes(fastify: FastifyInstance) {
  const prefix = '/api/test';
  const auth = { preHandler: fastify.yapiAuth };

  const methods = ['post', 'get', 'put', 'delete', 'head', 'options', 'patch'] as const;
  for (const m of methods) {
    fastify.register(async (instance) => {
      instance[m](`${prefix}/${m}`, { ...auth, handler: (r, rp) => yapiTestService.handleTest(m, r, rp) });
    });
  }
  // 文件上传测试
  fastify.post(`${prefix}/files/upload`, { ...auth, handler: (r, rp) => yapiTestService.handleTest('files/upload', r, rp) });
  fastify.post(`${prefix}/single/upload`, { ...auth, handler: (r, rp) => yapiTestService.handleTest('single/upload', r, rp) });
  fastify.post(`${prefix}/http/code`, { ...auth, handler: (r, rp) => yapiTestService.handleTest('http/code', r, rp) });
  fastify.post(`${prefix}/raw`, { ...auth, handler: (r, rp) => yapiTestService.handleTest('raw', r, rp) });
  fastify.get(`${prefix}/response`, { ...auth, handler: (r, rp) => yapiTestService.handleTest('response', r, rp) });
}
