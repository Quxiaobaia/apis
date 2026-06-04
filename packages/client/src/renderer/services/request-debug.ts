/**
 * 请求转发服务（调试用）
 * 通过 Electron IPC 将请求发送到主进程，由 Node.js http/https 模块执行
 * 彻底绕过 CORS，支持 Cookie、代理、自定义证书等
 */
import type { SendRequestPayload, SendRequestResponse } from '../../preload/index';

export interface RequestDebugConfig {
  method: string;
  url: string;
  headers: Record<string, string>;
  queryParams: Record<string, string>;
  body?: string;
  bodyType: 'json' | 'form-data' | 'x-www-form-urlencoded' | 'xml' | 'raw' | 'binary';
  formData?: Array<{ key: string; value: string; type: 'text' | 'file'; filePath?: string }>;
  timeout: number;
  proxyUrl?: string;
}

/**
 * 发送调试请求（通过主进程）
 * 这是核心方法，所有接口调试都走这里
 */
export async function sendDebugRequest(
  config: RequestDebugConfig
): Promise<SendRequestResponse> {
  const payload: SendRequestPayload = {
    method: config.method,
    url: config.url,
    headers: config.headers,
    queryParams: Object.keys(config.queryParams).length > 0 ? config.queryParams : undefined,
    body: config.body,
    bodyType: config.bodyType,
    formData: config.formData,
    timeout: config.timeout,
    proxyUrl: config.proxyUrl,
  };

  // 通过 window.api 调用主进程
  if (typeof window !== 'undefined' && window.api?.sendRequest) {
    return window.api.sendRequest(payload);
  }

  // 开发环境 fallback（非 Electron 环境，使用 fetch 降级）
  console.warn('Not in Electron environment, falling back to fetch');
  return sendDebugRequestFallback(config);
}

/**
 * 非 Electron 环境的 fallback（开发时用，受限 CORS）
 */
async function sendDebugRequestFallback(
  config: RequestDebugConfig
): Promise<SendRequestResponse> {
  const startTime = Date.now();

  try {
    const urlObj = new URL(config.url);
    if (config.queryParams) {
      for (const [key, value] of Object.entries(config.queryParams)) {
        urlObj.searchParams.set(key, value);
      }
    }

    const fetchOptions: RequestInit = {
      method: config.method,
      headers: { ...config.headers },
      signal: AbortSignal.timeout(config.timeout),
    };

    if (['POST', 'PUT', 'PATCH'].includes(config.method.toUpperCase())) {
      if (config.bodyType === 'json') {
        fetchOptions.body = config.body;
      } else if (config.bodyType === 'x-www-form-urlencoded') {
        fetchOptions.body = config.body;
      } else {
        fetchOptions.body = config.body;
      }
    }

    const res = await fetch(urlObj.toString(), fetchOptions);
    const endTime = Date.now();

    const contentType = res.headers.get('content-type') || '';
    const isBinary = !contentType.includes('text/') && !contentType.includes('application/json');

    const body = isBinary
      ? Buffer.from(await res.arrayBuffer()).toString('base64')
      : await res.text();

    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headers[key] = value;
    });

    return {
      success: true,
      data: {
        statusCode: res.status,
        statusMessage: res.statusText,
        headers,
        body: isBinary ? '' : body,
        bodyBase64: isBinary ? body : undefined,
        contentType,
        contentLength: Number(res.headers.get('content-length')) || 0,
        duration: endTime - startTime,
        timing: { start: startTime, end: endTime, duration: endTime - startTime },
        size: Number(res.headers.get('content-length')) || 0,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: { message: error.message, code: error.code },
    };
  }
}

/**
 * 格式化响应体用于展示
 */
export function formatResponseBody(
  body: string,
  contentType: string
): { type: 'json' | 'html' | 'xml' | 'image' | 'text'; content: string; formatted?: string } {
  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(body);
      return { type: 'json', content: body, formatted: JSON.stringify(parsed, null, 2) };
    } catch {
      return { type: 'text', content: body };
    }
  }

  if (contentType.includes('text/html')) {
    return { type: 'html', content: body };
  }

  if (contentType.includes('xml') || contentType.includes('text/xml')) {
    return { type: 'xml', content: body };
  }

  if (contentType.includes('image/')) {
    return { type: 'image', content: body };
  }

  return { type: 'text', content: body };
}

/**
 * 解析响应体的 data URL（用于图片预览）
 */
export function getResponseImageSrc(response: SendRequestResponse): string | null {
  if (!response.data?.bodyBase64 || !response.data?.contentType) return null;
  if (!response.data.contentType.includes('image/')) return null;
  return `data:${response.data.contentType};base64,${response.data.bodyBase64}`;
}

export default { sendDebugRequest, formatResponseBody, getResponseImageSrc };
