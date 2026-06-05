/**
 * Global type declarations for the renderer process
 */

// Vite client types (import.meta.env)
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  [key: string]: any;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Electron preload API
interface Window {
  electron: typeof import('@electron-toolkit/preload').electronAPI;
  api: {
    sendRequest: (payload: import('../preload/index').SendRequestPayload) => Promise<import('../preload/index').SendRequestResponse>;
    getCookies: (url: string) => Promise<string>;
    setCookies: (url: string, cookies: Record<string, string>) => Promise<{ success: boolean }>;
    clearCookies: (url?: string) => Promise<{ success: boolean }>;
    getAppVersion: () => Promise<string>;
    getPlatform: () => string;
    onMenuAction: (callback: (action: string) => void) => void;
  };
}
