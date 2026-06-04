/**
 * Project model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

// ---- YApi-style embedded schemas ----

export class ProjectEnvHeader {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ required: true, default: '' })
  value!: string;
}

export class ProjectEnvGlobal {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ required: true, default: '' })
  value!: string;
}

export class ProjectEnv {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  domain!: string;

  @prop({ type: () => [ProjectEnvHeader], default: [] })
  header!: ProjectEnvHeader[];

  @prop({ type: () => [ProjectEnvGlobal], default: [] })
  global!: ProjectEnvGlobal[];
}

export class ProjectTag {
  @prop({ required: true, default: '' })
  name!: string;

  @prop({ default: '' })
  desc!: string;
}

// ---- Permission & Settings (keep existing) ----

export class ProjectPermission {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  user!: Types.ObjectId;

  @prop({
    required: true,
    enum: ['owner', 'admin', 'editor', 'viewer'],
    default: 'editor',
  })
  role!: 'owner' | 'admin' | 'editor' | 'viewer';
}

export class ProjectAuth {
  @prop({
    required: true,
    enum: ['none', 'bearer', 'basic', 'apikey', 'oauth2'],
    default: 'none',
  })
  type!: 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth2';

  @prop({ type: Schema.Types.Mixed, default: {} })
  config!: Record<string, unknown>;
}

export class ProjectSettings {
  @prop({ default: '' })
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
  @prop({ required: true, trim: true, minlength: 1, maxlength: 100 })
  name!: string;

  @prop({ trim: true, maxlength: 1000 })
  description?: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'TeamClass' })
  team!: Types.ObjectId;

  @prop({ type: () => [Types.ObjectId], ref: 'UserClass', default: [] })
  members!: Types.Array<Types.ObjectId>;

  @prop({ type: () => [ProjectPermission], default: [] })
  permissions!: Types.Array<ProjectPermission>;

  @prop({ _id: false, type: () => ProjectSettings })
  settings!: ProjectSettings;

  @prop({ default: 'v1' })
  currentVersion!: string;

  @prop({ default: false })
  isArchived!: boolean;

  // ---- YApi-style fields ----

  @prop({ default: '' })
  basepath!: string;

  @prop({ type: () => [ProjectEnv], default: [] })
  env!: ProjectEnv[];

  @prop({ default: '' })
  preScript!: string;

  @prop({ default: '' })
  afterScript!: string;

  @prop({ default: '' })
  projectMockScript!: string;

  @prop({ default: false })
  isMockOpen!: boolean;

  @prop({ default: true })
  isJson5!: boolean;

  @prop({ type: () => [ProjectTag], default: [] })
  tag!: ProjectTag[];

  @prop({ default: true })
  switchNotice!: boolean;

  @prop({ default: false })
  strictMode!: boolean;

  @prop({ default: '' })
  icon!: string;

  @prop({ default: '' })
  color!: string;

  @prop({ default: '' })
  openApiToken!: string;
}
