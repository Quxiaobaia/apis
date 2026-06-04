/**
 * MockRequestLog model - 记录 Mock 请求日志
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types } from 'mongoose';

@index({ project: 1, createdAt: -1 })
@index({ endpoint: 1, createdAt: -1 })
@modelOptions({
  schemaOptions: {
    collection: 'mock_request_logs',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class MockRequestLogClass {
  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  project!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiEndpointClass' })
  endpoint!: Types.ObjectId;

  @prop({ type: () => Types.ObjectId, ref: 'MockRuleClass' })
  matchedRule?: Types.ObjectId;

  @prop({ required: true, type: String })
  method!: string;

  @prop({ required: true, type: String })
  path!: string;

  @prop({ type: Object })
  requestHeaders?: Record<string, string>;

  @prop({ type: Object })
  requestQuery?: Record<string, string>;

  @prop({ type: Object })
  requestBody?: unknown;

  @prop({ type: String })
  clientIp?: string;

  @prop({ type: Object })
  responseHeaders?: Record<string, string>;

  @prop({ required: true, type: Number })
  responseStatusCode!: number;

  @prop({ type: Object })
  responseBody?: unknown;

  @prop({ default: 0, type: Number })
  responseTimeMs!: number;

  @prop({ default: false, type: Boolean })
  matched!: boolean;

  @prop({ type: String })
  matchFailReason?: string;
}
