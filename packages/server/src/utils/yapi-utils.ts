/**
 * YApi 通用工具函数
 * 移植自 YApi common/utils.js
 */
import Mock from 'mockjs';
import json5 from 'json5';
import type { RequestBodyType } from './yapi-types';

export const HTTP_METHOD: Record<string, { request_body: boolean }> = {
  GET:     { request_body: false },
  POST:    { request_body: true },
  PUT:     { request_body: true },
  DELETE:  { request_body: true },
  HEAD:     { request_body: false },
  OPTIONS:  { request_body: false },
  PATCH:   { request_body: true },
};

/**
 * 安全数组转换
 * 移植自 safeArray()
 */
export function safeArray<T>(arr: T[] | null | undefined): T[] {
  return Array.isArray(arr) ? arr : [];
}

/**
 * 判断是否为有效的 JSON5 字符串
 * 移植自 isJson5()
 */
export function isJson5(json: unknown): Record<string, unknown> | false {
  if (!json) return false;
  try {
    return json5.parse(json as string);
  } catch {
    return false;
  }
}

/**
 * 判断是否为有效的 JSON 字符串
 * 移植自 isJson()
 */
export function isJson(json: unknown): Record<string, unknown> | false {
  if (!json) return false;
  try {
    return JSON.parse(json as string);
  } catch {
    return false;
  }
}

/**
 * JSON.parse 安全封装
 * 移植自 json_parse()
 */
export function jsonParse(json: unknown): Record<string, unknown> | string {
  try {
    return JSON.parse(json as string);
  } catch {
    return json as string;
  }
}

/**
 * 路径拼接
 * 移植自 joinPath()
 */
export function joinPath(domain: string, path: string): string {
  let d = domain;
  if (d[d.length - 1] === '/') {
    d = d.substring(0, d.length - 1);
  }
  if (path && path[0] !== '/') {
    path = '/' + path;
  }
  return d + (path || '');
}

/**
 * 处理 JSON 数据中的模板变量
 * 递归处理对象/数组中的每个字符串值
 * 移植自 handleJson()
 */
export function handleJson(data: unknown, handleValueFn: (val: string) => string): unknown {
  if (!data) return data;
  if (typeof data === 'string') {
    return handleValueFn(data);
  }
  if (typeof data === 'object' && data !== null) {
    if (Array.isArray(data)) {
      return data.map(item => handleJson(item, handleValueFn));
    }
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(data as Record<string, unknown>)) {
      result[key] = handleJson((data as Record<string, unknown>)[key], handleValueFn);
    }
    return result;
  }
  return data;
}

/**
 * 解析简单 JSON Path: $.key.body.data.arr[0]._id
 * 移植自 simpleJsonPathParse()
 */
export function simpleJsonPathParse(key: string, json: unknown): unknown {
  if (!key || typeof key !== 'string' || !key.startsWith('$.') || key.length <= 2) {
    return null;
  }
  const keys = key.substring(2).split('.').filter(Boolean);
  let current = json;
  for (const k of keys) {
    try {
      const m = k.match(/^(.*?)\[(\d+)\]$/);
      if (m) {
        current = (current as Record<string, unknown>)[m[1] as string];
        current = (current as unknown[])[parseInt(m[2], 10)];
      } else {
        current = (current as Record<string, unknown>)[k];
      }
    } catch {
      return '';
    }
  }
  return current;
}

/**
 * 处理全局变量引用 global.name
 * 移植自 handleGlobalWord()
 */
export function handleGlobalWord(word: string, globalVars: Record<string, string>): string {
  if (!word || typeof word !== 'string' || !word.startsWith('global.')) return word;
  const keys = word.split('.').filter(Boolean);
  return globalVars[keys[1]] ?? word;
}

/**
 * 处理 Mock 模板变量 @name
 * 移植自 handleMockWord()
 */
export function handleMockWord(word: string): string {
  if (!word || typeof word !== 'string' || word[0] !== '@') return word;
  return Mock.mock(word);
}

/**
 * 处理参数值中的变量引用
 * 支持：{{var}}、@mockWord、$.jsonPath、global.name
 * 移植自 handleParamsValue() + handleFilter() + handleValueWithFilter()
 */
export function handleParamsValue(
  val: string | undefined | null,
  context: Record<string, unknown>,
): string {
  if (!val || typeof val !== 'string') return val as string ?? '';
  val = val.trim();

  // 处理 {{var}} 变量替换
  const variableRegex = /\{\{\s*([^}]+?)\s*\}\}/g;
  val = val.replace(variableRegex, (_match, key: string) => {
    return handleValueWithFilter(key.trim(), context);
  });

  return val;
}

/**
 * 根据上下文处理单个值（@mock、$.path、global.name）
 * 移植自 handleValueWithFilter()
 */
function handleValueWithFilter(match: string, context: Record<string, unknown>): string {
  match = match.trim();
  if (match[0] === '@') {
    return handleMockWord(match);
  } else if (match.startsWith('$.')) {
    const result = simpleJsonPathParse(match, context);
    return result !== null && result !== undefined ? String(result) : match;
  } else if (match.startsWith('global.')) {
    return handleGlobalWord(match, context as Record<string, string>);
  }
  return match;
}

/**
 * 处理请求参数数组，转为对象
 * enable 为 true（或 required === '1'）时才包含该参数
 * 移植自 paramsToObjectWithEnable()
 */
export function paramsToObjectWithEnable(
  arr: Array<{ name: string; value?: string; enable?: boolean; required?: string }> | undefined,
  handleValueFn: (val: string, globalVars: Record<string, string>) => string,
  globalVars: Record<string, string>,
  requestParams?: Record<string, string>,
): Record<string, string> {
  const obj: Record<string, string> = {};
  safeArray(arr as unknown[]).forEach(item => {
    if (item && item.name && (item.enable !== false && item.required !== '1')) {
      const v = handleValueFn(item.value || '', globalVars);
      obj[item.name] = v;
      if (requestParams) {
        requestParams[item.name] = v;
      }
    }
  });
  return obj;
}

/**
 * 处理请求参数数组（不检查 enable），转为对象
 * 移植自 paramsToObjectUnWithEnable()
 */
export function paramsToObjectUnWithEnable(
  arr: Array<{ name: string; value?: string }> | undefined,
  handleValueFn: (val: string, globalVars: Record<string, string>) => string,
  globalVars: Record<string, string>,
  requestParams?: Record<string, string>,
): Record<string, string> {
  const obj: Record<string, string> = {};
  safeArray(arr as unknown[]).forEach(item => {
    if (item && item.name) {
      const v = handleValueFn(item.value || '', globalVars);
      obj[item.name] = v;
      if (requestParams) {
        requestParams[item.name] = v;
      }
    }
  });
  return obj;
}

/**
 * 判断请求体是否为 raw 类型
 * 移植自 checkRequestBodyIsRaw()
 */
export function checkRequestBodyIsRaw(
  method: string,
  reqBodyType: string | undefined,
): string | false {
  if (
    reqBodyType &&
    reqBodyType !== 'file' &&
    reqBodyType !== 'form' &&
    HTTP_METHOD[method]?.request_body
  ) {
    return reqBodyType;
  }
  return false;
}

/**
 * 判断数组中是否已存在同名项
 * 移植自 checkNameIsExistInArray()
 */
export function checkNameIsExistInArray(name: string, arr: Array<{ name: string }>): boolean {
  return safeArray(arr).some(item => item.name === name);
}

/**
 * 获取当前域名配置
 * 移植自 handleCurrDomain()
 */
export function handleCurrDomain(
  domains: Array<{ name: string; domain: string; global?: Record<string, string> }>,
  caseEnv: string,
): { name: string; domain: string; global?: Record<string, string> } {
  const curr = safeArray(domains).find(d => d.name === caseEnv);
  return curr ?? domains[0];
}

/**
 * Content-Type 映射
 */
export const CONTENT_TYPE_MAP: Record<string, string> = {
  'application/json': 'json',
  'application/xml': 'xml',
  'text/xml': 'xml',
  'application/html': 'html',
  'text/html': 'html',
};

/**
 * 根据响应头判断内容类型
 * 移植自 handleContentType()
 */
export function handleContentType(headers: Record<string, string> | undefined): string {
  if (!headers || typeof headers !== 'object') return 'text';
  try {
    for (const key of Object.keys(headers)) {
      if (/content-type/i.test(key)) {
        const ct = (headers[key] as string).split(';')[0].trim().toLowerCase();
        return CONTENT_TYPE_MAP[ct] ?? 'text';
      }
    }
    return 'text';
  } catch {
    return 'text';
  }
}
