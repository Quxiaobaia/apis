/**
 * Test Suite (Collection) API service - YApi style
 */
import request from './request';

export interface ITestCase {
  _id: string;
  casename: string;
  colId: string;
  interfaceId: string;
  index: number;
  enableScript?: boolean;
  testScript?: string;
  testStatus?: string;
  updatedAt: string;
}

export interface ICollection {
  _id?: string;
  name: string;
  desc?: string;
  projectId: string;
  index?: number;
  checkHttpCodeIs200?: boolean;
  checkResponseField?: { name: string; value: string; enable: boolean };
  checkScript?: { content: string; enable: boolean };
  testReport?: string;
  lastRunResult?: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
    runAt: string;
    results?: Array<Record<string, unknown>>;
  };
  cases?: ITestCase[];
}

export interface ICollectionListResponse {
  success: boolean;
  data: ICollection[];
}

export interface ICollectionResponse {
  success: boolean;
  data: ICollection;
}

export interface IRunResultResponse {
  success: boolean;
  data: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
    results: Array<Record<string, unknown>>;
  };
}

export const collectionApi = {
  /** List collections for a project */
  list: (projectId: string) =>
    request.get<ICollectionListResponse>('/api/collections', { params: { projectId } }),

  /** Get a collection with its test cases */
  get: (id: string) =>
    request.get<ICollectionResponse>(`/api/collections/${id}`),

  /** Create a collection */
  create: (data: Partial<ICollection>) =>
    request.post<ICollectionResponse>('/api/collections', data),

  /** Update a collection */
  update: (id: string, data: Partial<ICollection>) =>
    request.put<ICollectionResponse>(`/api/collections/${id}`, data),

  /** Delete a collection */
  delete: (id: string) =>
    request.delete(`/api/collections/${id}`),

  /** Run all cases in a collection */
  run: (id: string, options?: { environmentId?: string; baseUrl?: string }) =>
    request.post<IRunResultResponse>(`/api/collections/${id}/run`, options || {}),
};
