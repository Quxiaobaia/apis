/**
 * RequestHistory model - API debugging request/response history
 * Uses Typegoose for type-safe schema definition
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

export class FormDataField {
  @prop({ required: true, type: String })
  key!: string;

  @prop({ required: true, type: String })
  value!: string;

  @prop({ type: String, enum: ['text', 'file'], default: 'text' })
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

  @prop({ type: String, trim: true })
  collectionId?: string;

  // ── 请求信息 ──
  @prop({ required: true, type: String, enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'] })
  method!: string;

  @prop({ required: true, type: String, trim: true })
  url!: string;

  @prop({ type: String })
  path?: string;

  @prop({ type: () => Map, of: String, default: {} })
  headers!: Map<string, string>;

  @prop({ type: () => Map, of: String, default: {} })
  queryParams!: Map<string, string>;

  @prop({ type: String })
  body?: string;

  @prop({ type: String, enum: ['json', 'form-data', 'x-www-form-urlencoded', 'xml', 'raw', 'binary', null], default: null })
  bodyType?: string | null;

  @prop({ type: () => [FormDataField], default: [] })
  formData!: FormDataField[];

  // ── 响应信息 ──
  @prop({ type: Number })
  statusCode?: number;

  @prop({ type: () => Map, of: String, default: {} })
  responseHeaders!: Map<string, string>;

  @prop({ type: String })
  responseBody?: string;

  @prop({ type: Number })
  responseSize?: number;

  // ── 执行时间 ──
  @prop({ required: true, type: Date })
  startedAt!: Date;

  @prop({ type: Date })
  endedAt?: Date;

  @prop({ type: Number })
  duration?: number;

  // ── 错误 ──
  @prop({ type: String })
  error?: string;

  @prop({ type: String })
  errorCode?: string;

  // ── 环境 ──
  @prop({ ref: 'EnvironmentClass', type: () => Types.ObjectId })
  environmentId?: Types.ObjectId;

  @prop({ type: String })
  environmentName?: string;

  // ── 代理 ──
  @prop({ type: String })
  proxyUrl?: string;

  // ── 用户标记 ──
  @prop({ type: Boolean, default: false })
  isPinned!: boolean;

  @prop({ type: String, maxlength: 500 })
  note?: string;
}
