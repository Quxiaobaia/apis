/**
 * YApi 测试用例请求参数类型
 * 对齐 YApi interfaceCase.js
 */
export interface YApiCaseReqParam {
  name: string;
  value: string;
}

export interface YApiCaseReqHeader {
  name: string;
  value: string;
}

export interface YApiCaseReqQuery {
  name: string;
  value: string;
  enable: boolean;
}

export interface YApiCaseReqBodyFormItem {
  name: string;
  value: string;
  enable: boolean;
}

/**
 * YApi 测试用例类型
 * 100% 对齐 YApi server/models/interfaceCase.js
 */
export interface YApiInterfaceCase {
  _id: number;
  casename: string;
  uid: number;
  col_id: number;
  project_id: number;
  interface_id: number;
  index: number;
  add_time: number;
  up_time: number;
  case_env: string; // 环境变量 JSON 字符串
  req_params: YApiCaseReqParam[];
  req_headers: YApiCaseReqHeader[];
  req_query: YApiCaseReqQuery[];
  req_body_form: YApiCaseReqBodyFormItem[];
  req_body_other: string;
  test_res_body: string;
  test_status: 'ok' | 'invalid' | 'error' | '';
  test_res_header: string | null;
  mock_verify: boolean;
  enable_script: boolean;
  test_script: string;
}

/** 创建测试用例请求 */
export interface YApiInterfaceCaseAddRequest {
  casename: string;
  col_id: number;
  project_id: number;
  interface_id: number;
  case_env?: string;
  req_params?: YApiCaseReqParam[];
  req_headers?: YApiCaseReqHeader[];
  req_query?: YApiCaseReqQuery[];
  req_body_form?: YApiCaseReqBodyFormItem[];
  req_body_other?: string;
  test_script?: string;
}

/** 更新测试用例请求 */
export interface YApiInterfaceCaseUpdateRequest {
  caseid: number;
  casename?: string;
  case_env?: string;
  req_params?: YApiCaseReqParam[];
  req_headers?: YApiCaseReqHeader[];
  req_query?: YApiCaseReqQuery[];
  req_body_form?: YApiCaseReqBodyFormItem[];
  req_body_other?: string;
  test_script?: string;
}
