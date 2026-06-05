/**
 * YApi 风格项目路由
 * 对齐 YApi server/router.js project 配置（19 个端点）
 */
import type { FastifyInstance } from 'fastify';
import { yapiProjectService } from '../../services/yapi-project.service';

export default async function yapiProjectRoutes(fastify: FastifyInstance) {
  const prefix = '/api/project';

  // POST /api/project/add — 添加项目
  fastify.post(`${prefix}/add`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.add(request, reply, request.yapiUser!),
  });

  // GET /api/project/list — 项目列表
  fastify.get(`${prefix}/list`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.list(request, reply),
  });

  // GET /api/project/get — 项目详情
  fastify.get(`${prefix}/get`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.get(request, reply),
  });

  // POST /api/project/up — 更新项目
  fastify.post(`${prefix}/up`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.up(request, reply, request.yapiUser!),
  });

  // POST /api/project/del — 删除项目
  fastify.post(`${prefix}/del`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.del(request, reply, request.yapiUser!),
  });

  // POST /api/project/upset — 更新图标/颜色
  fastify.post(`${prefix}/upset`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.upSet(request, reply),
  });

  // POST /api/project/add_member — 添加成员
  fastify.post(`${prefix}/add_member`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.addMember(request, reply),
  });

  // POST /api/project/del_member — 删除成员
  fastify.post(`${prefix}/del_member`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.delMember(request, reply),
  });

  // POST /api/project/change_member_role — 修改成员角色
  fastify.post(`${prefix}/change_member_role`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.changeMemberRole(request, reply),
  });

  // POST /api/project/change_member_email_notice — 修改邮件通知
  fastify.post(`${prefix}/change_member_email_notice`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.changeMemberEmailNotice(request, reply),
  });

  // GET /api/project/get_member_list — 获取成员列表
  fastify.get(`${prefix}/get_member_list`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.getMemberList(request, reply),
  });

  // GET /api/project/get_env — 获取环境变量
  fastify.get(`${prefix}/get_env`, async (request, reply) => yapiProjectService.getEnv(request, reply));

  // POST /api/project/up_env — 更新环境变量
  fastify.post(`${prefix}/up_env`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.upEnv(request, reply),
  });

  // POST /api/project/up_tag — 更新 tag
  fastify.post(`${prefix}/up_tag`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.upTag(request, reply),
  });

  // GET /api/project/token — 获取 token
  fastify.get(`${prefix}/token`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.token(request, reply, request.yapiUser!),
  });

  // GET /api/project/update_token — 更新 token
  fastify.get(`${prefix}/update_token`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.updateToken(request, reply),
  });

  // GET /api/project/check_project_name — 检查项目名
  fastify.get(`${prefix}/check_project_name`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.checkProjectName(request, reply),
  });

  // GET /api/project/search — 搜索项目
  fastify.get(`${prefix}/search`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.search(request, reply),
  });

  // POST /api/project/copy — 复制项目
  fastify.post(`${prefix}/copy`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => yapiProjectService.copy(request, reply, request.yapiUser!),
  });
}
