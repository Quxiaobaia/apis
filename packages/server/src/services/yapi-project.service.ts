/**
 * YApi 项目服务
 * 对齐 YApi server/controllers/project.js（19 个端点）
 */
import { ProjectModel, GroupModel, UserModel, InterfaceColModel, InterfaceCatModel, ApiEndpointModel, TokenModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import { yapiTime, randStr } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import sha1 from 'sha1';

function handleBasepath(bp: string): string | false {
  if (!bp) return '';
  if (bp === '/') return '';
  if (bp[0] !== '/') bp = '/' + bp;
  if (bp[bp.length - 1] === '/') bp = bp.slice(0, -1);
  if (!/^\/[a-zA-Z0-9\-\/\._]+$/.test(bp)) return false;
  return bp;
}

export class YApiProjectService {

  /**
   * 添加项目
   * 对齐 YApi project.js add()
   */
  async add(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    if (!params.name) return reply.send(resReturn(null, 400, '项目名不能为空'));
    if (!params.group_id) return reply.send(resReturn(null, 400, '分组ID不能为空'));

    // 检查重名
    const existing = await ProjectModel.findOne({ name: params.name, group_id: params.group_id });
    if (existing) return reply.send(resReturn(null, 401, '已存在的项目名'));

    const bp = handleBasepath(params.basepath || '');
    if (bp === false) return reply.send(resReturn(null, 401, 'basepath格式有误'));

    const result = await ProjectModel.create({
      name: params.name,
      desc: params.desc || '',
      basepath: bp,
      project_type: params.project_type || 'private',
      uid: currentUser.uid,
      group_id: params.group_id,
      group_name: params.group_name || '',
      icon: params.icon || '',
      color: params.color || '',
      add_time: yapiTime(),
      up_time: yapiTime(),
      is_json5: false,
      env: [{ name: 'local', domain: 'http://127.0.0.1' }],
      yapi_members: [],
    });

    // 创建公共分类和测试集
    if (result._id) {
      await InterfaceColModel.create({
        name: '公共测试集',
        project_id: result._id,
        desc: '公共测试集',
        uid: currentUser.uid,
        add_time: yapiTime(),
        up_time: yapiTime(),
      }).catch(() => {});
      await InterfaceCatModel.create({
        name: '公共分类',
        project_id: result._id,
        desc: '公共分类',
        uid: currentUser.uid,
        add_time: yapiTime(),
        up_time: yapiTime(),
      }).catch(() => {});
    }

    // 非 admin 自动加入为 owner
    if (currentUser.role !== 'admin') {
      const user = await UserModel.findById(currentUser.uid).lean();
      if (user) {
        await ProjectModel.updateOne(
          { _id: result._id },
          { $push: { yapi_members: { uid: currentUser.uid, role: 'owner', username: user.username, email: user.email } } },
        );
      }
    }

    return reply.send(resReturn(result));
  }

  /**
   * 获取项目列表
   * 对齐 YApi project.js list()
   */
  async list(request: FastifyRequest, reply: FastifyReply) {
    const group_id = parseInt((request.query as any).group_id, 10);
    if (!group_id) return reply.send(resReturn(null, 400, 'group_id不能为空'));

    const projects = await ProjectModel.find({ group_id }).lean();
    return reply.send(resReturn({ list: projects }));
  }

  /**
   * 获取项目详情
   * 对齐 YApi project.js get()
   */
  async get(request: FastifyRequest, reply: FastifyReply) {
    const q = request.query as any;
    const id = parseInt(q.id || q.project_id, 10);
    if (!id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const project = await ProjectModel.findById(id).lean();
    if (!project) return reply.send(resReturn(null, 400, '不存在的项目'));

    // 获取分类列表
    const cats = await InterfaceCatModel.find({ project_id: id }).lean();
    (project as any).cat = cats;

    // 确保 env 至少有一个 local
    if ((project as any).env && (project as any).env.length === 0) {
      (project as any).env.push({ name: 'local', domain: 'http://127.0.0.1' });
    }

    return reply.send(resReturn(project));
  }

  /**
   * 更新项目
   * 对齐 YApi project.js up()
   */
  async up(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const id = parseInt(params.id, 10);
    if (!id) return reply.send(resReturn(null, 405, '项目id不能为空'));

    if (params.basepath) {
      const bp = handleBasepath(params.basepath);
      if (bp === false) return reply.send(resReturn(null, 401, 'basepath格式有误'));
      params.basepath = bp;
    }

    const updateData: Record<string, any> = { up_time: yapiTime() };
    if (params.name) updateData.name = params.name;
    if (params.basepath) updateData.basepath = params.basepath;
    if (params.desc !== undefined) updateData.desc = params.desc;
    if (params.pre_script) updateData.preScript = params.pre_script;
    if (params.after_script) updateData.afterScript = params.after_script;
    if (params.project_mock_script) updateData.projectMockScript = params.project_mock_script;
    if (params.group_id) updateData.group_id = params.group_id;
    if (params.group_name) updateData.group_name = params.group_name;

    const result = await ProjectModel.findByIdAndUpdate(id, updateData, { new: true });
    return reply.send(resReturn(result));
  }

  /**
   * 删除项目
   * 对齐 YApi project.js del()
   */
  async del(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const id = parseInt((request.body as any).id, 10);
    if (!id) return reply.send(resReturn(null, 405, '项目id不能为空'));

    // 清理关联数据
    await ApiEndpointModel.deleteMany({ project_id: id }).catch(() => {});
    await InterfaceColModel.deleteMany({ project_id: id }).catch(() => {});
    await InterfaceCatModel.deleteMany({ project_id: id }).catch(() => {});

    const result = await ProjectModel.findByIdAndDelete(id);
    return reply.send(resReturn(result));
  }

  /**
   * 更新图标/颜色
   * 对齐 YApi project.js upSet()
   */
  async upSet(request: FastifyRequest, reply: FastifyReply) {
    const { id, icon, color } = request.body as any;
    if (!id) return reply.send(resReturn(null, 405, '项目id不能为空'));

    const data: Record<string, any> = { up_time: yapiTime() };
    if (icon !== undefined) data.icon = icon;
    if (color !== undefined) data.color = color;

    const result = await ProjectModel.findByIdAndUpdate(id, data, { new: true });
    return reply.send(resReturn(result));
  }

  /**
   * 添加项目成员
   */
  async addMember(request: FastifyRequest, reply: FastifyReply) {
    const { id, member_uids, role } = request.body as any;
    if (!id) return reply.send(resReturn(null, 400, '项目id不能为空'));
    if (!member_uids?.length) return reply.send(resReturn(null, 400, '成员列表不能为空'));

    const memberRole = ['owner', 'dev', 'guest'].includes(role) ? role : 'dev';
    const addMembers: any[] = [];
    const existMembers: any[] = [];
    const noMembers: number[] = [];

    for (const uid of member_uids) {
      const project = await ProjectModel.findById(id);
      const isExist = (project as any)?.yapi_members?.some((m: any) => m.uid === uid);
      const user = await UserModel.findById(uid).lean();

      if (isExist) {
        existMembers.push({ uid, username: user?.username });
      } else if (!user) {
        noMembers.push(uid);
      } else {
        addMembers.push({ uid: user._id, role: memberRole, username: user.username, email: user.email });
      }
    }

    if (addMembers.length > 0) {
      await ProjectModel.updateOne(
        { _id: id },
        { $push: { yapi_members: { $each: addMembers } }, up_time: yapiTime() },
      );
    }

    return reply.send(resReturn({ add_members: addMembers, exist_members: existMembers, no_members: noMembers }));
  }

  /**
   * 删除项目成员
   */
  async delMember(request: FastifyRequest, reply: FastifyReply) {
    const { id, member_uid } = request.body as any;
    if (!id || !member_uid) return reply.send(resReturn(null, 400, '参数不完整'));

    await ProjectModel.updateOne(
      { _id: id },
      { $pull: { yapi_members: { uid: member_uid } }, up_time: yapiTime() },
    );
    return reply.send(resReturn('ok'));
  }

  /**
   * 修改成员角色
   */
  async changeMemberRole(request: FastifyRequest, reply: FastifyReply) {
    const { id, member_uid, role } = request.body as any;
    const newRole = ['owner', 'dev', 'guest'].includes(role) ? role : 'dev';

    await ProjectModel.updateOne(
      { _id: id, 'yapi_members.uid': member_uid },
      { $set: { 'yapi_members.$.role': newRole }, up_time: yapiTime() },
    );
    return reply.send(resReturn('ok'));
  }

  /**
   * 修改成员邮件通知
   */
  async changeMemberEmailNotice(request: FastifyRequest, reply: FastifyReply) {
    const { id, member_uid, notice } = request.body as any;

    await ProjectModel.updateOne(
      { _id: id, 'yapi_members.uid': member_uid },
      { $set: { 'yapi_members.$.email_notice': notice } },
    );
    return reply.send(resReturn('ok'));
  }

  /**
   * 获取成员列表
   */
  async getMemberList(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.params as any).id || (request.query as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const project = await ProjectModel.findById(id).lean();
    return reply.send(resReturn((project as any)?.yapi_members || []));
  }

  /**
   * 更新环境配置
   */
  async upEnv(request: FastifyRequest, reply: FastifyReply) {
    const { id, env } = request.body as any;
    if (!id) return reply.send(resReturn(null, 405, '项目id不能为空'));
    if (!Array.isArray(env)) return reply.send(resReturn(null, 405, 'env参数格式有误'));

    // 检查环境名重复
    const names = env.map((e: any) => e.name);
    if (new Set(names).size !== names.length) {
      return reply.send(resReturn(null, 405, '环境变量名重复'));
    }

    const result = await ProjectModel.findByIdAndUpdate(id, { env, up_time: yapiTime() }, { new: true });
    return reply.send(resReturn(result));
  }

  /**
   * 获取环境变量
   */
  async getEnv(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 405, '项目id不能为空'));

    const project = await ProjectModel.findById(project_id).lean();
    return reply.send(resReturn((project as any)?.env || []));
  }

  /**
   * 更新 tag
   */
  async upTag(request: FastifyRequest, reply: FastifyReply) {
    const { id, tag } = request.body as any;
    if (!id) return reply.send(resReturn(null, 405, '项目id不能为空'));
    if (!Array.isArray(tag)) return reply.send(resReturn(null, 405, 'tag参数格式有误'));

    const result = await ProjectModel.findByIdAndUpdate(id, { tag, up_time: yapiTime() }, { new: true });
    return reply.send(resReturn(result));
  }

  /**
   * 获取 token
   */
  async token(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    let tokenRecord = await TokenModel.findOne({ project_id }).lean();
    let token: string;

    if (!tokenRecord) {
      const passsalt = randStr();
      token = sha1(passsalt).substring(0, 20);
      await TokenModel.create({ project_id, token });
    } else {
      token = (tokenRecord as any).token;
    }

    return reply.send(resReturn(token));
  }

  /**
   * 更新 token
   */
  async updateToken(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const tokenRecord = await TokenModel.findOne({ project_id });
    if (!tokenRecord) return reply.send(resReturn(null, 402, '没有查到token信息'));

    const passsalt = randStr();
    const newToken = sha1(passsalt).substring(0, 20);
    await TokenModel.updateOne({ project_id }, { token: newToken });

    return reply.send(resReturn({ token: newToken }));
  }

  /**
   * 检查项目名是否重复
   */
  async checkProjectName(request: FastifyRequest, reply: FastifyReply) {
    const { name, group_id } = request.query as any;
    if (!name) return reply.send(resReturn(null, 401, '项目名不能为空'));

    const existing = await ProjectModel.findOne({ name, group_id });
    if (existing) return reply.send(resReturn(null, 401, '已存在的项目名'));

    return reply.send(resReturn({}));
  }

  /**
   * 搜索项目
   */
  async search(request: FastifyRequest, reply: FastifyReply) {
    const q = (request.query as any).q || '';
    if (!q) return reply.send(resReturn(null, 400, 'No keyword.'));

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const projectList = await ProjectModel.find({ name: regex })
      .select('_id name basepath uid env yapi_members group_id add_time up_time').lean();
    const groupList = await GroupModel.find({ group_name: regex })
      .select('_id uid group_name group_desc add_time up_time').lean();
    const interfaceList = await ApiEndpointModel.find({ title: regex })
      .select('_id uid title project_id add_time up_time').lean();

    const filtered = {
      project: projectList.map((p: any) => ({
        _id: p._id, name: p.name, basepath: p.basepath, uid: p.uid,
        env: p.env, members: p.yapi_members,
        groupId: p.group_id, addTime: p.add_time, upTime: p.up_time,
      })),
      group: groupList.map((g: any) => ({
        _id: g._id, uid: g.uid, groupName: g.group_name, groupDesc: g.group_desc,
        addTime: g.add_time, upTime: g.up_time,
      })),
      interface: interfaceList.map((i: any) => ({
        _id: i._id, uid: i.uid, title: i.title, projectId: i.project_id,
        addTime: i.add_time, upTime: i.up_time,
      })),
    };

    return reply.send(resReturn(filtered, 0, 'ok'));
  }

  /**
   * 复制项目
   */
  async copy(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    if (!params.name || !params.group_id) {
      return reply.send(resReturn(null, 400, '项目名和分组ID不能为空'));
    }

    const bp = handleBasepath(params.basepath || '');
    if (bp === false) return reply.send(resReturn(null, 401, 'basepath格式有误'));

    const result = await ProjectModel.create({
      name: params.name,
      desc: params.desc || '',
      basepath: bp,
      project_type: params.project_type || 'private',
      uid: currentUser.uid,
      group_id: params.group_id,
      group_name: params.group_name || '',
      icon: params.icon || '',
      color: params.color || '',
      add_time: yapiTime(),
      up_time: yapiTime(),
      env: params.env || [{ name: 'local', domain: 'http://127.0.0.1' }],
      yapi_members: [],
    });

    return reply.send(resReturn(result));
  }
}

export const yapiProjectService = new YApiProjectService();
