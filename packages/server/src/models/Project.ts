/**
 * Project model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

// ---- YApi-style embedded schemas ----

export class ProjectEnvHeader {
  @prop({ required: true, type: String, default: '' })
  name!: string;

  @prop({ required: true, type: String, default: '' })
  value!: string;
}

export class ProjectEnvGlobal {
  @prop({ required: true, type: String, default: '' })
  name!: string;

  @prop({ required: true, type: String, default: '' })
  value!: string;
}

export class ProjectEnv {
  @prop({ required: true, type: String, default: '' })
  name!: string;

  @prop({ type: String, default: '' })
  domain!: string;

  @prop({ type: () => [ProjectEnvHeader], default: [] })
  header!: ProjectEnvHeader[];

  @prop({ type: () => [ProjectEnvGlobal], default: [] })
  global!: ProjectEnvGlobal[];
}

export class ProjectTag {
  @prop({ required: true, type: String, default: '' })
  name!: string;

  @prop({ type: String, default: '' })
  desc!: string;
}

// ---- Permission & Settings (keep existing) ----

export class ProjectPermission {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  user!: Types.ObjectId;

  @prop({
    required: true,
    type: String,
    enum: ['owner', 'admin', 'editor', 'viewer'],
    default: 'editor',
  })
  role!: 'owner' | 'admin' | 'editor' | 'viewer';
}

export class ProjectAuth {
  @prop({
    required: true,
    type: String,
    enum: ['none', 'bearer', 'basic', 'apikey', 'oauth2'],
    default: 'none',
  })
  type!: 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth2';

  @prop({ type: Schema.Types.Mixed, default: {} })
  config!: Record<string, unknown>;
}

export class ProjectSettings {
  @prop({ type: String, default: '' })
  baseUrl!: string;

  @prop({ _id: false, type: () => ProjectAuth })
  auth!: ProjectAuth;
}

@index({ team: 1 })
@index({ 'permissions.user': 1 })
@modelOptions({
  schemaOptions: {
    collection: 'projects',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class ProjectClass {
  @prop({ required: true, type: String, trim: true, minlength: 1, maxlength: 100 })
  name!: string;

  @prop({ type: String, trim: true, maxlength: 1000 })
  description?: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'TeamClass' })
  team!: Types.ObjectId;

  @prop({ type: () => [Types.ObjectId], ref: 'UserClass', default: [] })
  members!: Types.Array<Types.ObjectId>;

  @prop({ type: () => [ProjectPermission], default: [] })
  permissions!: Types.Array<ProjectPermission>;

  @prop({ _id: false, type: () => ProjectSettings })
  settings!: ProjectSettings;

  @prop({ type: String, default: 'v1' })
  currentVersion!: string;

  @prop({ type: Boolean, default: false })
  isArchived!: boolean;

  // ---- YApi-style fields ----

  @prop({ type: Number })
  uid!: number; // 创建者用户 ID

  @prop({ type: Number })
  group_id?: number; // 分组 ID（YApi）

  @prop({ type: String, default: '' })
  group_name?: string; // 分组名称（YApi）

  @prop({ type: String, enum: ['private', 'public'], default: 'private' })
  project_type?: string;

  @prop({ type: Number })
  add_time?: number;

  @prop({ type: Number })
  up_time?: number;

  // YApi members 结构：[{ uid, role, username, email, email_notice }]
  @prop({ type: Schema.Types.Mixed, default: [] })
  yapi_members?: any[];

  @prop({ type: String, default: '' })
  basepath!: string;

  @prop({ type: () => [ProjectEnv], default: [] })
  env!: ProjectEnv[];

  @prop({ type: String, default: '' })
  preScript!: string;

  @prop({ type: String, default: '' })
  afterScript!: string;

  @prop({ type: String, default: '' })
  projectMockScript!: string;

  @prop({ type: Boolean, default: false })
  isMockOpen!: boolean;

  @prop({ type: Boolean, default: true })
  isJson5!: boolean;

  @prop({ type: () => [ProjectTag], default: [] })
  tag!: ProjectTag[];

  @prop({ type: Boolean, default: true })
  switchNotice!: boolean;

  @prop({ type: Boolean, default: false })
  strictMode!: boolean;

  @prop({ type: String, default: '' })
  icon!: string;

  @prop({ type: String, default: '' })
  color!: string;

  @prop({ type: String, default: '' })
  openApiToken!: string;
}
