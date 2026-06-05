/**
 * User model using Typegoose
 */
import { prop, modelOptions, index, pre } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class EditorSettings {
  @prop({ default: 14, type: Number })
  fontSize!: number;

  @prop({ default: 2, type: Number })
  tabSize!: number;

  @prop({ default: 'default', type: String })
  keyMap!: 'default' | 'vim';
}

export class UserSettings {
  @prop({ default: 'system', type: String })
  theme!: 'light' | 'dark' | 'system';

  @prop({ type: () => Types.ObjectId })
  defaultProject?: Types.ObjectId;

  @prop({ type: EditorSettings, _id: false })
  editorSettings?: EditorSettings;
}

@index({ username: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'users',
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
  options: {
    allowMixed: 0,
  },
})
@pre<UserClass>('save', function () {
  if (this.isModified('email')) {
    this.email = this.email.toLowerCase();
  }
})
export class UserClass {
  @prop({ required: true, unique: true, lowercase: true, trim: true, type: String })
  email!: string;

  @prop({ required: true, type: String })
  password!: string;

  @prop({ required: true, trim: true, minlength: 2, maxlength: 50, type: String })
  username!: string;

  @prop({ type: String })
  avatar?: string;

  @prop({ default: 'zh-CN', type: String })
  locale!: string;

  @prop({ type: () => [Types.ObjectId], ref: 'UserClass', default: [] })
  teams!: Types.Array<Types.ObjectId>;

  @prop({ default: false, type: Boolean })
  isVerified!: boolean;

  @prop({ type: Date })
  lastLoginAt?: Date;

  @prop({ type: UserSettings, _id: false })
  settings?: UserSettings;

  // ---- YApi complementary fields ----
  @prop({ default: false, type: Boolean })
  study!: boolean; // 引导向导状态（false=未完成，true=已完成）

  @prop({ enum: ['admin', 'member'], default: 'member', type: String })
  role!: string; // 用户角色（admin/member），用于系统级权限

  @prop({ enum: ['site', 'github', 'wechat'], default: 'site', type: String })
  type!: string; // 注册来源

  @prop({ default: '', type: String })
  passsalt!: string; // 密码盐（兼容旧数据迁移）
}
