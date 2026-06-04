/**
 * Mock Request Log service - 记录 Mock 请求日志
 */
import { MockRequestLogModel } from '../models/index.js';
import type { MockRequestLogClass } from '../models/MockRequestLog.js';

interface LogMockRequestParams {
  projectId: string;
  endpointId: string;
  matchedRuleId?: string;
  method: string;
  path: string;
  requestHeaders?: Record<string, string>;
  requestQuery?: Record<string, string>;
  requestBody?: unknown;
  clientIp?: string;
  responseStatusCode: number;
  responseHeaders?: Record<string, string>;
  responseBody?: unknown;
  responseTimeMs: number;
  matched: boolean;
  matchFailReason?: string;
}

class MockRequestLogService {
  /**
   * 记录 Mock 请求
   */
  async logRequest(params: LogMockRequestParams): Promise<MockRequestLogClass> {
    const log = new MockRequestLogModel({
      project: params.projectId,
      endpoint: params.endpointId,
      matchedRule: params.matchedRuleId || undefined,
      method: params.method,
      path: params.path,
      requestHeaders: params.requestHeaders,
      requestQuery: params.requestQuery,
      requestBody: params.requestBody,
      clientIp: params.clientIp,
      responseStatusCode: params.responseStatusCode,
      responseHeaders: params.responseHeaders,
      responseBody: params.responseBody,
      responseTimeMs: params.responseTimeMs,
      matched: params.matched,
      matchFailReason: params.matchFailReason,
    });

    return log.save();
  }

  /**
   * 获取项目的 Mock 请求日志（分页）
   */
  async findByProject(
    projectId: string,
    options: { page?: number; limit?: number; endpointId?: string; matched?: boolean } = {}
  ) {
    const { page = 1, limit = 50, endpointId, matched } = options;
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = { project: projectId };
    if (endpointId) query.endpoint = endpointId;
    if (matched !== undefined) query.matched = matched;

    const [items, total] = await Promise.all([
      MockRequestLogModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('endpoint', 'method path name')
        .populate('matchedRule', 'name')
        .lean(),
      MockRequestLogModel.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取端点的 Mock 请求日志统计
   */
  async getStats(projectId: string) {
    const stats = await MockRequestLogModel.aggregate([
      { $match: { project: projectId } },
      {
        $group: {
          _id: '$endpoint',
          totalRequests: { $sum: 1 },
          matchedRequests: {
            $sum: { $cond: ['$matched', 1, 0] },
          },
          unmatchedRequests: {
            $sum: { $cond: ['$matched', 0, 1] },
          },
          avgResponseTime: { $avg: '$responseTimeMs' },
        },
      },
    ]);

    return stats;
  }

  /**
   * 删除旧日志（清理）
   */
  async deleteOldLogs(beforeDate: Date) {
    const result = await MockRequestLogModel.deleteMany({
      createdAt: { $lt: beforeDate },
    });
    return result.deletedCount;
  }
}

export { MockRequestLogService };
export default MockRequestLogService;
