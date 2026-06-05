import { prop, modelOptions, Severity, index, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

// ---- Embedded sub-schemas ----

export class CheckResponseField {
  @prop({ required: true, type: () => String, default: 'code' })
  public name!: string;

  @prop({ required: true, type: () => String, default: '0' })
  public value!: string;

  @prop({ type: () => Boolean, default: false })
  public enable?: boolean;
}

export class CheckScript {
  @prop({ type: () => String, default: '' })
  public content?: string;

  @prop({ type: () => Boolean, default: false })
  public enable?: boolean;
}

/**
 * InterfaceCol (娴嬭瘯闆嗗悎妯″瀷)
 * 100% 瀵归綈 YApi server/models/interfaceCol.js
 *
 * 璇存槑锛? * - _id 浣跨敤鑷 Number锛堝榻?YApi锛? * - test_report: 娴嬭瘯鎶ュ憡 JSON 瀛楃涓? * - checkHttpCodeIs200: 鏄惁妫€鏌?HTTP 鐘舵€佺爜涓?200
 * - checkResponseSchema: 鏄惁鏍￠獙鍝嶅簲 Schema
 * - checkResponseField: 鍝嶅簲瀛楁鏍￠獙閰嶇疆 { name, value, enable }
 * - checkScript: 娴嬭瘯鑴氭湰 { content, enable }
 */
@plugin(autoIncrementPlugin, {
  model: 'interface_col',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@index({ project_id: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'interface_col',
    timestamps: false,
    _id: false,
  },
  options: { allowMixed: 0 },
})
export class InterfaceColClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => String, trim: true })
  public name!: string;

  @prop({ required: true, type: () => Number })
  public uid!: number;

  @prop({ required: true, type: () => Number })
  public project_id!: number;

  @prop({ type: () => String, default: '' })
  public desc?: string;

  @prop({ type: () => Number })
  public add_time?: number;

  @prop({ type: () => Number })
  public up_time?: number;

  @prop({ type: () => Number, default: 0 })
  public index?: number;

  @prop({ type: () => String, default: '{}' })
  public test_report?: string;

  @prop({ type: () => Boolean, default: false })
  public checkHttpCodeIs200?: boolean;

  @prop({ type: () => Boolean, default: false })
  public checkResponseSchema?: boolean;

  @prop({ type: () => CheckResponseField, default: null })
  public checkResponseField?: CheckResponseField | null;

  @prop({ type: () => CheckScript, default: null })
  public checkScript?: CheckScript | null;
}

export const InterfaceColModelName = 'InterfaceCol';
