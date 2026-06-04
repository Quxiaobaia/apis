/**
 * 环境变量解析器
 * 支持 {{variableName}} 语法，优先级：接口级 > 环境级 > 全局级
 */

import { IEnvironment } from '../types/environment';

export interface VariableScope {
  /** 全局变量 */
  global?: Record<string, string>;
  /** 当前环境变量 */
  environment?: Record<string, string>;
  /** 接口级变量（临时覆盖） */
  local?: Record<string, string>;
  /** 动态变量生成函数 */
  dynamic?: Record<string, () => string>;
}

/**
 * 内置动态变量
 */
export const BUILTIN_DYNAMIC_VARS: Record<string, () => string> = {
  '$timestamp': () => String(Math.floor(Date.now() / 1000)),
  '$isoTimestamp': () => new Date().toISOString(),
  '$randomInt': () => String(Math.floor(Math.random() * 100000)),
  '$randomString': () => Math.random().toString(36).substring(2, 12),
  '$uuid': () => crypto.randomUUID(),
  '$today': () => new Date().toISOString().split('T')[0],
  '$now': () => new Date().toLocaleString('zh-CN'),
};

/**
 * 解析字符串中的变量引用 {{varName}}
 * 支持嵌套：{{$timestamp}} 等动态变量
 */
export function resolveVariables(
  template: string,
  scope: VariableScope
): string {
  if (!template || typeof template !== 'string') return template;

  return template.replace(/\{\{([^}]+)\}\}/g, (match, varName: string) => {
    const name = varName.trim();

    // 1. 接口级变量（最高优先级）
    if (scope.local?.[name] !== undefined) {
      return scope.local[name];
    }

    // 2. 环境变量
    if (scope.environment?.[name] !== undefined) {
      return scope.environment[name];
    }

    // 3. 全局变量
    if (scope.global?.[name] !== undefined) {
      return scope.global[name];
    }

    // 4. 动态变量（内置）
    if (name in BUILTIN_DYNAMIC_VARS) {
      return BUILTIN_DYNAMIC_VARS[name]();
    }

    // 5. 自定义动态变量
    if (scope.dynamic?.[name]) {
      return scope.dynamic[name]();
    }

    // 未找到，保留原样
    return match;
  });
}

/**
 * 深度解析对象中所有字符串字段的变量引用
 */
export function resolveObject<T>(obj: T, scope: VariableScope): T {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === 'string') {
    return resolveVariables(obj, scope) as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => resolveObject(item, scope)) as unknown as T;
  }

  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = resolveObject(value, scope);
    }
    return result as T;
  }

  return obj;
}

/**
 * 从环境模型构建变量映射
 */
export function buildEnvironmentVariables(
  environment?: IEnvironment
): Record<string, string> {
  if (!environment) return {};
  const vars: Record<string, string> = {};
  for (const v of environment.variables) {
    vars[v.key] = v.value;
  }
  return vars;
}

/**
 * 替换 URL 中的变量，返回解析后的 URL 和未解析的变量列表
 */
export function resolveUrl(
  urlTemplate: string,
  scope: VariableScope
): { url: string; unresolved: string[] } {
  const unresolved: string[] = [];
  const resolved = urlTemplate.replace(/\{\{([^}]+)\}\}/g, (match, varName: string) => {
    const name = varName.trim();
    const scopes = [scope.local, scope.environment, scope.global];
    for (const s of scopes) {
      if (s?.[name] !== undefined) return s[name];
    }
    if (name in BUILTIN_DYNAMIC_VARS) return BUILTIN_DYNAMIC_VARS[name]();
    if (scope.dynamic?.[name]) return scope.dynamic[name]();
    unresolved.push(name);
    return match;
  });
  return { url: resolved, unresolved };
}
