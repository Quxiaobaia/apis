/**
 * YApi 常量定义
 * 迁移自 yapi/client/constants/variable.js
 */

// 分页
export const PAGE_LIMIT = 10;
export const NAME_LIMIT = 100;

// HTTP 请求头
export const HTTP_REQUEST_HEADER = [
  'Accept',
  'Accept-Charset',
  'Accept-Encoding',
  'Accept-Language',
  'Accept-Ranges',
  'Authorization',
  'Cache-Control',
  'Connection',
  'Cookie',
  'Content-Length',
  'Content-Type',
  'Date',
  'Expect',
  'From',
  'Host',
  'If-Match',
  'If-Modified-Since',
  'If-None-Match',
  'If-Range',
  'If-Unmodified-Since',
  'Max-Forwards',
  'Pragma',
  'Proxy-Authorization',
  'Range',
  'Referer',
  'TE',
  'Upgrade',
  'User-Agent',
  'Via',
  'Warning',
];

// HTTP 方法配置
interface HttpMethodConfig {
  request_body: boolean;
  default_tab: string;
}

export const HTTP_METHOD: Record<string, HttpMethodConfig> = {
  GET: { request_body: false, default_tab: 'query' },
  POST: { request_body: true, default_tab: 'body' },
  PUT: { request_body: true, default_tab: 'body' },
  DELETE: { request_body: false, default_tab: 'query' },
  HEAD: { request_body: false, default_tab: 'query' },
  OPTIONS: { request_body: false, default_tab: 'query' },
  PATCH: { request_body: true, default_tab: 'body' },
};

// HTTP 方法颜色映射
export const METHOD_COLOR: Record<string, string> = {
  GET: '#61affe',
  POST: '#49cc90',
  PUT: '#fca130',
  DELETE: '#f93e3e',
  PATCH: '#50e3c2',
  HEAD: '#9012fe',
  OPTIONS: '#0d5aa7',
};

// 项目颜色
export const PROJECT_COLOR: Record<string, string> = {
  blue: '#2395f1',
  green: '#57cf27',
  yellow: '#fca130',
  red: '#f93e3e',
  pink: '#ff69b4',
  cyan: '#00bcd4',
  gray: '#9e9e9e',
  purple: '#9c27b0',
};

// 项目图标列表
export const PROJECT_ICON: string[] = [
  'project',
  'star',
  'heart',
  'fire',
  'thunderbolt',
  'rocket',
  'crown',
  'trophy',
  'gift',
  'bulb',
  'compass',
  'flag',
  'safety',
  'key',
  'lock',
  'unlock',
  'tool',
  'api',
  'cloud',
  'database',
  'global',
  'home',
  'bank',
  'shop',
  'car',
  'coffee',
  'smile',
  'team',
  'solution',
  'experiment',
  'dashboard',
  'control',
  'file',
  'folder',
  'mail',
  'message',
  'notification',
  'phone',
  'calendar',
  'book',
  'read',
  'edit',
  'copy',
  'switcher',
  'cluster',
  'deployment-unit',
];

// Mock 数据源
export const MOCK_SOURCE: string[] = [
  '@string',
  '@natural',
  '@float',
  '@boolean',
  '@url',
  '@email',
  '@date',
  '@datetime',
  '@now',
  '@name',
  '@cname',
  '@city',
  '@province',
  '@address',
  '@ip',
  '@domain',
  '@title',
  '@sentence',
  '@paragraph',
  '@image',
  '@color',
  '@guid',
  '@id',
  '@zip',
  '@phone',
  '@mobile',
  '@integer',
  '@character',
  '@word',
  '@first',
  '@last',
  '@county',
  '@range',
];

// IP 正则
export const IP_REGEXP = /^(\d{1,3}\.){3}\d{1,3}$/;

// 帮助文档链接
export const DOC_HREF = 'https://hellosean1025.github.io/yapi/documents/adv_mock.html';

// 权限角色
export const ROLES: Record<string, number> = {
  admin: 0,
  owner: 10,
  dev: 20,
  guest: 30,
  member: 40,
};

// 角色标签名
export const ROLE_LABELS: Record<string, string> = {
  admin: '管理员',
  owner: '创建者',
  dev: '开发者',
  guest: '访客',
  member: '成员',
};
