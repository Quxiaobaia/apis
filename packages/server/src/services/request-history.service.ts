/**
 * Request History service - Business logic for request history management
 */
import { Types } from 'mongoose';
import { RequestHistoryModel } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';

export interface ICreateRequestHistoryData {
  projectId?: string;
  endpointId?: string;
  collectionId?: string;
  method: string;
  url: string;
  path?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: string;
  bodyType?: string;
  formData?: Array<{ key: string; value: string; type: 'text' | 'file' }>;
  statusCode?: number;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  responseSize?: number;
  startedAt: string;
  endedAt?: string;
  duration?: number;
  error?: string;
  errorCode?: string;
  environmentId?: string;
  environmentName?: string;
  proxyUrl?: string;
}

export interface IRequestHistoryQuery {
  projectId?: string;
  endpointId?: string;
  collectionId?: string;
  method?: string;
  statusCode?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export class RequestHistoryService {
  /**
   * 保存请求历史
   */
  async create(data: ICreateRequestHistoryData, userId: string) {
    const history = await RequestHistoryModel.create({
      ...data,
      userId: new Types.ObjectId(userId),
      startedAt: new Date(data.startedAt),
      ...(data.endedAt && { endedAt: new Date(data.endedAt) }),
    });
    return history;
  }

  /**
   * 查询用户的请求历史（分页）
   */
  async findMany(query: IRequestHistoryQuery, userId: string) {
    const { projectId, endpointId, collectionId, method, statusCode, search, startDate, endDate, page = 1, limit = 20 } = query;

    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };

    if (projectId) filter.projectId = new Types.ObjectId(projectId);
    if (endpointId) filter.endpointId = new Types.ObjectId(endpointId);
    if (collectionId) filter.collectionId = collectionId;
    if (method) filter.method = method.toUpperCase();
    if (statusCode) filter.statusCode = statusCode;
    if (search) {
      filter.$or = [
        { url: { $regex: search, $options: 'i' } },
        { note: { $regex: search, $options: 'i' } },
      ];
    }
    if (startDate || endDate) {
      filter.startedAt = {};
      if (startDate) filter.startedAt.$gte = new Date(startDate);
      if (endDate) filter.startedAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      RequestHistoryModel.find(filter)
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('endpointId', 'name method path')
        .lean(),
      RequestHistoryModel.countDocuments(filter),
    ]);

    return { items, total, page, limit };
  }

  /**
   * 根据 ID 获取单条历史
   */
  async findById(historyId: string, userId: string) {
    const history = await RequestHistoryModel.findOne({
      _id: new Types.ObjectId(historyId),
      userId: new Types.ObjectId(userId),
    }).populate('endpointId', 'name method path');
    if (!history) throw new NotFoundError('RequestHistory', historyId);
    return history;
  }

  /**
   * 更新备注 / 置顶状态
   */
  async update(historyId: string, userId: string, data: { note?: string; isPinned?: boolean }) {
    const history = await RequestHistoryModel.findOneAndUpdate(
      { _id: new Types.ObjectId(historyId), userId: new Types.ObjectId(userId) },
      data,
      { new: true }
    );
    if (!history) throw new NotFoundError('RequestHistory', historyId);
    return history;
  }

  /**
   * 删除单条历史
   */
  async delete(historyId: string, userId: string) {
    const result = await RequestHistoryModel.deleteOne({
      _id: new Types.ObjectId(historyId),
      userId: new Types.ObjectId(userId),
    });
    if (result.deletedCount === 0) throw new NotFoundError('RequestHistory', historyId);
  }

  /**
   * 批量删除
   */
  async deleteMany(historyIds: string[], userId: string) {
    const result = await RequestHistoryModel.deleteMany({
      _id: { $in: historyIds.map((id) => new Types.ObjectId(id)) },
      userId: new Types.ObjectId(userId),
    });
    return { deleted: result.deletedCount };
  }

  /**
   * 清除某项目下所有历史
   */
  async clearByProject(projectId: string, userId: string) {
    const result = await RequestHistoryModel.deleteMany({
      projectId: new Types.ObjectId(projectId),
      userId: new Types.ObjectId(userId),
    });
    return { deleted: result.deletedCount };
  }

  /**
   * 获取请求统计（用于仪表盘）
   */
  async getStats(userId: string, projectId?: string) {
    const match: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (projectId) match.projectId = new Types.ObjectId(projectId);

    const [stats] = await RequestHistoryModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          avgDuration: { $avg: '$duration' },
          statusCodes: { $push: '$statusCode' },
          methods: { $push: '$method' },
        },
      },
      {
        $project: {
          _id: 0,
          total: 1,
          avgDuration: { $round: ['$avgDuration', 0] },
          status2xx: {
            $size: {
              $filter: { input: '$statusCodes', as: 's', cond: { $gte: ['$$s', 200] } },
            },
          },
          status4xx: {
            $size: {
              $filter: { input: '$statusCodes', as: 's', cond: { $gte: ['$$s', 400] } },
            },
          },
          status5xx: {
            $size: {
              $filter: { input: '$statusCodes', as: 's', cond: { $gte: ['$$s', 500] } },
            },
          },
        },
      },
    ]);

    return stats || { total: 0, avgDuration: 0, status2xx: 0, status4xx: 0, status5xx: 0 };
  }
}
