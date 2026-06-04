/**
 * 脚本执行服务
 * 提供类似 Postman 的 pm API，通过主进程 vm 沙箱执行 preScript/postScript
 */

import type { SendRequestResponse } from '../../preload/index';

export interface ScriptContext {
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body?: string;
  };
  environment: Record<string, string>;
  globals: Record<string, string>;
  variables: Record<string, string>;
}

export interface PreScriptResult {
  variables: Record<string, string>;
  environment: Record<string, string>;
  globals: Record<string, string>;
  headers: Record<string, string>;
  logs: string[];
}

export interface PostScriptResult {
  variables: Record<string, string>;
  environment: Record<string, string>;
  globals: Record<string, string>;
  testResults: Array<{ name: string; passed: boolean; error?: string }>;
  logs: string[];
}

/**
 * 构建执行上下文环境变量
 */
export function buildScriptContext(
  requestConfig: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body?: string;
  },
  envVars: Record<string, string>,
  globalVars: Record<string, string> = {},
  localVars: Record<string, string> = {},
): ScriptContext {
  return {
    request: {
      method: requestConfig.method,
      url: requestConfig.url,
      headers: { ...requestConfig.headers },
      body: requestConfig.body,
    },
    environment: { ...envVars },
    globals: { ...globalVars },
    variables: { ...localVars },
  };
}

/**
 * 执行前置脚本（通过主进程 vm 沙箱）
 */
export async function executePreScript(
  script: string,
  context: ScriptContext,
): Promise<PreScriptResult> {
  if (!script || script.trim() === '' || script.startsWith('//')) {
    return {
      variables: {},
      environment: {},
      globals: {},
      headers: {},
      logs: [],
    };
  }

  // 通过 IPC 调用主进程执行
  if (typeof window !== 'undefined' && window.api?.runPreScript) {
    return window.api.runPreScript(script, context);
  }

  // 非 Electron 环境：简单 eval（仅用于开发，不安全）
  console.warn('[script-executor] Running in non-Electron mode, scripts disabled');
  return { variables: {}, environment: {}, globals: {}, headers: {}, logs: [] };
}

/**
 * 执行后置脚本（通过主进程 vm 沙箱）
 */
export async function executePostScript(
  script: string,
  context: ScriptContext,
  response: {
    statusCode: number;
    statusMessage?: string;
    headers: Record<string, string>;
    body: string;
    duration: number;
  },
): Promise<PostScriptResult> {
  if (!script || script.trim() === '' || script.startsWith('//')) {
    return {
      variables: {},
      environment: {},
      globals: {},
      testResults: [],
      logs: [],
    };
  }

  if (typeof window !== 'undefined' && window.api?.runPostScript) {
    return window.api.runPostScript(script, context, response);
  }

  console.warn('[script-executor] Running in non-Electron mode, scripts disabled');
  return { variables: {}, environment: {}, globals: {}, testResults: [], logs: [] };
}

export default {
  buildScriptContext,
  executePreScript,
  executePostScript,
};
