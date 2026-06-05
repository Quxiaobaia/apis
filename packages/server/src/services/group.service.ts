/**
 * YApi 分组服务
 * 对齐 YApi server/controllers/group.js
 */
import { GroupModel, UserModel, ProjectModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import { yapiTime } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';

const ROLE_NAME: Record<string, string> = {
  owner: '组长',
  dev: '开发者',
  guest: '访客',
};

export class GroupService {

  /**
   * 获取用户个人分组
   * 对齐 YApi group.js getMyGroup()
   */
  async getMyGroup(currentUser: YApiAuthUser, reply: FastifyReply) {
    let privateGroup = await GroupModel.findOne({ uid: currentUser.uid, type: 'private' }).lean();
    if (!privateGroup) {
      const created = await GroupModel.create({
        uid: currentUser.uid,
        group_name: 'User-' + currentUser.uid,
        add_time: yapiTime(),
        up_time: yapiTime(),
        type: 'private',
      });
      privateGroup = created.toObject();
    }
    return reply.send(resReturn(privateGroup));
  }

  /**
   * 获取分组列表
   * 对齐 YApi group.js list()
   */
  async list(currentUser: YApiAuthUser, reply: FastifyReply) {
    // 确保有个人空间
    let privateGroup = await GroupModel.findOne({ uid: currentUser.uid, type: 'private' }).lean();
    if (!privateGroup) {
      await GroupModel.create({
        uid: currentUser.uid,
        group_name: 'User-' + currentUser.uid,
        add_time: yapiTime(),
        up_time: yapiTime(),
        type: 'private',
      });
      privateGroup = (await GroupModel.findOne({ uid: currentUser.uid, type: 'private' }).lean())!;
    }

    const result: any[] = [];

    if (currentUser.role === 'admin') {
      // admin 看所有分组
      const groups = await GroupModel.find({ type: { $ne: 'private' } }).lean();
      result.push(...groups);
    } else {
      // 非admin: 查自己作为成员的分组
      const memberGroups = await GroupModel.find({
        'members.uid': currentUser.uid,
        type: { $ne: 'private' },
      }).lean();
      result.push(...memberGroups);

      // 再查通过项目关联的分组
      const groupIds = new Set(memberGroups.map((g) => g._id));
      const projectGroups = await ProjectModel.find({
        'members.uid': currentUser.uid,
      }).select('group_id').lean();
      const newGroupIds: number[] = [];
      for (const p of projectGroups) {
        const gid = (p as any).group_id;
        if (gid && !groupIds.has(gid) && !newGroupIds.includes(gid)) {
          newGroupIds.push(gid);
        }
      }
      if (newGroupIds.length > 0) {
        const newGroups = await GroupModel.find({ _id: { $in: newGroupIds } }).lean();
        result.push(...newGroups);
      }
    }

    // 个人空间放最前面
    if (privateGroup) {
      (privateGroup as any).group_name = '个人空间';
      (privateGroup as any).role = 'owner';
      result.unshift(privateGroup);
    }

    return reply.send(resReturn(result));
  }

  /**
   * 获取单个分组
   * 对齐 YApi group.js get()
   */
  async get(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.params as any).id || (request.query as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分组ID不能为空'));

    const group = await GroupModel.findById(id).lean();
    if (!group) return reply.send(resReturn(null, 404, '分组不存在'));

    if ((group as any).type === 'private') {
      (group as any).group_name = '个人空间';
    }

    return reply.send(resReturn(group));
  }

  /**
   * 添加分组
   * 对齐 YApi group.js add()
   */
  async add(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { group_name, group_desc, owner_uids } = request.body as any;
    if (!group_name) return reply.send(resReturn(null, 400, '分组名称不能为空'));

    // 检查重复
    const existing = await GroupModel.findOne({ group_name });
    if (existing) return reply.send(resReturn(null, 401, '项目分组名已存在'));

    // 构建成员列表
    const owners: any[] = [];
    const uids: number[] = owner_uids && owner_uids.length > 0 ? owner_uids : [currentUser.uid];

    for (const uid of uids) {
      const user = await UserModel.findById(uid).lean();
      if (user) {
        owners.push({
          _role: user.role,
          role: 'owner',
          uid: user._id,
          username: user.username,
          email: user.email,
        });
      }
    }

    const result = await GroupModel.create({
      group_name,
      group_desc: group_desc || '',
      uid: currentUser.uid,
      add_time: yapiTime(),
      up_time: yapiTime(),
      members: owners,
    });

    return reply.send(resReturn({
      _id: result._id,
      group_name: result.group_name,
      group_desc: result.group_desc,
      uid: result.uid,
      members: result.members,
      type: result.type,
    }));
  }

  /**
   * 更新分组
   * 对齐 YApi group.js up()
   */
  async up(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const body = request.body as any;
    const id = parseInt(body.id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分组ID不能为空'));

    const group = await GroupModel.findById(id);
    if (!group) return reply.send(resReturn(null, 404, '分组不存在'));

    // 权限检查：只有 owner 可以更新
    const isOwner = (group as any).members?.some(
      (m: any) => m.uid === currentUser.uid && m.role === 'owner',
    );
    if (currentUser.role !== 'admin' && !isOwner) {
      return reply.send(resReturn(null, 405, '没有权限'));
    }

    const updateData: Record<string, any> = { up_time: yapiTime() };
    if (body.group_name) updateData.group_name = body.group_name;
    if (body.group_desc !== undefined) updateData.group_desc = body.group_desc;
    if (body.custom_field1) updateData.custom_field1 = body.custom_field1;

    const result = await GroupModel.findByIdAndUpdate(id, updateData, { new: true });
    return reply.send(resReturn(result));
  }

  /**
   * 删除分组
   * 对齐 YApi group.js del()
   */
  async del(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    if (currentUser.role !== 'admin') {
      return reply.send(resReturn(null, 401, '没有权限'));
    }

    const id = parseInt((request.body as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分组ID不能为空'));

    // 删除分组下的项目及关联数据
    const projects = await ProjectModel.find({ group_id: id }).lean();
    if (projects.length > 0) {
      const projectIds = projects.map((p) => p._id);
      await ProjectModel.deleteMany({ group_id: id });
      // 同时清理接口、测试集合等
      const { ApiEndpointModel, InterfaceColModel, InterfaceCaseModel } = await import('../models');
      await ApiEndpointModel.deleteMany({ project_id: { $in: projectIds } }).catch(() => {});
      await InterfaceColModel.deleteMany({ project_id: { $in: projectIds } }).catch(() => {});
      await InterfaceCaseModel.deleteMany({ project_id: { $in: projectIds } }).catch(() => {});
    }

    const result = await GroupModel.findByIdAndDelete(id);
    return reply.send(resReturn(result));
  }

  /**
   * 添加分组成员
   * 对齐 YApi group.js addMember()
   */
  async addMember(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { id, member_uids, role } = request.body as any;
    const gid = parseInt(id, 10);
    if (!gid) return reply.send(resReturn(null, 400, '分组ID不能为空'));
    if (!member_uids || !member_uids.length) return reply.send(resReturn(null, 400, '成员列表不能为空'));

    const memberRole = ['owner', 'dev', 'guest'].includes(role) ? role : 'dev';
    const addMembers: any[] = [];
    const existMembers: any[] = [];
    const noMembers: number[] = [];

    for (const uid of member_uids) {
      const group = await GroupModel.findById(gid);
      const isExist = (group as any)?.members?.some((m: any) => m.uid === uid);

      const user = await UserModel.findById(uid).lean();
      if (isExist) {
        existMembers.push({ uid, username: user?.username });
      } else if (!user) {
        noMembers.push(uid);
      } else if (user.role !== 'admin') {
        addMembers.push({
          role: memberRole,
          uid: user._id,
          username: user.username,
          email: user.email,
        });
      }
    }

    // 批量添加新成员
    if (addMembers.length > 0) {
      await GroupModel.updateOne(
        { _id: gid },
        { $push: { members: { $each: addMembers } }, up_time: yapiTime() },
      );
    }

    return reply.send(resReturn({ add_members: addMembers, exist_members: existMembers, no_members: noMembers }));
  }

  /**
   * 修改分组成员角色
   * 对齐 YApi group.js changeMemberRole()
   */
  async changeMemberRole(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { id, member_uid, role } = request.body as any;
    const gid = parseInt(id, 10);
    if (!gid || !member_uid) return reply.send(resReturn(null, 400, '参数不完整'));

    const group = await GroupModel.findById(gid);
    if (!group) return reply.send(resReturn(null, 400, '分组不存在'));

    const isOwner = (group as any).members?.some(
      (m: any) => m.uid === currentUser.uid && m.role === 'owner',
    );
    if (currentUser.role !== 'admin' && !isOwner) {
      return reply.send(resReturn(null, 405, '没有权限'));
    }

    const newRole = ['owner', 'dev', 'guest'].includes(role) ? role : 'dev';

    await GroupModel.updateOne(
      { _id: gid, 'members.uid': member_uid },
      { $set: { 'members.$.role': newRole }, up_time: yapiTime() },
    );

    return reply.send(resReturn('ok'));
  }

  /**
   * 获取分组成员列表
   * 对齐 YApi group.js getMemberList()
   */
  async getMemberList(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.params as any).id || (request.query as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, '分组ID不能为空'));

    const group = await GroupModel.findById(id).lean();
    if (!group) return reply.send(resReturn(null, 404, '分组不存在'));

    return reply.send(resReturn((group as any).members || []));
  }

  /**
   * 删除分组成员
   * 对齐 YApi group.js delMember()
   */
  async delMember(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { id, member_uid } = request.body as any;
    const gid = parseInt(id, 10);
    if (!gid || !member_uid) return reply.send(resReturn(null, 400, '参数不完整'));

    const group = await GroupModel.findById(gid);
    if (!group) return reply.send(resReturn(null, 400, '分组不存在'));

    const isExist = (group as any).members?.some((m: any) => m.uid === member_uid);
    if (!isExist) return reply.send(resReturn(null, 400, '分组成员不存在'));

    const isOwner = (group as any).members?.some(
      (m: any) => m.uid === currentUser.uid && m.role === 'owner',
    );
    if (currentUser.role !== 'admin' && !isOwner) {
      return reply.send(resReturn(null, 405, '没有权限'));
    }

    await GroupModel.updateOne(
      { _id: gid },
      { $pull: { members: { uid: member_uid } }, up_time: yapiTime() },
    );

    return reply.send(resReturn('ok'));
  }
}

export const groupService = new GroupService();
