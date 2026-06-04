/**
 * Electron preload script
 * Exposes safe APIs to the renderer process via contextBridge
 */
import { contextBridge, ipcRenderer } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';

// ─────────────────────────────────────────────
// 类型定义（渲染进程可见）
// ─────────────────────────────────────────────
export interface SendRequestPayload {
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

export interface SendRequestResponse {
  success: boolean;
  data?: {
    statusCode: number;
    statusMessage?: string;
    headers: Record<string, string | string[]>;
    body: string;
    bodyBase64?: string;
    contentType: string;
    contentLength: number;
    duration: number;
    timing: { start: number; end: number; duration: number };
    size: number;
  };
  error?: { message: string; code?: string; errno?: string };
}

// ─────────────────────────────────────────────
// 暴露给渲染进程的 API
// ─────────────────────────────────────────────
const api = {
  // 核心：发送 HTTP 请求（通过主进程，绕过 CORS）
  sendRequest: (payload: SendRequestPayload): Promise<SendRequestResponse> =>
    ipcRenderer.invoke('send-request', payload),

  // Cookie 管理
  getCookies: (url: string): Promise<string> => ipcRenderer.invoke('get-cookies', url),
  setCookies: (url: string, cookies: Record<string, string>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('set-cookies', url, cookies),
  clearCookies: (url?: string): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('clear-cookies', url),

  // 脚本执行（Pre-request / Post-response sandbox）
  runPreScript: (script: string, context: any): Promise<any> =>
    ipcRenderer.invoke('run-pre-script', script, context),
  runPostScript: (script: string, context: any, response: any): Promise<any> =>
    ipcRenderer.invoke('run-post-script', script, context, response),

  // 应用信息
  getAppVersion: (): Promise<string> => ipcRenderer.invoke('get-app-version'),
  getPlatform: (): string => process.platform,

  // 菜单事件监听
  onMenuAction: (callback: (action: string) => void) => {
    ipcRenderer.on('menu-action', (_event, action) => callback(action));
  },
};

// 通过 contextBridge 安全暴露
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI);
    contextBridge.exposeInMainWorld('api', api);
  } catch (error) {
    console.error('Failed to expose APIs to renderer:', error);
  }
} else {
  // @ts-ignore
  window.electron = electronAPI;
  // @ts-ignore
  window.api = api;
}

export type RendererAPI = typeof api;
