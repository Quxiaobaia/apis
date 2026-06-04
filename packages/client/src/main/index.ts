/**
 * Electron main process entry
 * 核心功能：通过 Node.js http/https 模块发送 HTTP 请求，绕过 CORS
 */
import { app, shell, BrowserWindow, ipcMain, session } from 'electron';
import { join } from 'path';
import { URL } from 'url';
import { http, https } from 'follow-redirects';
import { IncomingHttpHeaders } from 'http';
import FormData from 'form-data';
import { Readable } from 'stream';
import { electronApp, optimizer, is } from '@electron-toolkit/utils';

// ─────────────────────────────────────────────
// 类型定义
// ─────────────────────────────────────────────
interface SendRequestPayload {
  method: string;
  url: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: string;
  bodyType?: 'json' | 'form-data' | 'x-www-form-urlencoded' | 'xml' | 'raw' | 'binary';
  formData?: Array<{ key: string; value: string; type: 'text' | 'file'; filePath?: string }>;
  timeout?: number;
  proxyUrl?: string;
  cookies?: string;
}

interface SendRequestResponse {
  statusCode: number;
  statusMessage?: string;
  headers: IncomingHttpHeaders;
  body: string;
  bodyBase64?: string; // binary 类型时返回 base64
  contentType: string;
  contentLength: number;
  duration: number;
  timing: { start: number; end: number; duration: number };
  redirectHistory?: string[];
  size: number;
}

// ─────────────────────────────────────────────
// HTTP 请求核心实现
// ─────────────────────────────────────────────
function sendHttpRequest(payload: SendRequestPayload): Promise<SendRequestResponse> {
  return new Promise((resolve, reject) => {
    const {
      method = 'GET',
      headers: rawHeaders = {},
      body: rawBody,
      bodyType = 'raw',
      formData: rawFormData,
      timeout = 30000,
    } = payload;

    // 构建 URL（合并 queryParams）
    let finalUrl = payload.url;
    if (payload.queryParams) {
      const urlObj = new URL(finalUrl);
      for (const [key, value] of Object.entries(payload.queryParams)) {
        urlObj.searchParams.set(key, value);
      }
      finalUrl = urlObj.toString();
    }

    const urlObj = new URL(finalUrl);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;

    // 构建请求头
    const headers: Record<string, string> = { ...rawHeaders };
    // 移除 host 让 http 模块自动设置
    delete headers.host;
    delete headers.Host;

    // 构建请求体
    let bodyStream: Readable | undefined;
    let bodyLength = 0;

    if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && rawBody !== undefined) {
      if (bodyType === 'json') {
        headers['content-type'] = headers['content-type'] || 'application/json';
        const bodyStr = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
        bodyLength = Buffer.byteLength(bodyStr);
        headers['content-length'] = String(bodyLength);
        bodyStream = Readable.from(Buffer.from(bodyStr));
      } else if (bodyType === 'form-data' && rawFormData) {
        // 使用 form-data 包构建 multipart
        const form = new FormData();
        for (const field of rawFormData) {
          if (field.type === 'file' && field.filePath) {
            form.append(field.key, require('fs').createReadStream(field.filePath));
          } else {
            form.append(field.key, field.value);
          }
        }
        // form-data 会自动设置 content-type 和 boundary
        const formHeaders = form.getHeaders();
        Object.assign(headers, formHeaders);
        bodyStream = form;
      } else if (bodyType === 'x-www-form-urlencoded') {
        headers['content-type'] = 'application/x-www-form-urlencoded';
        const bodyStr = typeof rawBody === 'string' ? rawBody : String(rawBody);
        bodyLength = Buffer.byteLength(bodyStr);
        headers['content-length'] = String(bodyLength);
        bodyStream = Readable.from(Buffer.from(bodyStr));
      } else {
        // raw / xml / binary / text
        const bodyStr = typeof rawBody === 'string' ? rawBody : String(rawBody);
        const contentType =
          bodyType === 'xml' ? 'application/xml' : headers['content-type'] || 'text/plain';
        headers['content-type'] = contentType;
        bodyLength = Buffer.byteLength(bodyStr);
        headers['content-length'] = String(bodyLength);
        bodyStream = Readable.from(Buffer.from(bodyStr));
      }
    }

    const startTime = Date.now();

    const reqOptions = {
      method: method.toUpperCase(),
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      headers,
      timeout,
      maxRedirects: 5,
      // 代理（简单 HTTP 代理支持）
      ...(payload.proxyUrl
        ? {
            proxy: {
              host: new URL(payload.proxyUrl).hostname,
              port: Number(new URL(payload.proxyUrl).port) || 80,
            },
          }
        : {}),
    };

    const req = client.request(reqOptions, (res) => {
      const chunks: Buffer[] = [];
      let totalSize = 0;

      res.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
        totalSize += chunk.length;
      });

      res.on('end', () => {
        const endTime = Date.now();
        const bodyBuffer = Buffer.concat(chunks);
        const contentType = res.headers['content-type'] || '';

        // 判断是否为二进制内容
        const isBinary =
          !contentType.includes('application/json') &&
          !contentType.includes('text/') &&
          !contentType.includes('application/xml') &&
          !contentType.includes('application/javascript') &&
          !contentType.includes('application/x-www-form-urlencoded');

        const response: SendRequestResponse = {
          statusCode: res.statusCode || 0,
          statusMessage: res.statusMessage,
          headers: res.headers,
          body: isBinary ? '' : bodyBuffer.toString('utf-8'),
          contentType,
          contentLength: totalSize,
          duration: endTime - startTime,
          timing: { start: startTime, end: endTime, duration: endTime - startTime },
          size: totalSize,
        };

        if (isBinary) {
          response.bodyBase64 = bodyBuffer.toString('base64');
        }

        resolve(response);
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Request timeout after ${timeout}ms`));
    });

    req.on('error', (err) => {
      reject(err);
    });

    // 发送请求体
    if (bodyStream) {
      bodyStream.pipe(req);
    } else {
      req.end();
    }
  });
}

// ─────────────────────────────────────────────
// Cookie 管理（通过 Electron session）
// �─────────────────────────────────────────────
async function getCookies(url: string): Promise<string> {
  try {
    const parsedUrl = new URL(url);
    const cookies = await session.defaultSession.cookies.get({
      domain: parsedUrl.hostname,
      secure: parsedUrl.protocol === 'https:',
    });
    return cookies.map((c) => `${c.name}=${c.value}`).join('; ');
  } catch {
    return '';
  }
}

async function setCookies(url: string, cookieHeader: string): Promise<void> {
  try {
    const parsedUrl = new URL(url);
    const cookies = cookieHeader.split(';').map((c) => c.trim());
    for (const cookie of cookies) {
      const [name, ...valueParts] = cookie.split('=');
      if (!name) continue;
      await session.defaultSession.cookies.set({
        url: `${parsedUrl.protocol}//${parsedUrl.host}`,
        name: name.trim(),
        value: valueParts.join('='),
      });
    }
  } catch {
    // ignore
  }
}

// ─────────────────────────────────────────────
// 窗口创建
// ─────────────────────────────────────────────
function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    title: 'APIs - API Management Platform',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

// ─────────────────────────────────────────────
// App 生命周期 + IPC 注册
// ─────────────────────────────────────────────
app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.apis.platform');

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  // ════════════════════════════════════════════
  // IPC: 发送 HTTP 请求（核心功能）
  // ════════════════════════════════════════════
  ipcMain.handle('send-request', async (_event, payload: SendRequestPayload) => {
    try {
      // 自动注入 Cookie
      if (!payload.headers?.['Cookie'] && !payload.headers?.['cookie']) {
        const cookies = await getCookies(payload.url);
        if (cookies) {
          payload.headers = { ...payload.headers, Cookie: cookies };
        }
      }

      const response = await sendHttpRequest(payload);

      // 保存响应中的 Cookie
      const setCookie = response.headers['set-cookie'];
      if (setCookie) {
        await setCookies(payload.url, setCookie.join('; '));
      }

      return { success: true, data: response };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code,
          errno: error.errno,
        },
      };
    }
  });

  // ════════════════════════════════════════════
  // IPC: 获取 Cookie
  // ════════════════════════════════════════════
  ipcMain.handle('get-cookies', async (_event, url: string) => {
    const cookies = await getCookies(url);
    return cookies;
  });

  // ════════════════════════════════════════════
  // IPC: 设置 Cookie
  // ════════════════════════════════════════════
  ipcMain.handle(
    'set-cookies',
    async (_event, url: string, cookies: Record<string, string>) => {
      try {
        const parsedUrl = new URL(url);
        for (const [name, value] of Object.entries(cookies)) {
          await session.defaultSession.cookies.set({
            url: `${parsedUrl.protocol}//${parsedUrl.host}`,
            name,
            value,
          });
        }
        return { success: true };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  );

  // ════════════════════════════════════════════
  // IPC: 清除 Cookie
  // ════════════════════════════════════════════
  ipcMain.handle('clear-cookies', async (_event, url?: string) => {
    if (url) {
      const parsedUrl = new URL(url);
      await session.defaultSession.cookies.removeAll({ domain: parsedUrl.hostname });
    } else {
      await session.defaultSession.cookies.clearStorageData();
    }
    return { success: true };
  });

  // ════════════════════════════════════════════
  // IPC: 获取应用版本
  // ════════════════════════════════════════════
  ipcMain.handle('get-app-version', () => {
    return app.getVersion();
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
