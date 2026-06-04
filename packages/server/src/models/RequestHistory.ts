/**
 * RequestHistory model - API debugging request/response history
 * Uses Typegoose for type-safe schema definition
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class FormDataField {
  @prop({ required: true })
  key!: string;

  @prop({ required: true })
  value!: string;

  @prop({ enum: ['text', 'file'], default: 'text' })
  type!: 'text' | 'file';
}

@modelOptions({
  schemaOptions: { collection: 'request_histories', timestamps: true },
  options: { allowMixed: 0 },
})
@index({ userId: 1, startedAt: -1 })
@index({ userId: 1, endpointId: 1, startedAt: -1 })
@index({ userId: 1, projectId: 1, startedAt: -1 })
@index({ startedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }) // 90天 TTL
export class RequestHistoryClass {
  @prop({ ref: 'UserClass', required: true, index: true, type: () => Types.ObjectId })
  userId!: Types.ObjectId;

  @prop({ ref: 'ProjectClass', type: () => Types.ObjectId })
  projectId?: Types.ObjectId;

  @prop({ ref: 'ApiEndpointClass', type: () => Types.ObjectId })
  endpointId?: Types.ObjectId;

  @prop({ trim: true })
  collectionId?: string;

  // ── 请求信息 ──
  @prop({ required: true, enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'] })
  method!: string;

  @prop({ required: true, trim: true })
  url!: string;

  @prop()
  path?: string;

  @prop({ type: () => Map, of: String, default: {} })
  headers!: Map<string, string>;

  @prop({ type: () => Map, of: String, default: {} })
  queryParams!: Map<string, string>;

  @prop()
  body?: string;

  @prop({ enum: ['json', 'form-data', 'x-www-form-urlencoded', 'xml', 'raw', 'binary', null], default: null })
  bodyType?: string | null;

  @prop({ type: () => [FormDataField], default: [] })
  formData!: FormDataField[];

  // ── 响应信息 ──
  @prop()
  statusCode?: number;

  @prop({ type: () => Map, of: String, default: {} })
  responseHeaders!: Map<string, string>;

  @prop()
  responseBody?: string;

  @prop()
  responseSize?: number;

  // ── 执行时间 ──
  @prop({ required: true })
  startedAt!: Date;

  @prop()
  endedAt?: Date;

  @prop()
  duration?: number;

  // ── 错误 ──
  @prop()
  error?: string;

  @prop()
  errorCode?: string;

  // ── 环境 ──
  @prop({ ref: 'EnvironmentClass', type: () => Types.ObjectId })
  environmentId?: Types.ObjectId;

  @prop()
  environmentName?: string;

  // ── 代理 ──
  @prop()
  proxyUrl?: string;

  // ── 用户标记 ──
  @prop({ default: false })
  isPinned!: boolean;

  @prop({ maxlength: 500 })
  note?: string;
}
