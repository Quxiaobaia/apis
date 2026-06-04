import vm from 'vm';

/**
 * 断言类型定义
 */
export type AssertType =
  | 'status-code'      // 状态码等于
  | 'status-code-range' // 状态码范围
  | 'response-body-eq'  // 响应体等于
  | 'response-body-contains' // 响应体包含
  | 'response-body-match'   // 响应体正则匹配
  | 'response-time-lt'      // 响应时间小于
  | 'header-eq'             // 响应头等于
  | 'header-exists'         // 响应头存在
  | 'json-path-eq'         // JSON Path 值等于
  | 'json-path-exists';     // JSON Path 存在

/**
 * 断言结果
 */
export interface AssertResult {
  passed: boolean;
  message: string;
  actual?: unknown;
  expected?: unknown;
}

/**
 * 运行单个断言
 */
export function runAssert(
  assertType: AssertType,
  expected: string,
  response: {
    status: number;
    body: unknown;
    headers: Record<string, string>;
    responseTime: number;
  }
): AssertResult {
  try {
    switch (assertType) {
      case 'status-code': {
        const expectedCode = parseInt(expected, 10);
        return {
          passed: response.status === expectedCode,
          message: `Status code ${response.status} ${response.status === expectedCode ? '===' : '!=='} ${expectedCode}`,
          actual: response.status,
          expected: expectedCode,
        };
      }

      case 'status-code-range': {
        const [min, max] = expected.split('-').map(Number);
        const passed = response.status >= min && response.status <= max;
        return {
          passed,
          message: `Status code ${response.status} is ${passed ? 'within' : 'outside'} range ${expected}`,
          actual: response.status,
          expected,
        };
      }

      case 'response-body-eq': {
        const actualStr = typeof response.body === 'string'
          ? response.body
          : JSON.stringify(response.body);
        const expectedStr = expected;
        return {
          passed: actualStr === expectedStr,
          message: `Response body ${passedMessage(actualStr === expectedStr)} equal`,
          actual: actualStr.slice(0, 200),
          expected: expectedStr.slice(0, 200),
        };
      }

      case 'response-body-contains': {
        const bodyStr = typeof response.body === 'string'
          ? response.body
          : JSON.stringify(response.body);
        const passed = bodyStr.includes(expected);
        return {
          passed,
          message: `Response body ${passed ? 'contains' : 'does not contain'} "${expected}"`,
          actual: bodyStr.slice(0, 200),
        };
      }

      case 'response-body-match': {
        const regex = new RegExp(expected);
        const bodyStr = typeof response.body === 'string'
          ? response.body
          : JSON.stringify(response.body);
        const passed = regex.test(bodyStr);
        return {
          passed,
          message: `Response body ${passed ? 'matches' : 'does not match'} pattern "${expected}"`,
          actual: bodyStr.slice(0, 200),
        };
      }

      case 'response-time-lt': {
        const maxTime = parseInt(expected, 10);
        const passed = response.responseTime < maxTime;
        return {
          passed,
          message: `Response time ${response.responseTime}ms ${passed ? '<' : '>='} ${maxTime}ms`,
          actual: response.responseTime,
          expected: maxTime,
        };
      }

      case 'header-eq': {
        const [key, value] = expected.split(':').map(s => s.trim());
        const actualValue = response.headers[key.toLowerCase()];
        return {
          passed: actualValue === value,
          message: `Header "${key}" = "${actualValue}" ${actualValue === value ? '===' : '!=='} "${value}"`,
          actual: actualValue,
          expected: value,
        };
      }

      case 'header-exists': {
        const key = expected.trim().toLowerCase();
        const exists = Object.keys(response.headers).some(h => h.toLowerCase() === key);
        return {
          passed: exists,
          message: `Header "${expected}" ${exists ? 'exists' : 'does not exist'}`,
        };
      }

      case 'json-path-eq': {
        const [path, expectedValue] = expected.split('=').map(s => s.trim());
        const actualValue = getJsonPath(response.body, path);
        return {
          passed: String(actualValue) === expectedValue,
          message: `JSON Path "${path}" = "${actualValue}" ${String(actualValue) === expectedValue ? '===' : '!=='} "${expectedValue}"`,
          actual: actualValue,
          expected: expectedValue,
        };
      }

      case 'json-path-exists': {
        const path = expected.trim();
        const value = getJsonPath(response.body, path);
        const exists = value !== undefined;
        return {
          passed: exists,
          message: `JSON Path "${path}" ${exists ? 'exists' : 'does not exist'}`,
          actual: value,
        };
      }

      default:
        return { passed: false, message: `Unknown assert type: ${assertType}` };
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { passed: false, message: `Assert error: ${error.message}` };
  }
}

function passedMessage(passed: boolean): string {
  return passed ? '' : 'does not';
}

/**
 * 简单的 JSON Path 实现
 * 支持: $.data.id, $.users[0].name
 */
function getJsonPath(obj: unknown, path: string): unknown {
  try {
    // 使用 vm 安全地执行 JSON Path
    const script = new vm.Script(`result = ${path.replace(/^\$\./, 'obj.')}`);
    const context = vm.createContext({ obj, result: undefined });
    script.runInContext(context);
    return (context as Record<string, unknown>).result;
  } catch {
    return undefined;
  }
}
