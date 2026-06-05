import { prop, modelOptions, Severity, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

/**
 * Avatar (鐢ㄦ埛澶村儚)
 * 瀵归綈 YApi server/models/avatar.js
 *
 * 璇存槑锛? * - _id 浣跨敤鑷 Number锛堝榻?YApi锛? * - basecode 瀛樺偍 base64 缂栫爜鐨勫浘鐗囨暟鎹? */
@plugin(autoIncrementPlugin, {
  model: 'avatar',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@modelOptions({
  schemaOptions: {
    collection: 'avatar',
    timestamps: false,
    _id: false, // 绂佺敤榛樿 ObjectId锛屾敼鐢ㄨ嚜瀹氫箟 Number _id
  },
})
export class AvatarClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => Number })
  public uid!: number;

  @prop({ type: () => String, default: '' })
  public basecode?: string;

  @prop({ type: () => String, default: 'png' })
  public type?: string;
}

export const AvatarModelName = 'Avatar';
