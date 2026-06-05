/**
 * YApi 用户服务
 * 100% 对齐 YApi server/controllers/user.js 中的 CRUD 方法
 */
import jwt from 'jsonwebtoken';
import { UserModel, AvatarModel, GroupModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import { yapiTime, generatePassword, randStr, expireDate } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';

export class UserService {

  // ============================================================
  // 登录 / 注册 / 登出
  // ============================================================

  /**
   * 用户登录
   * 对齐 YApi user.js login()
   */
  async login(email: string, password: string) {
    email = (email || '').trim();
    if (!email) return { errcode: 400, errmsg: 'email不能为空', data: null };
    if (!password) return { errcode: 400, errmsg: '密码不能为空', data: null };

    const user = await UserModel.findOne({ email }).lean();
    if (!user) return { errcode: 404, errmsg: '该用户不存在', data: null };

    if (generatePassword(password, (user as any).passsalt) !== (user as any).password) {
      return { errcode: 405, errmsg: '密码错误', data: null };
    }

    return {
      errcode: 0,
      errmsg: 'logout success...',
      data: {
        username: user.username,
        role: user.role,
        uid: user._id,
        email: user.email,
        add_time: (user as any).add_time,
        up_time: (user as any).up_time,
        type: 'site',
        study: user.study,
        _passsalt: (user as any).passsalt,
      },
    };
  }

  /**
   * 生成登录 Cookie
   * 对齐 YApi base.js setLoginCookie()
   */
  setLoginCookie(reply: FastifyReply, uid: number, passsalt: string) {
    const token = jwt.sign({ uid }, passsalt, { expiresIn: '7 days' });
    const expires = expireDate(7);
    reply.setCookie('_yapi_token', token, { expires, httpOnly: true, path: '/' });
    reply.setCookie('_yapi_uid', String(uid), { expires, httpOnly: true, path: '/' });
  }

  /**
   * 用户注册
   * 对齐 YApi user.js reg()
   */
  async reg(email: string, password: string, username?: string) {
    if (!email) return { errcode: 400, errmsg: '邮箱不能为空', data: null };
    if (!password) return { errcode: 400, errmsg: '密码不能为空', data: null };

    const existing = await UserModel.findOne({ email });
    if (existing) return { errcode: 401, errmsg: '该email已经注册', data: null };

    const passsalt = randStr();
    const displayName = username || email.substring(0, email.indexOf('@'));

    const newUser = await UserModel.create({
      username: displayName,
      password: generatePassword(password, passsalt),
      email,
      passsalt,
      role: 'member',
      add_time: yapiTime(),
      up_time: yapiTime(),
      type: 'site',
      study: false,
    });

    await this.handlePrivateGroup(newUser._id as unknown as number);

    return {
      errcode: 0,
      errmsg: '成功！',
      data: {
        uid: newUser._id,
        email: newUser.email,
        username: newUser.username,
        add_time: (newUser as any).add_time,
        up_time: (newUser as any).up_time,
        role: 'member',
        type: 'site',
        study: false,
        _passsalt: passsalt,
      },
    };
  }

  /**
   * 获取登录状态
   * 对齐 YApi base.js getLoginStatus()
   */
  getStatus(currentUser: YApiAuthUser) {
    return resReturn({
      uid: currentUser.uid,
      username: currentUser.username,
      email: currentUser.email,
      role: currentUser.role,
      type: currentUser.type,
      study: currentUser.study,
    });
  }

  /**
   * 更新学习状态
   * 对齐 YApi user.js upStudy()
   */
  async upStudy(uid: number) {
    await UserModel.findByIdAndUpdate(uid, {
      up_time: yapiTime(),
      study: true,
    });
    return resReturn('ok');
  }

  /**
   * 修改密码
   * 对齐 YApi user.js changePassword()
   */
  async changePassword(uid: number, password: string, oldPassword?: string, currentUser?: YApiAuthUser) {
    if (!uid) return resReturn(null, 400, 'uid不能为空');
    if (!password) return resReturn(null, 400, '密码不能为空');

    const user = await UserModel.findById(uid).lean();
    if (!user) return resReturn(null, 404, '用户不存在');

    if (currentUser && currentUser.role !== 'admin' && currentUser.uid !== uid) {
      return resReturn(null, 402, '没有权限');
    }

    // 非 admin 或 admin 修改其他 admin 都需要旧密码
    if (!currentUser || currentUser.role !== 'admin' || (user as any).role === 'admin') {
      if (!oldPassword) return resReturn(null, 400, '旧密码不能为空');
      if (generatePassword(oldPassword, (user as any).passsalt) !== (user as any).password) {
        return resReturn(null, 402, '旧密码错误');
      }
    }

    const passsalt = randStr();
    await UserModel.findByIdAndUpdate(uid, {
      up_time: yapiTime(),
      password: generatePassword(password, passsalt),
      passsalt,
    });

    return resReturn('ok');
  }

  /**
   * 创建个人私有分组
   * 对齐 YApi user.js handlePrivateGroup()
   */
  async handlePrivateGroup(uid: number) {
    const existing = await GroupModel.findOne({ uid, type: 'private' });
    if (!existing) {
      await GroupModel.create({
        uid,
        group_name: 'User-' + uid,
        add_time: yapiTime(),
        up_time: yapiTime(),
        type: 'private',
      });
    }
  }

  // ============================================================
  // CRUD 方法
  // ============================================================

  /**
   * 用户列表（分页）
   * 对齐 YApi user.js list()
   */
  async list(request: FastifyRequest, reply: FastifyReply) {
    const page = parseInt((request.query as any).page || '1', 10);
    const limit = parseInt((request.query as any).limit || '10', 10);
    const total = await UserModel.countDocuments();
    const users = await UserModel.find()
      .select('-password -passsalt')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return reply.send(
      resReturn({
        count: total,
        total: Math.ceil(total / limit),
        list: users,
      }),
    );
  }

  /**
   * 查找用户
   * 对齐 YApi user.js findById()
   */
  async find(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const id = parseInt((request.query as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, 'uid不能为空'));

    if (currentUser.role !== 'admin' && id !== currentUser.uid) {
      return reply.send(resReturn(null, 401, '没有权限'));
    }

    const user = await UserModel.findById(id).select('-password -passsalt').lean();
    if (!user) return reply.send(resReturn(null, 402, '不存在的用户'));

    return reply.send(resReturn({
      uid: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      type: user.type,
      add_time: (user as any).add_time,
      up_time: (user as any).up_time,
    }));
  }

  /**
   * 更新用户
   * 对齐 YApi user.js update()
   */
  async update(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const body = request.body as any;
    const uid = parseInt(body.uid, 10);

    if (!uid) return reply.send(resReturn(null, 400, 'uid不能为空'));
    if (currentUser.role !== 'admin' && uid !== currentUser.uid) {
      return reply.send(resReturn(null, 401, '没有权限'));
    }

    const userData = await UserModel.findById(uid);
    if (!userData) return reply.send(resReturn(null, 400, 'uid不存在'));

    const updateData: Record<string, any> = { up_time: yapiTime() };

    if (body.username) updateData.username = body.username;
    if (body.email) {
      // 检查 email 是否重复
      const existing = await UserModel.findOne({ email: body.email });
      if (existing && existing._id.toString() !== uid.toString()) {
        return reply.send(resReturn(null, 401, '该email已经注册'));
      }
      updateData.email = body.email;
    }

    // 同步更新 group 和 project 中的成员信息
    if (updateData.username || updateData.email) {
      const member = {
        uid,
        username: updateData.username || userData.username,
        email: updateData.email || userData.email,
      };
      await GroupModel.updateMany(
        { 'members.uid': uid },
        { $set: { 'members.$.username': member.username, 'members.$.email': member.email } },
      ).catch(() => {});
      const { ProjectModel } = await import('../models');
      await ProjectModel.updateMany(
        { 'members.uid': uid },
        { $set: { 'members.$.username': member.username, 'members.$.email': member.email } },
      ).catch(() => {});
    }

    const result = await UserModel.findByIdAndUpdate(uid, updateData, { new: true });
    return reply.send(resReturn(result?.toJSON()));
  }

  /**
   * 删除用户
   * 对齐 YApi user.js del()
   */
  async del(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    if (currentUser.role !== 'admin') {
      return reply.send(resReturn(null, 402, 'Without permission.'));
    }

    const id = parseInt((request.body as any).id, 10);
    if (!id) return reply.send(resReturn(null, 400, 'uid不能为空'));
    if (id === currentUser.uid) return reply.send(resReturn(null, 403, '禁止删除管理员'));

    const user = await UserModel.findByIdAndDelete(id);
    if (!user) return reply.send(resReturn(null, 404, '用户不存在'));

    return reply.send(resReturn(user.toJSON()));
  }

  /**
   * 搜索用户
   * 对齐 YApi user.js search()
   */
  async search(request: FastifyRequest, reply: FastifyReply) {
    const q = (request.query as any).q || '';
    if (!q) return reply.send(resReturn(null, 400, 'No keyword.'));

    // 校验搜索关键词
    if (!/^[a-zA-Z0-9_\-\u4e00-\u9fa5@.]+$/.test(q)) {
      return reply.send(resReturn(null, 400, 'Bad query.'));
    }

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await UserModel.find({
      $or: [{ username: regex }, { email: regex }],
    })
      .select('_id username email role add_time up_time')
      .limit(20)
      .lean();

    const filtered = users.map((u) => ({
      uid: u._id,
      username: u.username,
      email: u.email,
      role: u.role,
      addTime: (u as any).add_time,
      upTime: (u as any).up_time,
    }));

    return reply.send(resReturn(filtered, 0, 'ok'));
  }

  /**
   * 获取用户所属的项目/分组
   * 对齐 YApi user.js project()
   */
  async project(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { ProjectModel } = await import('../models');

    let { id, type } = request.query as any;
    id = parseInt(id, 10) || currentUser.uid;
    type = type || 'project';

    const result: Record<string, any> = {};

    if (type === 'interface') {
      // 先查接口，获取 project_id
      const { ApiEndpointModel } = await import('../models');
      const iface = await ApiEndpointModel.findById(id).lean();
      if (!iface) return reply.send(resReturn(result, 422, '接口不存在'));
      result.interface = iface;
      type = 'project';
      id = (iface as any).project_id;
    }

    if (type === 'project') {
      const project = await ProjectModel.findById(id).lean();
      if (!project) return reply.send(resReturn(result, 422, '项目不存在'));
      result.project = project;
      type = 'group';
      id = (project as any).group_id;
    }

    if (type === 'group') {
      const group = await GroupModel.findById(id).lean();
      if (group) result.group = group;
    }

    return reply.send(resReturn(result));
  }

  /**
   * 获取用户头像
   * 对齐 YApi user.js avatar()
   */
  async avatar(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const uid = parseInt((request.query as any).uid, 10) || currentUser.uid;
    const avatar = await AvatarModel.findOne({ uid });

    if (avatar && (avatar as any).basecode) {
      reply.type((avatar as any).type || 'image/png');
      return reply.send(Buffer.from((avatar as any).basecode, 'base64'));
    }

    // 返回默认头像
    reply.type('image/png');
    return reply.send(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==', 'base64'));
  }

  /**
   * 上传/更新头像
   * 对齐 YApi user.js uploadAvatar()
   */
  async uploadAvatar(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const body = request.body as any;
    let basecode: string = body.basecode;

    if (!basecode) return reply.send(resReturn(null, 400, 'basecode不能为空'));

    const pngPrefix = 'data:image/png;base64,';
    const jpegPrefix = 'data:image/jpeg;base64,';
    let type: string;

    if (basecode.startsWith(pngPrefix)) {
      basecode = basecode.substring(pngPrefix.length);
      type = 'image/png';
    } else if (basecode.startsWith(jpegPrefix)) {
      basecode = basecode.substring(jpegPrefix.length);
      type = 'image/jpeg';
    } else {
      return reply.send(resReturn(null, 400, '仅支持jpeg和png格式的图片'));
    }

    // 估算图片大小（base64 约为原始大小的 3/4）
    const rawSize = (basecode.length * 3) / 4;
    if (rawSize > 200000) {
      return reply.send(resReturn(null, 400, '图片大小不能超过200kb'));
    }

    await AvatarModel.findOneAndUpdate(
      { uid: currentUser.uid },
      { uid: currentUser.uid, basecode, type },
      { upsert: true, new: true },
    );

    return reply.send(resReturn({ basecode, type }));
  }
}

/** 单例 */
export const userService = new UserService();
