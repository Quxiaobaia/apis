/**
 * YApi 日志 + 关注 + Open API + 测试服务
 * 合并 4 个小 Controller
 */
import { LogModel, FollowModel, ApiEndpointModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import { yapiTime } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';

// ============================================================
// Log Service（2 端点）
// ============================================================
export class YApiLogService {
  async list(request: FastifyRequest, reply: FastifyReply) {
    const { typeid, type, page, limit } = request.query as any;
    const query: any = {};
    if (typeid) query.typeid = parseInt(typeid, 10);
    if (type) query.type = type;

    const p = parseInt(page || '1', 10);
    const l = parseInt(limit || '10', 10);
    const list = await LogModel.find(query).sort({ _id: -1 }).skip((p - 1) * l).limit(l).lean();
    const total = await LogModel.countDocuments(query);
    return reply.send(resReturn({ list, total }));
  }

  async listByUpdate(request: FastifyRequest, reply: FastifyReply) {
    const { typeid } = request.body as any;
    if (!typeid) return reply.send(resReturn(null, 400, 'typeid不能为空'));

    const list = await LogModel.find({ typeid }).sort({ _id: -1 }).lean();
    return reply.send(resReturn(list));
  }
}

// ============================================================
// Follow Service（3 端点）
// ============================================================
export class YApiFollowService {
  async list(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const list = await FollowModel.find({ uid: currentUser.uid }).lean();
    return reply.send(resReturn(list));
  }

  async add(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { projectid } = request.body as any;
    if (!projectid) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const result = await FollowModel.create({
      uid: currentUser.uid,
      projectid,
      project: { id: projectid },
      add_time: yapiTime(),
      up_time: yapiTime(),
    });
    return reply.send(resReturn(result));
  }

  async del(request: FastifyRequest, reply: FastifyReply) {
    const { projectid } = request.body as any;
    await FollowModel.findOneAndDelete({ projectid }).catch(() => {});
    return reply.send(resReturn('ok'));
  }
}

// ============================================================
// Open API Service（2 端点）
// ============================================================
export class YApiOpenService {
  async projectInterfaceData(request: FastifyRequest, reply: FastifyReply) {
    const { project_id } = request.query as any;
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const interfaces = await ApiEndpointModel.find({ project_id: parseInt(project_id, 10) }).lean();
    return reply.send(resReturn({ list: interfaces }));
  }

  async runAutoTest(request: FastifyRequest, reply: FastifyReply) {
    const { project_id, token } = request.query as any;
    return reply.send(resReturn({ msg: 'auto test not implemented yet', project_id, token }));
  }
}

// ============================================================
// Test Service（代理测试请求 12 端点）
// ============================================================
export class YApiTestService {
  async handleTest(method: string, request: FastifyRequest, reply: FastifyReply) {
    // 简单代理：返回请求信息用于调试
    return reply.send(resReturn({
      method,
      query: request.query,
      body: request.body,
      headers: request.headers,
      msg: 'test endpoint',
    }));
  }
}

export const yapiLogService = new YApiLogService();
export const yapiFollowService = new YApiFollowService();
export const yapiOpenService = new YApiOpenService();
export const yapiTestService = new YApiTestService();
