/**
 * Test Case API service
 */
import request from './request';
import type { ITestCase, ICreateTestCase, IUpdateTestCase } from '@apis/shared';

export interface ITestCaseListParams {
  colId?: string;
  projectId?: string;
  interfaceId?: string;
}

export const testCaseApi = {
  /** List test cases by collection, project, or interface */
  list: (params?: ITestCaseListParams) =>
    request.get<ITestCase[]>('/api/test-cases', { params }),

  /** Get a single test case */
  get: (caseId: string) =>
    request.get<ITestCase>(`/api/test-cases/${caseId}`),

  /** Create a new test case */
  create: (data: ICreateTestCase | any) =>
    request.post<ITestCase>('/api/test-cases', data),

  /** Update a test case */
  update: (caseId: string, data: IUpdateTestCase | any) =>
    request.patch<ITestCase>(`/api/test-cases/${caseId}`, data),

  /** Delete a test case */
  delete: (caseId: string) =>
    request.delete(`/api/test-cases/${caseId}`),

  /** Run a test case */
  run: (caseId: string) =>
    request.post<{ caseId: string; status: string; message: string }>('/api/test-cases/run', { caseId }),

  /** Batch sort test cases */
  batchSort: (items: { id: string; index: number }[]) =>
    request.post<{ success: boolean }>('/api/test-cases/batch-sort', { items }),
};
