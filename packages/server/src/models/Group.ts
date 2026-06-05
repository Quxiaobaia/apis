import { prop, modelOptions, Severity, index, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

/**
 * GroupMember (鍒嗙粍鎴愬憳锛屽唴宓屽湪 Group.members 涓?
 * 瀵归綈 YApi group.js members 鏁扮粍鍏冪礌缁撴瀯
 */
export class GroupMember {
  @prop({ required: true, type: () => Number })
  public uid!: number;

  @prop({ type: () => String, enum: ['owner', 'dev'], default: 'dev' })
  public role?: string;

  @prop({ type: () => String, default: '' })
  public username?: string;

  @prop({ type: () => String, default: '' })
  public email?: string;
}

/**
 * CustomField (鑷畾涔夊瓧娈甸厤缃紝瀵归綈 YApi group.js custom_field1)
 */
export class CustomField {
  @prop({ type: () => String, default: '' })
  public name!: string;

  @prop({ type: () => Boolean, default: false })
  public enable!: boolean;
}

/**
 * Group (鍒嗙粍/鍥㈤槦妯″瀷)
 * 100% 瀵归綈 YApi server/models/group.js
 *
 * 璇存槑锛? * - _id 浣跨敤鑷 Number锛堝榻?YApi锛? * - uid: 鍒涘缓鑰呯敤鎴?ID
 * - type: 'public' = 鍏紑鍒嗙粍锛?private' = 绉佹湁鍒嗙粍
 * - members: 鍐呭祵鏁扮粍锛屽惈 uid/role/username/email
 * - custom_field1: 鑷畾涔夊瓧娈甸厤缃紙YApi 鏀寔 custom_field1~3锛岄粯璁ゅ彧鍚敤 field1锛? */
@plugin(autoIncrementPlugin, {
  model: 'group',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@index({ uid: 1 })
@index({ type: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'group',
    timestamps: false,
    _id: false,
  },
  options: {
    allowMixed: 0,
  },
})
export class GroupClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => Number })
  public uid!: number; // 鍒涘缓鑰呯敤鎴?ID

  @prop({ required: true, type: () => String, trim: true })
  public group_name!: string;

  @prop({ type: () => String, default: '' })
  public group_desc?: string;

  @prop({ type: () => String, enum: ['public', 'private'], default: 'public' })
  public type?: string;

  @prop({ type: () => [GroupMember], default: [] })
  public members?: GroupMember[];

  @prop({ type: () => CustomField, default: null })
  public custom_field1?: CustomField | null;

  @prop({ type: () => Number })
  public add_time?: number;

  @prop({ type: () => Number })
  public up_time?: number;
}

export const GroupModelName = 'Group';
