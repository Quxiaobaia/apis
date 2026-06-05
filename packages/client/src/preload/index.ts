/**
 * Electron preload script
 * Exposes safe APIs to renderer via contextBridge
 */
import { contextBridge, ipcRenderer } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';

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

const api = {
  sendRequest: (payload: SendRequestPayload): Promise<SendRequestResponse> =>
    ipcRenderer.invoke('send-request', payload),

  getCookies: (url: string): Promise<string> => ipcRenderer.invoke('get-cookies', url),
  setCookies: (url: string, cookies: Record<string, string>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('set-cookies', url, cookies),
  clearCookies: (url?: string): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('clear-cookies', url),

  getAppVersion: (): Promise<string> => ipcRenderer.invoke('get-app-version'),
  getPlatform: (): string => process.platform,

  onMenuAction: (callback: (action: string) => void) => {
    ipcRenderer.on('menu-action', (_event, action) => callback(action));
  },
};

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
