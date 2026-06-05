/**
 * 测试执行引擎 — Phase 5
 *
 * 移植自 YApi：
 *   server/utils/commons.js  → runCaseScript()
 *   server/controllers/interfaceCol.js → runCaseScript 调用
 *   common/postmanLib.js → crossRequest / sandbox / handleParams
 *
 * 功能：
 *   1. 单用例运行（含断言框架）
 *   2. 集合批量运行
 *   3. 测试脚本沙盒执行（vm 模块）
 *   4. 测试报告生成（JSON + HTML）
 */
import { Script, createContext } from 'vm';

type MapStrUnknown = Map<string, unknown>;  // avoids esbuild >> parsing issue
import axios, { type AxiosRequestConfig } from 'axios';
import assert from 'assert';
import qs from 'qs';
import https from 'https';
import {
  safeArray,
  isJson5,
  jsonParse,
  handleJson,
  joinPath,
  handleParamsValue,
  simpleJsonPathParse,
  handleGlobalWord,
  handleMockWord,
  paramsToObjectWithEnable,
  paramsToObjectUnWithEnable,
  handleCurrDomain,
  checkRequestBodyIsRaw,
  HTTP_METHOD,
} from '../utils/yapi-utils';
import type { InterfaceColDocument, InterfaceCaseDocument } from '../models';
import type { ApiEndpointDocument } from '../models';
import type { ProjectDocument } from '../models';

// ============================================================
// 类型定义
// ============================================================

export interface TestResult {
  caseId: number;
  casename: string;
  passed: boolean;
  status?: number;
  asserts: AssertResult[];
  error?: string;
  logs: string[];
  duration?: number;
}

export interface AssertResult {
  type: string;
  description: string;
  expected?: unknown;
  actual?: unknown;
  passed: boolean;
}

export interface RunCollectionResult {
  total: number;
  passed: number;
  failed: number;
  duration: number;
  runAt: Date;
  results: TestResult[];
  htmlReport?: string;
}

// ============================================================
// 1. 沙盒执行（移植自 YApi commons.js + sandbox.js）
// ============================================================

interface SandboxContext {
  assert: typeof assert;
  status: number;
  body: unknown;
  header: Record<string, unknown>;
  records: Record<string, unknown>;
  params: Record<string, unknown>;
  log: (msg: unknown) => void;
  utils: Record<string, unknown>;
  axios: typeof axios;
  Promise: typeof Promise;
  setTimeout: typeof setTimeout;
  storage: { getItem(name: string): unknown; setItem(name: string, value: unknown): void };
  [key: string]: unknown;
}

const STORAGE_MAP = new Map<string, MapStrUnknown>();

function getStorage(taskId: string) {
  if (!STORAGE_MAP.has(taskId)) {
    STORAGE_MAP.set(taskId, new Map());
  }
  const store = STORAGE_MAP.get(taskId)!;
  return {
    getItem(name: string) { return store.get(name) ?? null; },
    setItem(name: string, value: unknown) { store.set(name, value); },
  };
}

/**
 * 在 vm 沙盒中执行测试脚本
 * 移植自 YApi sandbox.js + commons.js runCaseScript()
 */
async function runScriptInSandbox(
  script: string,
  context: SandboxContext,
  taskId: string,
): Promise<SandboxContext> {
  const storage = getStorage(taskId);
  const sandbox: Record<string, unknown> = {
    ...context,
    console: console,
    Promise: Promise,
    setTimeout: setTimeout,
    storage: {
      getItem: (name: string) => {
        const v = storage.getItem(name);
        context.log(`[storage] getItem(${name}) = ${JSON.stringify(v)}`);
        return v;
      },
      setItem: (name: string, value: unknown) => {
        storage.setItem(name, value);
        context.log(`[storage] setItem(${name}, ${JSON.stringify(value)})`);
      },
    },
  };

  // 提供 underscore（在运行时注入）
  sandbox._ = undefined; // 延迟加载

  const vmContext = createContext(sandbox);
  const wrappedScript = `
    (function() {
      // 注入常用库到 sandbox
      if (typeof _ === 'undefined') {
        try { _ = require('underscore'); } catch(e) {}
      }
      ${script}
      return this;
    })();
  `;

  try {
    const compiled = new Script(wrappedScript, {
      filename: 'test-script',
      timeout: 10000,
    });
    compiled.runInContext(vmContext, { timeout: 10000 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Script: ${script}\nmessage: ${msg}`);
  }

  return sandbox as unknown as SandboxContext;
}

// ============================================================
// 2. 断言框架
// ============================================================

function runAssertions(
  col: InterfaceColDocument,
  tc: InterfaceCaseDocument,
  response: { status: number; body: unknown; headers: Record<string, unknown> },
  logs: string[],
): AssertResult[] {
  const asserts: AssertResult[] = [];
  const body = response.body;

  // 2.1 检查 HTTP 状态码
  if (col.checkHttpCodeIs200) {
    asserts.push({
      type: 'status-code',
      description: 'HTTP Status = 200',
      expected: 200,
      actual: response.status,
      passed: response.status === 200,
    });
  }

  // 2.2 检查响应字段
  if (col.checkResponseField?.enable) {
    const fieldName = col.checkResponseField.name || 'code';
    const expectedVal = col.checkResponseField.value ?? '0';
    const actualVal =
      body && typeof body === 'object' ? String((body as Record<string, unknown>)[fieldName] ?? '') : '';
    asserts.push({
      type: 'response-field',
      description: `Response.${fieldName} = ${expectedVal}`,
      expected: expectedVal,
      actual: actualVal,
      passed: actualVal === expectedVal,
    });
  }

  // 2.3 检查响应 Schema（如果接口定义了 res_body 且 is_json_schema）
  // 在 runSingleCase 中处理，因为需要访问接口数据

  return asserts;
}

// ============================================================
// 3. HTTP 请求执行（移植自 YApi postmanLib.js）
// ============================================================

interface RequestOptions {
  url: string;
  method: string;
  headers: Record<string, string>;
  data?: unknown;
  timeout?: number;
}

async function httpRequestByNode(options: RequestOptions): Promise<{
  res: { status: number; header: Record<string, unknown>; body: unknown };
}> {
  try {
    const axiosConfig: AxiosRequestConfig = {
      method: options.method as AxiosRequestConfig['method'],
      url: options.url,
      headers: options.headers,
      data: options.data,
      timeout: options.timeout ?? 10000,
      maxRedirects: 0,
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      validateStatus: () => true, // 接受所有状态码
    };

    // 处理 content-type
    const ct = Object.keys(options.headers).find(k => /content-type/i.test(k));
    if (ct && options.headers[ct]?.includes('application/x-www-form-urlencoded')) {
      axiosConfig.data = qs.stringify(options.data as Record<string, unknown>);
    }

    const resp = await axios(axiosConfig);
    return {
      res: {
        status: resp.status,
        header: resp.headers as Record<string, unknown>,
        body: resp.data,
      },
    };
  } catch (err: unknown) {
    const axiosErr = err as { response?: { status: number; headers: Record<string, unknown>; data: unknown } };
    if (axiosErr.response) {
      return {
        res: {
          status: axiosErr.response.status,
          header: axiosErr.response.headers as Record<string, unknown>,
          body: axiosErr.response.data,
        },
      };
    }
    return {
      res: {
        status: 0,
        header: {},
        body: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

/**
 * 构建测试用例的请求配置
 * 移植自 YApi postmanLib.js handleParams()
 */
async function buildRequestOptions(
  iface: ApiEndpointDocument,
  tc: InterfaceCaseDocument,
  envVars: Record<string, string>,
  globalVars: Record<string, string>,
): Promise<{ url: string; method: string; headers: Record<string, string>; data?: unknown }> {
  // 处理路径参数
  let path = iface.path || '/';
  const pathParams = safeArray(tc.req_params).filter(Boolean);
  for (const p of pathParams) {
    const val = replaceVariables((p as unknown as { value?: string }).value ?? '', envVars, globalVars);
    path = path.replace(`:${p.name}`, val || `:${p.name}`);
    path = path.replace(`{${p.name}}`, val || `{${p.name}}`);
  }

  // 拼接 URL
  const baseUrl = envVars['base_url'] || 'http://localhost:3000';
  const urlObj = new URL(joinPath(baseUrl, path));

  // 处理 query 参数
  const queryParts: string[] = [];
  const reqQuery = safeArray(tc.req_query);
  for (const q of reqQuery) {
    if ((q as unknown as { enable?: boolean }).enable !== false && (q as { name?: string }).name) {
      const v = replaceVariables((q as unknown as { value?: string }).value ?? '', envVars, globalVars);
      urlObj.searchParams.append((q as { name: string }).name, v);
    }
  }

  const url = urlObj.toString();

  // 处理 headers
  const headers: Record<string, string> = {};
  const reqHeaders = safeArray(tc.req_headers);
  for (const h of reqHeaders) {
    if ((h as { name?: string }).name) {
      headers[(h as { name: string }).name] = replaceVariables(
        (h as unknown as { value?: string }).value ?? '',
        envVars,
        globalVars,
      );
    }
  }

  // 处理请求体
  let data: unknown = undefined;
  const method = iface.method || 'GET';

  if (HTTP_METHOD[method]?.request_body) {
    const reqBodyType = iface.req_body_type || 'json';

    if (reqBodyType === 'form') {
      const formData = paramsToObjectWithEnable(
        safeArray(iface.req_body_form).map(item => ({
          ...item,
          name: (item as unknown as { name?: string }).name ?? '',
          value: replaceVariables(
            (item as unknown as { value?: string }).value ?? '',
            envVars,
            globalVars,
          ),
          enable: (item as unknown as { enable?: boolean }).enable ?? true,
        })),
        (v: string) => v,
        {},
      );
      data = qs.stringify(formData);
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    } else if (reqBodyType === 'json') {
      let bodyData = tc.req_body_other || iface.req_body_other || '{}';
      bodyData = replaceVariables(bodyData, envVars, globalVars);
      // 尝试解析 JSON Schema 并生成 Mock 数据
      const parsed = isJson5(bodyData);
      if (parsed) {
        data = JSON.stringify(parsed);
      } else {
        data = bodyData;
      }
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    } else {
      data = replaceVariables(tc.req_body_other || '', envVars, globalVars);
    }
  }

  return { url, method, headers, data };
}

/**
 * 变量替换
 * 支持：{{var}}、$.path、global.name、@mock
 */
function replaceVariables(
  text: string,
  envVars: Record<string, string>,
  globalVars: Record<string, string>,
): string {
  if (!text || typeof text !== 'string') return text;

  // {{var}} 环境变量
  text = text.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_match, key: string) => {
    return envVars[key.trim()] ?? globalVars[key.trim()] ?? `{{${key.trim()}}}`;
  });

  return text;
}

// ============================================================
// 4. 单用例运行
// ============================================================

export async function runSingleCase(
  iface: ApiEndpointDocument,
  tc: InterfaceCaseDocument,
  col: InterfaceColDocument,
  envVars: Record<string, string>,
  globalVars: Record<string, string> = {},
): Promise<TestResult> {
  const logs: string[] = [];
  const startTime = Date.now();

  try {
    // 4.1 构建请求
    const opts = await buildRequestOptions(iface, tc, envVars, globalVars);
    logs.push(`[Request] ${opts.method} ${opts.url}`);

    // 4.2 执行前置脚本（如果有）
    let preScriptResult: Record<string, unknown> = {};
    if (tc.enable_script && tc.test_script) {
      logs.push(`[PreScript] Running...`);
      try {
        const scriptContext: SandboxContext = {
          assert,
          status: 0,
          body: null,
          header: opts.headers,
          records: {},
          params: {},
          log: (msg: unknown) => logs.push(`[script] ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`),
          utils: getUtilsObject(),
          axios,
          Promise,
          setTimeout,
          storage: getStorage(`case-${tc._id}`).getItem
            ? { getItem: getStorage(`case-${tc._id}`).getItem!, setItem: getStorage(`case-${tc._id}`).setItem! }
            : { getItem: () => null, setItem: () => {} },
        };
        preScriptResult = await runScriptInSandbox(tc.test_script, scriptContext, `case-${tc._id}`) as unknown as Record<string, unknown>;
        logs.push(`[PreScript] Done`);
      } catch (err: unknown) {
        logs.push(`[PreScript] Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // 4.3 发送请求
    const { res } = await httpRequestByNode({
      url: opts.url,
      method: opts.method,
      headers: opts.headers,
      data: opts.data,
    });
    const duration = Date.now() - startTime;
    logs.push(`[Response] status=${res.status}, duration=${duration}ms`);

    let body = res.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { /* ignore */ }
    }

    // 4.4 运行断言
    const asserts = runAssertions(col, tc, { status: res.status, body, headers: res.header }, logs);

    // 4.5 响应 Schema 校验
    if (col.checkResponseSchema && iface.res_body && iface.res_body_is_json_schema) {
      try {
        const schema = typeof iface.res_body === 'string' ? JSON.parse(iface.res_body) : iface.res_body;
        // 使用 ajv 进行 schema 校验
        const Ajv = require('ajv');
        const ajv = new Ajv();
        const valid = ajv.validate(schema, body);
        asserts.push({
          type: 'response-schema',
          description: 'Response body matches JSON Schema',
          expected: 'valid schema',
          actual: valid ? 'valid' : 'invalid',
          passed: valid,
        });
        if (!valid) {
          logs.push(`[Schema] Validation errors: ${JSON.stringify(ajv.errors)}`);
        }
      } catch (err: unknown) {
        asserts.push({
          type: 'response-schema',
          description: 'Response body matches JSON Schema',
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // 4.6 运行测试脚本（后脚本）
    if (tc.enable_script && tc.test_script) {
      logs.push(`[TestScript] Running...`);
      try {
        const scriptContext: SandboxContext = {
          assert,
          status: res.status,
          body,
          header: res.header,
          records: {},
          params: {},
          log: (msg: unknown) => logs.push(`[script] ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`),
          utils: getUtilsObject(),
          axios,
          Promise,
          setTimeout,
          storage: { getItem: () => null, setItem: () => {} },
        };
        await runScriptInSandbox(tc.test_script, scriptContext, `case-${tc._id}`);
        logs.push(`[TestScript] Done`);
      } catch (err: unknown) {
        asserts.push({
          type: 'custom-script',
          description: 'Test script execution',
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
        logs.push(`[TestScript] Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // 4.7 集合级脚本
    if (col.checkScript?.enable && col.checkScript?.content) {
      logs.push(`[CollectionScript] Running...`);
      try {
        const scriptContext: SandboxContext = {
          assert,
          status: res.status,
          body,
          header: res.header,
          records: {},
          params: {},
          log: (msg: unknown) => logs.push(`[collection-script] ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`),
          utils: getUtilsObject(),
          axios,
          Promise,
          setTimeout,
          storage: { getItem: () => null, setItem: () => {} },
        };
        await runScriptInSandbox(col.checkScript.content, scriptContext, `col-${col._id}`);
        asserts.push({ type: 'collection-script', description: 'Collection script passed', passed: true });
        logs.push(`[CollectionScript] Done`);
      } catch (err: unknown) {
        asserts.push({
          type: 'collection-script',
          description: 'Collection script execution',
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const allPassed = asserts.every(a => a.passed);

    return {
      caseId: tc._id,
      casename: tc.casename,
      passed: allPassed,
      status: res.status,
      asserts,
      logs,
      duration,
    };
  } catch (err: unknown) {
    return {
      caseId: tc._id,
      casename: tc.casename,
      passed: false,
      asserts: [],
      error: err instanceof Error ? err.message : String(err),
      logs,
      duration: Date.now() - startTime,
    };
  }
}

// ============================================================
// 5. 集合批量运行
// ============================================================

export async function runCollection(
  colId: number,
  environmentId: string | undefined,
  baseUrl: string | undefined,
  models: {
    InterfaceColModel: any;
    InterfaceCaseModel: any;
    ApiEndpointModel: any;
    ProjectModel: any;
    EnvironmentModel?: any;
  },
): Promise<RunCollectionResult> {
  const startTime = Date.now();

  // 5.1 加载集合
  const col = await models.InterfaceColModel.findById(colId);
  if (!col) throw new Error(`Collection ${colId} not found`);

  // 5.2 加载用例
  const cases = await models.InterfaceCaseModel.find({ col_id: colId }).sort({ index: 1 }).lean();
  if (!cases || cases.length === 0) {
    return {
      total: 0, passed: 0, failed: 0,
      duration: 0, runAt: new Date(), results: [],
    };
  }

  // 5.3 加载环境变量
  let envVars: Record<string, string> = {};
  if (environmentId) {
    const env = await models.EnvironmentModel?.findById(environmentId).lean();
    if (env && (env as unknown as { variables?: Record<string, string> }).variables) {
      envVars = (env as unknown as { variables: Record<string, string> }).variables;
    }
  }
  if (baseUrl) envVars['base_url'] = baseUrl;

  // 5.4 逐个运行用例
  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;

  for (const tc of cases) {
    try {
      // 加载接口数据
      const iface = await models.ApiEndpointModel.findById(tc.interface_id).lean();
      if (!iface) {
        results.push({
          caseId: tc._id,
          casename: tc.casename,
          passed: false,
          asserts: [],
          error: `Interface ${tc.interface_id} not found`,
          logs: [],
        });
        failed++;
        continue;
      }

      const result = await runSingleCase(iface, tc, col, envVars);
      results.push(result);
      if (result.passed) passed++; else failed++;
    } catch (err: unknown) {
      results.push({
        caseId: tc._id,
        casename: tc.casename,
        passed: false,
        asserts: [],
        error: err instanceof Error ? err.message : String(err),
        logs: [],
      });
      failed++;
    }
  }

  const duration = Date.now() - startTime;
  const runResult: RunCollectionResult = {
    total: results.length,
    passed,
    failed,
    duration,
    runAt: new Date(),
    results,
  };

  // 5.5 生成 HTML 报告
  runResult.htmlReport = generateHtmlReport(runResult, col.name);

  // 5.6 保存结果到集合
  col.testReport = JSON.stringify(runResult);
  col.lastRunResult = {
    total: runResult.total,
    passed: runResult.passed,
    failed: runResult.failed,
    duration: runResult.duration,
    runAt: runResult.runAt,
  };
  await col.save();

  return runResult;
}

// ============================================================
// 6. 测试报告生成（HTML）
// ============================================================

function generateHtmlReport(result: RunCollectionResult, colName: string): string {
  const passRate = result.total > 0 ? Math.round((result.passed / result.total) * 100) : 0;
  const statusClass = passRate === 100 ? 'pass' : passRate >= 50 ? 'warn' : 'fail';

  let rows = '';
  for (const r of result.results) {
    const statusIcon = r.passed ? '✓' : '✗';
    const statusClass2 = r.passed ? 'pass' : 'fail';
    const assertsHtml = r.asserts.map(a =>
      `<div class="${a.passed ? 'assert-pass' : 'assert-fail'}">${a.passed ? '✓' : '✗'} ${a.description}</div>`
    ).join('');
    const errorHtml = r.error ? `<div class="error">${r.error}</div>` : '';
    const logsHtml = r.logs.length > 0 ? `<div class="logs">${r.logs.map(l => `<div>${l}</div>`).join('')}</div>` : '';
    rows += `
      <tr class="${statusClass2}">
        <td>${statusIcon}</td>
        <td>${r.casename}</td>
        <td>${r.status ?? '-'}</td>
        <td>${r.duration ?? '-'}ms</td>
        <td>${assertsHtml}</td>
        <td>${errorHtml}</td>
        <td>${logsHtml}</td>
      </tr>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Test Report - ${colName}</title>
  <style>
    body { font-family: -apple-system, sans-serif; margin: 20px; background: #f5f5f5; }
    h1 { color: #333; }
    .summary { background: white; padding: 16px; border-radius: 8px; margin-bottom: 20px; }
    .pass { color: #52c41a; }
    .fail { color: #ff4d4f; }
    .warn { color: #faad14; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; }
    th { background: #001529; color: white; padding: 8px 12px; text-align: left; }
    td { padding: 8px 12px; border-bottom: 1px solid #f0f0f0; }
    .assert-pass { color: #52c41a; font-size: 12px; }
    .assert-fail { color: #ff4d4f; font-size: 12px; }
    .error { color: #ff4d4f; font-size: 12px; margin-top: 4px; }
    .logs { font-size: 11px; color: #666; margin-top: 4px; max-height: 100px; overflow-y: auto; }
  </style>
</head>
<body>
  <h1>Test Report: ${colName}</h1>
  <div class="summary">
    <p>Run at: ${result.runAt.toISOString()}</p>
    <p>Duration: ${result.duration}ms</p>
    <p>Total: ${result.total} | Passed: <span class="pass">${result.passed}</span> | Failed: <span class="fail">${result.failed}</span> | Pass Rate: <span class="${statusClass}">${passRate}%</span></p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Status</th>
        <th>Case</th>
        <th>HTTP Status</th>
        <th>Duration</th>
        <th>Assertions</th>
        <th>Error</th>
        <th>Logs</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

// ============================================================
// 7. 工具函数：提供给沙盒使用的 utils 对象
// ============================================================

function getUtilsObject(): Record<string, unknown> {
  // 延迟加载，避免启动时报错
  const utils: Record<string, unknown> = {};

  try { utils._ = require('underscore'); } catch {}
  try { utils.CryptoJS = require('crypto-js'); } catch {}
  try { utils.jsrsasign = require('jsrsasign'); } catch {}

  // Base64
  utils.base64 = (str: string) => Buffer.from(str).toString('base64');
  utils.unbase64 = (str: string) => Buffer.from(str, 'base64').toString('utf8');

  // Hash
  try {
    const crypto = require('crypto');
    utils.md5 = (str: string) => crypto.createHash('md5').update(str).digest('hex');
    utils.sha1 = (str: string) => crypto.createHash('sha1').update(str).digest('hex');
    utils.sha256 = (str: string) => crypto.createHash('sha256').update(str).digest('hex');
  } catch {}

  utils.axios = axios;

  return utils;
}
