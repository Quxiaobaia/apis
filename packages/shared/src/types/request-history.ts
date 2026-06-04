export interface RequestHistoryModel {
  _id?: any;
  userId: any; // ObjectId ref User
  projectId?: any;
  endpointId?: any;
  collectionId?: string;
  // 请求
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
  url: string;
  path?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: string;
  bodyType?: 'json' | 'form-data' | 'x-www-form-urlencoded' | 'xml' | 'raw' | 'binary';
  formData?: Array<{ key: string; value: string; type: 'text' | 'file' }>;
  // 响应
  statusCode?: number;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  responseSize?: number;
  // 时间
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
  // 错误
  error?: string;
  errorCode?: string;
  // 环境
  environmentId?: any;
  environmentName?: string;
  // 代理
  proxyUrl?: string;
  isPinned?: boolean;
  note?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/** 保存请求历史 */
export interface ICreateRequestHistoryDto {
  projectId?: string;
  endpointId?: string;
  collectionId?: string;
  method: RequestHistoryModel['method'];
  url: string;
  path?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: string;
  bodyType?: RequestHistoryModel['bodyType'];
  formData?: Array<{ key: string; value: string; type: 'text' | 'file' }>;
  statusCode?: number;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  responseSize?: number;
  startedAt: string; // ISO
  endedAt?: string;
  duration?: number;
  error?: string;
  errorCode?: string;
  environmentId?: string;
  environmentName?: string;
  proxyUrl?: string;
}

/** 查询历史列表 */
export interface IRequestHistoryQuery {
  projectId?: string;
  endpointId?: string;
  collectionId?: string;
  method?: string;
  statusCode?: number;
  search?: string; // 搜索 url / note
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}
