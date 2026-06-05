/**
 * YApi Interface (接口) 类型
 * 100% 对齐 YApi server/models/interface.js
 *
 * 说明：
 * - title: YApi 用 title，不是 name
 * - catid: 所属分类 ID
 * - project_id: 所属项目 ID（Number）
 * - query_path: 查询路径解析结果
 * - req_body_type: 'form' | 'json' | 'text' | 'file' | 'raw'
 * - res_body_type: 'json' | 'text' | 'xml' | 'raw' | 'json-schema'
 * - api_opened: 是否开放 API
 */
export interface YApiInterface {
  _id: number;
  title: string;
  uid: number;
  path: string;
  method: string;
  project_id: number;
  catid: number;
  edit_uid: number;
  status: 'undone' | 'done';
  desc: string;
  markdown: string;
  add_time: number;
  up_time: number;
  type: 'static' | 'var';
  query_path: YApiQueryPath | null;
  req_query: YApiReqQueryItem[];
  req_headers: YApiReqHeaderItem[];
  req_params: YApiReqParamItem[];
  req_body_type: string;
  req_body_is_json_schema: boolean;
  req_body_form: YApiReqBodyFormItem[];
  req_body_other: string;
  res_body_type: string;
  res_body_is_json_schema: boolean;
  res_body: string;
  custom_field_value: string;
  field2: string;
  field3: string;
  api_opened: boolean;
  index: number;
  tag: string[];
}

// ---- 子类型 ----
export interface YApiQueryPath {
  path: string;
  params: YApiQueryPathParam[];
}

export interface YApiQueryPathParam {
  name: string;
  value: string;
}

export interface YApiReqQueryItem {
  name: string;
  value: string;
  example: string;
  desc: string;
  required: '1' | '0';
}

export interface YApiReqHeaderItem {
  name: string;
  value: string;
  example: string;
  desc: string;
  required: '1' | '0';
}

export interface YApiReqParamItem {
  name: string;
  desc: string;
  example: string;
}

export interface YApiReqBodyFormItem {
  name: string;
  type: 'text' | 'file';
  example: string;
  value: string;
  desc: string;
  required: '1' | '0';
}

// ---- 请求类型 ----
export interface YApiInterfaceAddRequest {
  title: string;
  path: string;
  method: string;
  project_id: number;
  catid: number;
  desc?: string;
  status?: 'undone' | 'done';
  req_params?: YApiReqParamItem[];
  req_query?: YApiReqQueryItem[];
  req_headers?: YApiReqHeaderItem[];
  req_body_type?: string;
  req_body_form?: YApiReqBodyFormItem[];
  req_body_other?: string;
  req_body_is_json_schema?: boolean;
  res_body_type?: string;
  res_body?: string;
  res_body_is_json_schema?: boolean;
  markdown?: string;
}

export interface YApiInterfaceUpdateRequest {
  id: number;
  title?: string;
  path?: string;
  method?: string;
  catid?: number;
  desc?: string;
  status?: 'undone' | 'done';
  req_params?: YApiReqParamItem[];
  req_query?: YApiReqQueryItem[];
  req_headers?: YApiReqHeaderItem[];
  req_body_type?: string;
  req_body_form?: YApiReqBodyFormItem[];
  req_body_other?: string;
  req_body_is_json_schema?: boolean;
  res_body_type?: string;
  res_body?: string;
  res_body_is_json_schema?: boolean;
  markdown?: string;
  api_opened?: boolean;
  tag?: string[];
}
