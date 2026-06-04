/**
 * Project model using Typegoose
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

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
}
