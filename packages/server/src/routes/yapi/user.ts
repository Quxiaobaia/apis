/**
 * YApi 风格用户路由
 * 对齐 YApi server/router.js user 配置（16 个端点）
 *
 * 路径格式: /api/user/{action}
 * 参数格式: query (GET) / body (POST)
 * 认证: Cookie _yapi_token + _yapi_uid
 */
import type { FastifyInstance } from 'fastify';
import { userService } from '../../services/user.service';
import { resReturn } from '../../utils/yapi-response';

export default async function yapiUserRoutes(fastify: FastifyInstance) {
  // 所有路由统一前缀 /api/user
  const prefix = '/api/user';

  // POST /api/user/login — 登录（无需认证）
  fastify.post(`${prefix}/login`, async (request, reply) => {
    const { email, password } = request.body as any;
    const result = await userService.login(email, password);
    if (result.errcode === 0) {
      userService.setLoginCookie(reply, result.data.uid, result.data._passsalt);
      delete result.data._passsalt;
    }
    return reply.send(result);
  });

  // POST /api/user/reg — 注册（无需认证）
  fastify.post(`${prefix}/reg`, async (request, reply) => {
    const { email, password, username } = request.body as any;
    const result = await userService.reg(email, password, username);
    if (result.errcode === 0) {
      userService.setLoginCookie(reply, result.data.uid, result.data._passsalt);
      delete result.data._passsalt;
    }
    return reply.send(result);
  });

  // GET /api/user/list — 用户列表（需要认证）
  fastify.get(`${prefix}/list`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.list(request, reply);
    },
  });

  // GET /api/user/find — 查找用户（需要认证）
  fastify.get(`${prefix}/find`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.find(request, reply, request.yapiUser!);
    },
  });

  // POST /api/user/update — 更新用户（需要认证）
  fastify.post(`${prefix}/update`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.update(request, reply, request.yapiUser!);
    },
  });

  // POST /api/user/del — 删除用户（需要认证）
  fastify.post(`${prefix}/del`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.del(request, reply, request.yapiUser!);
    },
  });

  // GET /api/user/status — 登录状态（需要认证）
  fastify.get(`${prefix}/status`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return reply.send(userService.getStatus(request.yapiUser!));
    },
  });

  // GET /api/user/logout — 退出登录（无需认证）
  fastify.get(`${prefix}/logout`, async (request, reply) => {
    reply.clearCookie('_yapi_token', { path: '/' });
    reply.clearCookie('_yapi_uid', { path: '/' });
    return reply.send(resReturn('ok'));
  });

  // GET /api/user/up_study — 更新学习状态（需要认证）
  fastify.get(`${prefix}/up_study`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return reply.send(await userService.upStudy(request.yapiUser!.uid));
    },
  });

  // POST /api/user/change_password — 修改密码（需要认证）
  fastify.post(`${prefix}/change_password`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      const { uid, password, old_password } = request.body as any;
      return reply.send(
        await userService.changePassword(
          parseInt(uid, 10),
          password,
          old_password,
          request.yapiUser,
        ),
      );
    },
  });

  // GET /api/user/search — 搜索用户（需要认证）
  fastify.get(`${prefix}/search`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.search(request, reply);
    },
  });

  // GET /api/user/project — 获取用户项目/分组（需要认证）
  fastify.get(`${prefix}/project`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.project(request, reply, request.yapiUser!);
    },
  });

  // GET /api/user/avatar — 获取头像（无需认证）
  fastify.get(`${prefix}/avatar`, async (request, reply) => {
    // avatar 在忽略列表中，但这里我们需要 uid
    const uid = parseInt((request.query as any).uid, 10);
    if (!uid) return reply.send(resReturn(null, 400, 'uid不能为空'));
    const fakeUser = { uid, username: '', email: '', role: '', type: '', study: false };
    return userService.avatar(request, reply, fakeUser as any);
  });

  // POST /api/user/upload_avatar — 上传头像（需要认证）
  fastify.post(`${prefix}/upload_avatar`, {
    preHandler: fastify.yapiAuth,
    handler: async (request, reply) => {
      return userService.uploadAvatar(request, reply, request.yapiUser!);
    },
  });
}
