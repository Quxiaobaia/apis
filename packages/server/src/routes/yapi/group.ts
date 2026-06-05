/**
 * YApi 风格分组路由
 * 对齐 YApi server/router.js group 配置（10 个端点）
 */
import type { FastifyInstance } from 'fastify';
import { groupService } from '../../services/group.service';

export default async function yapiGroupRoutes(fastify: FastifyInstance) {
  const prefix = '/api/group';

  // GET /api/group/get_mygroup — 获取个人分组
  fastify.get(`${prefix}/get_mygroup`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.getMyGroup(request.yapiUser!, reply);
    },
  });

  // GET /api/group/list — 分组列表
  fastify.get(`${prefix}/list`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.list(request.yapiUser!, reply);
    },
  });

  // POST /api/group/add — 添加分组
  fastify.post(`${prefix}/add`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.add(request, reply, request.yapiUser!);
    },
  });

  // POST /api/group/up — 更新分组
  fastify.post(`${prefix}/up`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.up(request, reply, request.yapiUser!);
    },
  });

  // POST /api/group/del — 删除分组
  fastify.post(`${prefix}/del`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.del(request, reply, request.yapiUser!);
    },
  });

  // POST /api/group/add_member — 添加成员
  fastify.post(`${prefix}/add_member`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.addMember(request, reply, request.yapiUser!);
    },
  });

  // POST /api/group/change_member_role — 修改成员角色
  fastify.post(`${prefix}/change_member_role`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.changeMemberRole(request, reply, request.yapiUser!);
    },
  });

  // POST /api/group/del_member — 删除成员
  fastify.post(`${prefix}/del_member`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.delMember(request, reply, request.yapiUser!);
    },
  });

  // GET /api/group/get_member_list — 获取成员列表
  fastify.get(`${prefix}/get_member_list`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.getMemberList(request, reply);
    },
  });

  // GET /api/group/get — 获取单个分组
  fastify.get(`${prefix}/get`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return groupService.get(request, reply);
    },
  });
}
