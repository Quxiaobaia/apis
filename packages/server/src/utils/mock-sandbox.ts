/**
 * Mock 脚本沙盒执行
 * 移植自 YApi server/utils/sandbox.js + commons.js handleMockScript()
 *
 * 使用 Node.js 原生 vm 模块（safeify 已不再维护）
 */
import { Script, createContext } from 'vm';
import Mock from 'mockjs';

interface MockContext {
  header: Record<string, any>;
  query: Record<string, any>;
  body: any;
  mockJson: any;
  params: Record<string, any>;
  resHeader: Record<string, any>;
  httpCode: number;
  delay: number;
  cookie: Record<string, string>;
  Random: typeof Mock.Random;
  [key: string]: any;
}

interface MockResult {
  mockJson: any;
  resHeader: Record<string, any>;
  httpCode: number;
  delay: number;
  [key: string]: any;
}

/**
 * 在沙盒中执行脚本
 * 移植自 YApi sandbox.js
 */
function executeSandbox(context: MockContext, script: string): MockResult {
  const sandbox = { ...context, Random: Mock.Random };
  const vmContext = createContext(sandbox);
  const wrappedScript = `(function() { ${script}; return this; })()`;

  const compiled = new Script(wrappedScript, {
    filename: 'mock-script',
    timeout: 3000,
  });

  return compiled.runInContext(vmContext);
}

/**
 * 处理项目级 Mock 脚本
 * 移植自 YApi commons.js handleMockScript()
 *
 * 用户可通过项目设置中的 project_mock_script 自定义 Mock 响应：
 * - 修改 mockJson (响应数据)
 * - 修改 resHeader (自定义响应头)
 * - 修改 httpCode (HTTP 状态码)
 * - 修改 delay (延迟时间 ms)
 */
export function handleMockScript(
  script: string,
  context: {
    header: Record<string, any>;
    query: Record<string, any>;
    body: any;
    mockJson: any;
    resHeader: Record<string, any>;
    httpCode: number;
    delay: number;
    cookie?: string;
  },
): void {
  const sandbox: MockContext = {
    header: context.header,
    query: context.query,
    body: context.body,
    mockJson: context.mockJson,
    params: { ...context.query, ...(typeof context.body === 'object' ? context.body : {}) },
    resHeader: context.resHeader,
    httpCode: context.httpCode,
    delay: context.delay,
    cookie: {},
    Random: Mock.Random,
  };

  // 解析 Cookie header
  if (context.cookie && typeof context.cookie === 'string') {
    context.cookie.split(';').forEach((c: string) => {
      const parts = c.split('=');
      sandbox.cookie[parts[0].trim()] = (parts[1] || '').trim();
    });
  }

  try {
    const result = executeSandbox(sandbox, script);
    result.delay = isNaN(result.delay) ? 0 : +result.delay;

    context.mockJson = result.mockJson;
    context.resHeader = result.resHeader;
    context.httpCode = result.httpCode;
    context.delay = result.delay;
  } catch (e: any) {
    console.error('[MockScript] Error:', e.message);
  }
}
