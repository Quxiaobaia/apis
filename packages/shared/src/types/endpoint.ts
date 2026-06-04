/**
 * API Endpoint related types shared between client and server
 */

import type { HttpMethod } from '../constants/http-methods';

export type EndpointStatus = 'development' | 'testing' | 'production' | 'deprecated';

export type ParamType =
  | 'string'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'array'
  | 'object'
  | 'file';

export type BodyContentType =
  | 'json'
  | 'form-data'
  | 'x-www-form-urlencoded'
  | 'xml'
  | 'raw'
  | 'binary';

export type ReqBodyType = 'form' | 'json' | 'text' | 'file' | 'raw';

export type ResBodyType = 'json' | 'text' | 'xml' | 'raw' | 'json-schema';

export interface IParamSchema {
  name: string;
  type: ParamType;
  required: boolean;
  defaultValue?: unknown;
  description?: string;
  example?: unknown;
  enum?: unknown[];
  children?: IParamSchema[];
}

export interface IBodySchema {
  contentType: BodyContentType;
  schema: IParamSchema[];
  rawExample?: string;
}

export interface IResponseSchema {
  statusCode: number;
  description?: string;
  headers?: IParamSchema[];
  body: {
    contentType: string;
    schema: IParamSchema[];
    rawExample?: string;
  };
}

export interface ITag {
  key: string;
  value: string;
}

// ---- YApi-style field types ----

export interface IKeyValueItem {
  name: string;
  value: string;
  example?: string;
  desc?: string;
  required?: string; // '1' | '0'
}

export interface IHeaderItem {
  name: string;
  value: string;
  example?: string;
  desc?: string;
  required?: string; // '1' | '0'
}

export interface IFormItem {
  name: string;
  type?: string; // 'text' | 'file'
  example?: string;
  value?: string;
  desc?: string;
  required?: string; // '1' | '0'
}

export interface IPathParamItem {
  name: string;
  desc?: string;
  example?: string;
}

// ---- Main Endpoint interface ----

export interface IApiEndpoint {
  _id: string;
  name: string;
  project: string;
  group: string;
  method: HttpMethod;
  path: string;
  sort: number;
  status: EndpointStatus;
  description?: string;
  tags: ITag[];
  request: {
    pathParams: IParamSchema[];
    queryParams: IParamSchema[];
    headers: IParamSchema[];
    body: IBodySchema | null;
  };
  responses: IResponseSchema[];
  schemas: string[];
  mockRule?: string;
  version: number;
  lastEditedBy?: string;
  createdAt: string;
  updatedAt: string;

  // YApi-style direct fields
  markdown?: string;
  devStatus?: 'undone' | 'done';
  reqQuery?: IKeyValueItem[];
  reqHeaders?: IHeaderItem[];
  reqParams?: IPathParamItem[];
  reqBodyType?: ReqBodyType;
  reqBodyForm?: IFormItem[];
  reqBodyOther?: string;
  reqBodyIsJsonSchema?: boolean;
  resBodyType?: ResBodyType;
  resBody?: string;
  resBodyIsJsonSchema?: boolean;
  queryPath?: { path?: string; params?: IKeyValueItem[] };
  apiOpened?: boolean;
  customFieldValue?: string;
}

export interface ICreateEndpoint {
  name: string;
  group: string;
  method: HttpMethod;
  path: string;
  description?: string;
  status?: EndpointStatus;
  tags?: ITag[];
}

export interface IUpdateEndpoint {
  name?: string;
  group?: string;
  method?: HttpMethod;
  path?: string;
  status?: EndpointStatus;
  description?: string;
  tags?: ITag[];
  request?: Partial<IApiEndpoint['request']>;
  responses?: IResponseSchema[];
  // YApi-style fields
  markdown?: string;
  devStatus?: 'undone' | 'done';
  reqQuery?: IKeyValueItem[];
  reqHeaders?: IHeaderItem[];
  reqParams?: IPathParamItem[];
  reqBodyType?: ReqBodyType;
  reqBodyForm?: IFormItem[];
  reqBodyOther?: string;
  reqBodyIsJsonSchema?: boolean;
  resBodyType?: ResBodyType;
  resBody?: string;
  resBodyIsJsonSchema?: boolean;
  apiOpened?: boolean;
}
