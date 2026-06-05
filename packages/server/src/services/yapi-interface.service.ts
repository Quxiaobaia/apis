/**
 * YApi 接口 + 分类服务
 * 对齐 YApi server/controllers/interface.js
 * 包含接口 CRUD 和分类 CRUD（共 18 个端点）
 */
import { ApiEndpointModel, InterfaceCatModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import { yapiTime } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';

export class YApiInterfaceService {

  // ============================================================
  // 接口 CRUD
  // ============================================================

  async add(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    if (!params.title) return reply.send(resReturn(null, 400, '接口名称不能为空'));
    if (!params.project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));
    if (!params.catid) return reply.send(resReturn(null, 400, '分类id不能为空'));

    const data = {
      title: params.title,
      path: params.path || '',
      method: params.method || 'get',
      project_id: params.project_id,
      catid: params.catid,
      uid: currentUser.uid,
      req_params: params.req_params || [],
      req_query: params.req_query || [],
      req_body_type: params.req_body_type || 'json',
      req_body_other: params.req_body_other || '',
      req_body_form: params.req_body_form || [],
      res_body_type: params.res_body_type || 'json',
      res_body: params.res_body || '',
      res_body_is_json_schema: params.res_body_is_json_schema || false,
      status: params.status || 'undone',
      desc: params.desc || '',
      markdown: params.markdown || '',
      type: params.type || 'static',
      is_proxy: params.is_proxy || false,
      req_headers: params.req_headers || [],
      res_headers: params.res_headers || [],
      pre_script: params.pre_script || '',
      after_script: params.after_script || '',
      add_time: yapiTime(),
      up_time: yapiTime(),
    };

    const result = await ApiEndpointModel.create(data);
    return reply.send(resReturn(result));
  }

  async list(request: FastifyRequest, reply: FastifyReply) {
    const { project_id, page, limit } = request.query as any;
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const query: any = { project_id: parseInt(project_id, 10) };
    if (page && limit) {
      const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
      const list = await ApiEndpointModel.find(query).skip(skip).limit(parseInt(limit, 10)).lean();
      const total = await ApiEndpointModel.countDocuments(query);
      return reply.send(resReturn({ list, total }));
    }

    const list = await ApiEndpointModel.find(query).lean();
    return reply.send(resReturn(list));
  }

  async get(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.query as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '接口id不能为空'));

    const result = await ApiEndpointModel.findById(id).lean();
    if (!result) return reply.send(resReturn(null, 400, '不存在的接口'));

    return reply.send(resReturn(result));
  }

  async up(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const id = parseInt(params.id, 10);
    if (!id) return reply.send(resReturn(null, 400, '接口id不能为空'));

    const updateData: Record<string, any> = { up_time: yapiTime(), uid: currentUser.uid };
    const allowedFields = [
      'title', 'path', 'method', 'catid', 'status', 'desc', 'markdown',
      'req_params', 'req_query', 'req_body_type', 'req_body_other', 'req_body_form',
      'res_body_type', 'res_body', 'res_body_is_json_schema',
      'req_headers', 'res_headers', 'pre_script', 'after_script',
      'type', 'is_proxy',
    ];

    for (const field of allowedFields) {
      if (params[field] !== undefined) updateData[field] = params[field];
    }

    const result = await ApiEndpointModel.findByIdAndUpdate(id, updateData, { new: true });
    return reply.send(resReturn(result));
  }

  async del(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.body as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '接口id不能为空'));

    await ApiEndpointModel.findByIdAndDelete(id);
    return reply.send(resReturn('ok'));
  }

  async save(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const id = parseInt(params.id, 10);

    if (id) {
      return this.up(request, reply, currentUser);
    }
    return this.add(request, reply, currentUser);
  }

  async listByCat(request: FastifyRequest, reply: FastifyReply) {
    const catid = parseInt((request.query as any).catid, 10);
    if (!catid) return reply.send(resReturn(null, 400, '分类id不能为空'));

    const list = await ApiEndpointModel.find({ catid }).sort({ _id: 1 }).lean();
    return reply.send(resReturn(list));
  }

  async listMenu(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const list = await ApiEndpointModel.find({ project_id }).lean();
    return reply.send(resReturn(list));
  }

  async listOpen(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const list = await ApiEndpointModel.find({ project_id, type: 'static' }).lean();
    return reply.send(resReturn(list));
  }

  async upIndex(request: FastifyRequest, reply: FastifyReply) {
    const { id, index } = request.body as any;
    await ApiEndpointModel.findByIdAndUpdate(id, { index: parseInt(index, 10) });
    return reply.send(resReturn('ok'));
  }

  async schema2json(request: FastifyRequest, reply: FastifyReply) {
    // 简单透传 schema -> json 转换
    const { schema } = request.body as any;
    if (!schema) return reply.send(resReturn(null, 400, 'schema不能为空'));
    return reply.send(resReturn({ json: schema }));
  }

  async getCustomField(request: FastifyRequest, reply: FastifyReply) {
    return reply.send(resReturn([]));
  }

  // ============================================================
  // 分类 CRUD
  // ============================================================

  async addCat(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    if (!params.name) return reply.send(resReturn(null, 400, '分类名称不能为空'));
    if (!params.project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const result = await InterfaceCatModel.create({
      name: params.name,
      project_id: params.project_id,
      desc: params.desc || '',
      uid: currentUser.uid,
      add_time: yapiTime(),
      up_time: yapiTime(),
    });
    return reply.send(resReturn(result));
  }

  async upCat(request: FastifyRequest, reply: FastifyReply) {
    const params = request.body as any;
    const id = parseInt(params.id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分类id不能为空'));

    const updateData: Record<string, any> = { up_time: yapiTime() };
    if (params.name) updateData.name = params.name;
    if (params.desc !== undefined) updateData.desc = params.desc;

    const result = await InterfaceCatModel.findByIdAndUpdate(id, updateData, { new: true });
    return reply.send(resReturn(result));
  }

  async delCat(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.body as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分类id不能为空'));

    // 删除分类下所有接口
    await ApiEndpointModel.deleteMany({ catid: id }).catch(() => {});
    await InterfaceCatModel.findByIdAndDelete(id);
    return reply.send(resReturn('ok'));
  }

  async getCatMenu(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const cats = await InterfaceCatModel.find({ project_id }).lean();
    return reply.send(resReturn(cats));
  }

  async upCatIndex(request: FastifyRequest, reply: FastifyReply) {
    const { id, index } = request.body as any;
    await InterfaceCatModel.findByIdAndUpdate(id, { index: parseInt(index, 10) });
    return reply.send(resReturn('ok'));
  }
}

export const yapiInterfaceService = new YApiInterfaceService();
