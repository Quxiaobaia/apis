import { prop, modelOptions, Severity, plugin } from '@typegoose/typegoose';
import { autoIncrementPlugin } from '../utils/auto-increment';

/**
 * Token (椤圭洰 Token)
 * 瀵归綈 YApi server/models/token.js
 *
 * 璇存槑锛氭瘡涓」鐩搴斾竴鏉?token 璁板綍锛岀敤浜?Open API 璁よ瘉
 * _id 浣跨敤鑷 Number锛堝榻?YApi锛? */
@plugin(autoIncrementPlugin, {
  model: 'token',
  field: '_id',
  startAt: 11,
  incrementBy: 1,
})
@modelOptions({
  schemaOptions: {
    collection: 'token',
    timestamps: false,
    _id: false, // 绂佺敤榛樿 ObjectId锛屾敼鐢ㄨ嚜瀹氫箟 Number _id
  },
})
export class TokenClass {
  @prop({ required: true, type: () => Number })
  public _id!: number;

  @prop({ required: true, type: () => Number })
  public project_id!: number;

  @prop({ type: () => String, default: '' })
  public token?: string;
}

export const TokenModelName = 'Token';
