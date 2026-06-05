import { prop, modelOptions, Severity, index } from '@typegoose/typegoose';

/**
 * Storage (閫氱敤 Key-Value 瀛樺偍)
 * 瀵归綈 YApi server/models/storage.js
 *
 * 璇存槑锛? * - key: Number 绫诲瀷锛屽敮涓€绱㈠紩
 * - data: 瀛樺偍 JSON.stringify 鍚庣殑鏁版嵁
 * - 鐢ㄤ簬 YApi 鍓嶇鐨勪竴浜涗复鏃舵暟鎹瓨鍌? */
@index({ key: 1 }, { unique: true })
@modelOptions({
  schemaOptions: {
    collection: 'storage',
    timestamps: false,
  },
})
export class StorageClass {
  @prop({ required: true, type: () => Number })
  public key!: number;

  @prop({ type: () => String, default: '' })
  public data?: string;
}

export const StorageModelName = 'Storage';
