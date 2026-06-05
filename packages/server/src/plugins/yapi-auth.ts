/**
 * YApi Cookie-based JWT 认证插件
 * 100% 对齐 YApi server/controllers/base.js + server/utils/commons.js
 *
 * 认证方式：
 * 1. Cookie 中的 _yapi_token + _yapi_uid（JWT 用 user.passsalt 签名）
 * 2. URL 参数 ?token= 的 Open API Token（AES-192 加密）
 * 3. 忽略列表中的路径直接放行（login/reg/logout/status/avatar/login_by_token/login_by_ldap）
 */
import fp from 'fastify-plugin';
import jwt from 'jsonwebtoken';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

// ============================================================
// 类型定义
// ============================================================

/** YApi 认证用户信息 */
export interface YApiAuthUser {
  uid: number;
  username: string;
  email: string;
  role: string;
  type: string;
  study: boolean;
  /** 是否为 Open API Token 认证 */
  isTokenAuth?: boolean;
}

// ============================================================
// 认证配置
// ============================================================

/** 忽略认证的路径列表（对齐 YApi base.js ignoreRouter） */
const IGNORE_ROUTES = [
  '/api/user/login',
  '/api/user/reg',
  '/api/user/logout',
  '/api/user/avatar',
  '/api/user/login_by_token',
  '/api/user/login_by_ldap',
];

/** Open API Token 允许的路径（对齐 YApi base.js openApiRouter） */
const OPEN_API_ROUTES = [
  '/api/open/run_auto_test',
  '/api/open/import_data',
  '/api/interface/add',
  '/api/interface/save',
  '/api/interface/up',
  '/api/interface/get',
  '/api/interface/list',
  '/api/interface/list_menu',
  '/api/interface/add_cat',
  '/api/interface/getCatMenu',
  '/api/interface/list_cat',
  '/api/project/get',
  '/api/plugin/export',
  '/api/project/up',
  '/api/plugin/exportSwagger',
];

// ============================================================
// 插件主逻辑
// ============================================================

async function yapiAuthPlugin(fastify: FastifyInstance) {
  // @fastify/cookie 已在 jwt 插件中注册，这里不再重复

  /**
   * YApi 认证 preHandler
   *
   * 在路由 preHandler 中使用，执行 YApi 的认证逻辑：
   * 1. 检查是否在忽略列表中 → 直接放行
   * 2. 尝试 Cookie 认证（_yapi_token + _yapi_uid）
   * 3. 尝试 Open API Token 认证（?token= 参数）
   * 4. 认证失败 → 返回 { errcode: 40011, errmsg: '请登录...' }
   */
  const yapiAuth = async (request: FastifyRequest, reply: FastifyReply) => {
    const path = request.routeOptions.url || request.url.split('?')[0];

    // 1. 检查忽略列表
    if (IGNORE_ROUTES.includes(path)) {
      return;
    }

    // 2. 尝试 Cookie 认证（对齐 YApi base.js checkLogin）
    const token = request.cookies._yapi_token;
    const uidStr = request.cookies._yapi_uid;

    if (token && uidStr) {
      const user = await verifyCookieAuth(fastify, token, uidStr);
      if (user) {
        request.yapiUser = user;
        return;
      }
    }

    // 3. 尝试 Open API Token 认证
    const params = { ...(request.query as any), ...(request.body as any) };
    const apiToken = params.token;

    if (
      apiToken &&
      typeof apiToken === 'string' &&
      (OPEN_API_ROUTES.indexOf(path) > -1 || path.indexOf('/api/open/') === 0)
    ) {
      const user = await verifyOpenApiToken(fastify, apiToken);
      if (user) {
        request.yapiUser = user;
        return;
      }
    }

    // 4. 认证失败
    return reply.status(200).send({
      errcode: 40011,
      errmsg: '请登录...',
      data: null,
    });
  };

  // 装饰到 fastify 实例上
  fastify.decorate('yapiAuth', yapiAuth);
  fastify.decorateRequest('yapiUser', undefined);

  /**
   * Cookie 认证验证函数
   * 对齐 YApi base.js checkLogin()
   */
  async function verifyCookieAuth(
    fastify: FastifyInstance,
    token: string,
    uidStr: string,
  ): Promise<YApiAuthUser | null> {
    try {
      const uid = parseInt(uidStr, 10);
      if (isNaN(uid)) return null;

      // 动态导入 UserModel（避免循环依赖）
      const { UserModel } = await import('../models');
      const user = await UserModel.findById(uid);

      if (!user) return null;

      // 用 user.passsalt 验证 JWT
      let decoded: any;
      try {
        decoded = jwt.verify(token, user.passsalt || '');
      } catch {
        return null;
      }

      // 验证 JWT 中的 uid 与 Cookie 中的 uid 一致
      if (decoded && decoded.uid == uid) {
        return {
          uid: user._id as unknown as number,
          username: user.username,
          email: user.email,
          role: user.role || 'member',
          type: user.type || 'site',
          study: user.study || false,
        };
      }

      return null;
    } catch (e) {
      fastify.log.error(e, 'Cookie auth error');
      return null;
    }
  }

  /**
   * Open API Token 验证
   * 对齐 YApi base.js init() 中的 Token 处理逻辑
   */
  async function verifyOpenApiToken(
    fastify: FastifyInstance,
    apiToken: string,
  ): Promise<YApiAuthUser | null> {
    try {
      const { parseToken: parseAesToken } = await import('../utils/yapi-token');
      const { TokenModel, ProjectModel, UserModel } = await import('../models');

      const OLD_TOKEN_UID = '999999';

      let projectToken: string;
      let tokenUid: string = OLD_TOKEN_UID;

      // 尝试解析新格式 Token（AES-192 加密）
      const parsed = parseAesToken(apiToken);
      if (parsed) {
        projectToken = parsed.projectToken;
        tokenUid = parsed.uid;
      } else {
        // 旧格式：Token 本身就是 projectToken
        projectToken = apiToken;
      }

      // 验证 projectToken 是否存在
      const tokenRecord = await TokenModel.findOne({ token: projectToken });
      if (!tokenRecord) {
        return null;
      }

      // 获取项目信息
      const projectData = await ProjectModel.findById(tokenRecord.project_id);
      if (!projectData) {
        return null;
      }

      // 获取用户信息
      let user: YApiAuthUser;

      if (tokenUid === OLD_TOKEN_UID) {
        // 旧格式 Token：使用 system 用户
        user = {
          uid: parseInt(OLD_TOKEN_UID, 10),
          role: 'member',
          username: 'system',
          email: '',
          type: 'site',
          study: false,
          isTokenAuth: true,
        };
      } else {
        // 新格式 Token：从数据库获取真实用户信息
        const userRecord = await UserModel.findById(parseInt(tokenUid, 10));
        if (!userRecord) return null;

        user = {
          uid: userRecord._id as unknown as number,
          username: userRecord.username,
          email: userRecord.email,
          role: userRecord.role || 'member',
          type: userRecord.type || 'site',
          study: userRecord.study || false,
          isTokenAuth: true,
        };
      }

      return user;
    } catch (e) {
      fastify.log.error(e, 'Open API token auth error');
      return null;
    }
  }
}

// ============================================================
// Fastify 类型扩展
// ============================================================

declare module 'fastify' {
  interface FastifyRequest {
    yapiUser?: YApiAuthUser;
  }
  interface FastifyInstance {
    yapiAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export default fp(yapiAuthPlugin, {
  name: 'yapi-auth',
  dependencies: [],
});
