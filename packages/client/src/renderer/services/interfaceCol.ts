/**
 * Interface Collection API service
 * Routes: /api/col/*
 */
import request from './request';
import type {
  YApiInterfaceCol,
  YApiInterfaceColAddRequest,
  YApiInterfaceColUpdateRequest,
  YApiInterfaceCase,
  YApiInterfaceCaseAddRequest,
  YApiInterfaceCaseUpdateRequest,
} from '@apis/shared';

export const interfaceColApi = {
  // ====== Collection CRUD ======
  getList: (projectId: number) =>
    request.get<YApiInterfaceCol[]>('/api/col/list', {
      params: { project_id: projectId },
    }),

  addCol: (data: YApiInterfaceColAddRequest) => request.post('/api/col/add_col', data),

  updateCol: (data: YApiInterfaceColUpdateRequest) => request.post('/api/col/up_col', data),

  deleteCol: (colId: number) => request.get('/api/col/del_col', { params: { col_id: colId } }),

  // ====== Case CRUD ======
  getCase: (caseId: number) => request.get<YApiInterfaceCase>('/api/col/case', { params: { caseid: caseId } }),

  getCaseList: (colId: number) =>
    request.get<YApiInterfaceCase[]>('/api/col/case_list', {
      params: { col_id: colId },
    }),

  getCaseListByVarParams: (colId: number) =>
    request.get('/api/col/case_list_by_var_params', {
      params: { col_id: colId },
    }),

  getCaseEnvList: (colId: number) =>
    request.get('/api/col/case_env_list', { params: { col_id: colId } }),

  addCase: (data: YApiInterfaceCaseAddRequest) => request.post('/api/col/add_case', data),

  updateCase: (data: YApiInterfaceCaseUpdateRequest) => request.post('/api/col/up_case', data),

  deleteCase: (caseId: number) => request.get('/api/col/del_case', { params: { caseid: caseId } }),

  // ====== Test execution ======
  runScript: (data: { col_id: number }) => request.post('/api/col/run_script', data),

  runCollection: (data: { col_id: number }) => request.post('/api/col/run_collection', data),
};
