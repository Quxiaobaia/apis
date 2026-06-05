/**
 * Mongoose 自增 ID 插件
 * 对齐 YApi 使用的 mongoose-auto-increment 逻辑
 *
 * 功能：
 * - 为指定字段（默认 _id）提供自增 Number ID
 * - 支持自定义起始值和步长
 * - 使用原子操作保证并发安全
 *
 * 用法：
 * schema.plugin(autoIncrementPlugin, { model: 'User', field: '_id', startAt: 1 })
 */

import { Schema } from 'mongoose';

export interface AutoIncrementOptions {
  /** 模型名称（用于计数器标识） */
  model: string;
  /** 自增字段名，默认 '_id' */
  field?: string;
  /** 起始值，默认 1 */
  startAt?: number;
  /** 步长，默认 1 */
  incrementBy?: number;
}

/**
 * 获取并递增指定模型的计数器（原子操作）
 * 使用 findOneAndUpdate + $inc 保证并发安全
 */
async function getNextId(
  counters: any,
  modelName: string,
  field: string,
  startAt: number,
  incrementBy: number,
): Promise<number> {
  const counter = await counters.findOneAndUpdate(
    { model: modelName, field },
    { $inc: { count: incrementBy } },
    { new: true, upsert: true },
  );
  // 如果是新创建的计数器，需要加上 startAt 偏移
  if (counter.count === incrementBy) {
    // 这是第一次创建，需要将 count 调整为 startAt
    const updated = await counters.findOneAndUpdate(
      { model: modelName, field, count: incrementBy },
      { $set: { count: startAt } },
      { new: true },
    );
    return updated.count;
  }
  return counter.count;
}

export function autoIncrementPlugin(
  schema: Schema,
  options: AutoIncrementOptions,
) {
  const field = options.field || '_id';
  const startAt = options.startAt ?? 1;
  const incrementBy = options.incrementBy ?? 1;
  const modelName = options.model;

  // 在 save 前自动赋值自增 ID
  schema.pre('save', async function (this: any, next: Function) {
    // 仅在新文档时赋值（_id 不存在或为 undefined）
    if (this.isNew && (this[field] === undefined || this[field] === null)) {
      try {
        const model = this.constructor;
        const counters = model.db.collection('id_counters');
        const nextId = await getNextId(
          counters,
          modelName,
          field,
          startAt,
          incrementBy,
        );
        this[field] = nextId;
      } catch (err) {
        return next(err as Error);
      }
    }
    next();
  });
}

/**
 * 初始化计数器 collection 的索引
 * 应在应用启动时调用一次
 */
export async function initIdCounters(connection: any) {
  const counters = connection.collection('id_counters');
  await counters.createIndex(
    { model: 1, field: 1 },
    { unique: true },
  );
}

/**
 * 重置指定模型的计数器（用于测试或数据迁移）
 */
export async function resetIdCounter(
  connection: any,
  modelName: string,
  field: string = '_id',
) {
  await connection.collection('id_counters').deleteOne({
    model: modelName,
    field,
  });
}
