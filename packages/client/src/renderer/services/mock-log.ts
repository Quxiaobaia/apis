/**
 * Mock Log service - 获取 Mock 请求日志
 */
import request from './request';

interface GetMockLogsParams {
  projectId: string;
  endpointId?: string;
  matched?: boolean;
  page?: number;
  limit?: number;
}

interface MockLog {
  _id: string;
  project: string;
  endpoint: {
    method: string;
    path: string;
    name: string;
  };
  matchedRule?: {
    name: string;
  };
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
  createdAt: string;
}

interface GetMockLogsResponse {
  items: MockLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const mockLogService = {
  /**
   * 获取 Mock 请求日志
   */
  async getLogs(params: GetMockLogsParams): Promise<GetMockLogsResponse> {
    const query = new URLSearchParams();
    query.append('projectId', params.projectId);
    if (params.endpointId) query.append('endpointId', params.endpointId);
    if (params.matched !== undefined) query.append('matched', String(params.matched));
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    const { data } = await request.get(`/api/mock/logs?${query.toString()}`);
    return data.data;
  },

  /**
   * 获取 Mock 请求统计
   */
  async getStats(projectId: string): Promise<any[]> {
    const { data } = await request.get(`/api/mock/logs/stats?projectId=${projectId}`);
    return data.data;
  },
};

export default mockLogService;
export type { MockLog, GetMockLogsResponse };
