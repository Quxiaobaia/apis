/**
 * Data Import Service
 * Import APIs from OpenAPI, Postman, HAR, YApi JSON formats
 * Aligned with YApi import plugins
 */
import { ApiEndpointModel, ApiGroupModel } from '../models';
import type { ImportMode } from './handle-import-data.service';
import { handleImportData } from './handle-import-data.service';
import type { ApiEndpointDocument } from '../models';

type JsonObj = Record<string, unknown>;

export interface ImportOptions {
  projectId: number;
  groupId?: number;
  mode?: ImportMode;  // 'normal' | 'good' | 'merge'
  basePath?: string;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  existed: number;
  failed: number;
  errors: string[];
  endpoints: Array<{ name: string; method: string; path: string }>;
}

/**
 * Import from OpenAPI/Swagger 2.0 or 3.x specification
 * Supports YApi-style fields (reqQuery, reqHeaders, reqParams, reqBodyForm, reqBodyOther, resBody)
 */
export async function importFromOpenApi(
  spec: Record<string, unknown>,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, existed: 0, failed: 0, errors: [], endpoints: [] };
  const apis: any[] = [];
  const cats: any[] = [];

  try {
    const paths = spec.paths as Record<string, JsonObj> || {};
    const basePath = (spec as any).basePath || '';

    // Collect tags for categories
    const tagDescriptions = new Map<string, string>();
    for (const tag of (spec.tags as JsonObj[] || [])) {
      tagDescriptions.set(tag.name as string, tag.description as string || '');
    }

    // Handle OpenAPI 3.x -> Swagger 2.0 conversion if needed
    const openapiVersion = spec.openapi as string;
    if (openapiVersion && openapiVersion.startsWith('3.')) {
      convertOAS3ToSwagger2(spec);
    }

    // Process paths
    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods as Record<string, unknown>)) {
        if (!['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method.toLowerCase())) {
          continue;
        }
        const op = operation as Record<string, unknown>;
        const name = (op.summary as string) || (op.operationId as string) || `${method.toUpperCase()} ${path}`;

        // Extract parameters
        const reqParams: Array<{ name: string; desc: string; example: string }> = [];
        const reqQuery: Array<{ name: string; value: string; desc: string; required: string }> = [];
        const reqHeaders: Array<{ name: string; value: string; desc: string; required: string }> = [];
        const parameters = (op.parameters as JsonObj[]) || [];

        for (const p of parameters) {
          if (p.in === 'path') {
            reqParams.push({
              name: p.name as string,
              desc: p.description as string || '',
              example: (p.example as string) || '',
            });
          } else if (p.in === 'query') {
            reqQuery.push({
              name: p.name as string,
              value: (p.example as string) || '',
              desc: p.description as string || '',
              required: p.required ? '1' : '0',
            });
          } else if (p.in === 'header') {
            reqHeaders.push({
              name: p.name as string,
              value: (p.example as string) || '',
              desc: p.description as string || '',
              required: p.required ? '1' : '0',
            });
          }
        }

        // Extract request body
        let reqBodyType = 'json';
        let reqBodyForm: Array<{ name: string; type: string; desc: string; required: string; example: string; value: string }> = [];
        let reqBodyOther = '';
        let reqBodyIsJsonSchema = false;

        const rb = (op.requestBody || {}) as Record<string, unknown>;
        const rbContent = (rb.content || {}) as Record<string, JsonObj>;

        if (rbContent['application/json']) {
          reqBodyType = 'json';
          const schema = rbContent['application/json'].schema as Record<string, unknown> || {};
          reqBodyOther = JSON.stringify(schema, null, 2);
          reqBodyIsJsonSchema = true;
        } else if (rbContent['application/x-www-form-urlencoded'] || rbContent['multipart/form-data']) {
          reqBodyType = 'form';
          const contentType = rbContent['application/x-www-form-urlencoded'] ? 'application/x-www-form-urlencoded' : 'multipart/form-data';
          const schema = rbContent[contentType].schema as Record<string, unknown> || {};
          const props = (schema.properties || {}) as Record<string, JsonObj>;
          const requiredFields = (schema.required as string[]) || [];
          for (const [propName, propSchema] of Object.entries(props)) {
            reqBodyForm.push({
              name: propName,
              type: propSchema.type === 'integer' || propSchema.type === 'number' ? 'text' : 'text',
              desc: propSchema.description as string || '',
              required: requiredFields.includes(propName) ? '1' : '0',
              example: String(propSchema.example || ''),
              value: String(propSchema.example || ''),
            });
          }
        } else if (rbContent['text/plain']) {
          reqBodyType = 'text';
          reqBodyOther = (rbContent['text/plain'].example as string) || '';
        }

        // Extract responses
        let resBodyType = 'json';
        let resBody = '';
        let resBodyIsJsonSchema = false;

        const respObj = op.responses as Record<string, JsonObj> || {};
        for (const [code, resp] of Object.entries(respObj)) {
          const r = resp as Record<string, unknown>;
          const content = (r.content as Record<string, JsonObj>) || {};
          if (content['application/json']) {
            const schema = content['application/json'].schema as Record<string, unknown> || {};
            resBody = JSON.stringify(schema, null, 2);
            resBodyIsJsonSchema = true;
            resBodyType = 'json';
            break;
          }
        }

        // Extract tags for category
        const tags = op.tags as string[] || [];
        const catname = tags[0] || '';

        apis.push({
          title: name,
          desc: op.description as string || '',
          method: method.toUpperCase(),
          path,
          catname,
          req_params: reqParams,
          req_query: reqQuery,
          req_headers: reqHeaders,
          req_body_type: reqBodyType,
          req_body_form: reqBodyForm,
          req_body_other: reqBodyOther,
          req_body_is_json_schema: reqBodyIsJsonSchema,
          res_body_type: resBodyType,
          res_body: resBody,
          res_body_is_json_schema: resBodyIsJsonSchema,
          markdown: (op.description as string) || '',
          tag: tags,
        });
      }
    }

    // Build cats from tags
    for (const [tagName, tagDesc] of tagDescriptions) {
      cats.push({ name: tagName, desc: tagDesc });
    }

    // Use handleImportData for three-way merge
    const importResult = await handleImportData(apis, cats, {
      projectId: options.projectId,
      selectCatId: options.groupId,
      basePath: basePath || options.basePath,
      mode: options.mode || 'normal',
    });

    result.imported = importResult.success;
    result.existed = importResult.existed;
    result.failed = importResult.failed;
    result.errors = importResult.errors;
    result.endpoints = apis.map(a => ({ name: a.title, method: a.method, path: a.path }));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Convert OpenAPI 3.x to Swagger 2.0 format
 * Ported from YApi yapi-plugin-import-swagger/run.js openapi2swagger()
 */
function convertOAS3ToSwagger2(spec: Record<string, unknown>): void {
  // Move requestBody.content to parameters
  const paths = spec.paths as Record<string, JsonObj> || {};
  for (const [path, methods] of Object.entries(paths)) {
    for (const [method, operation] of Object.entries(methods as Record<string, unknown>)) {
      const op = operation as Record<string, unknown>;
      const rb = op.requestBody as Record<string, unknown> || {};
      const content = rb.content as Record<string, JsonObj> || {};

      if (content['application/json']) {
        (op as any).parameters = (op.parameters as any[]) || [];
        (op as any).parameters.push({
          name: 'body',
          in: 'body',
          required: rb.required !== false,
          schema: content['application/json'].schema,
        });
        delete op.requestBody;
      }

      // Move responses.content to responses directly
      const responses = op.responses as Record<string, JsonObj> || {};
      for (const [code, resp] of Object.entries(responses)) {
        const r = resp as Record<string, unknown>;
        const respContent = r.content as Record<string, JsonObj> || {};
        if (respContent['application/json']) {
          r.schema = respContent['application/json'].schema;
          delete r.content;
        }
      }
    }
  }
}

/**
 * Import from Postman Collection v2.1
 * Ported from yapi-plugin-import-postman/client.js
 */
export async function importFromPostman(
  collection: Record<string, unknown>,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, existed: 0, failed: 0, errors: [], endpoints: [] };
  const apis: any[] = [];
  const cats: any[] = [];
  const folderMap = new Map<string, string>();

  try {
    const items = collection.item as JsonObj[] || [];

    // Build folder map
    function buildFolderMap(items: JsonObj[], parentName?: string) {
      for (const item of items) {
        if (item.item && Array.isArray(item.item)) {
          const fullName = parentName ? `${parentName}/${item.name}` : item.name as string;
          folderMap.set(item._postman_id as string || item.id as string || '', fullName);
          buildFolderMap(item.item as JsonObj[], fullName);
        }
      }
    }
    buildFolderMap(items);

    async function processItems(
      items: JsonObj[],
      groupName?: string
    ) {
      for (const item of items) {
        // Folder/group
        if (item.item && Array.isArray(item.item)) {
          await processItems(item.item as JsonObj[], item.name as string);
          continue;
        }

        // Request item
        const req = (item.request || {}) as Record<string, unknown>;
        const url = (req.url || {}) as Record<string, unknown>;
        const method = (req.method as string) || 'GET';

        // Parse URL
        let path = '';
        if (typeof url === 'string') {
          try {
            const urlObj = new URL(url);
            path = urlObj.pathname + urlObj.search;
          } catch {
            path = url;
          }
        } else {
          path = (url.path as string) || (url.raw as string) || '/';
        }

        // Remove {{variable}} from path
        path = path.replace(/\{\{[^}]+\}\}/g, '');

        const name = (item.name as string) || `${method} ${path}`;

        // Extract headers
        const reqHeaders: Array<{ name: string; value: string; desc: string; required: string }> = [];
        const reqHeadersRaw = req.header as JsonObj[] || [];
        let contentType = '';
        for (const h of reqHeadersRaw) {
          if (h.key && (h.key as string).toLowerCase() !== 'content-type') {
            reqHeaders.push({
              name: h.key as string,
              value: (h.value as string) || '',
              desc: '',
              required: '0',
            });
          }
          if ((h.key as string).toLowerCase() === 'content-type') {
            contentType = h.value as string || '';
          }
        }

        // Determine req_body_type
        let reqBodyType = 'json';
        let reqBodyForm: Array<{ name: string; type: string; desc: string; required: string; example: string; value: string }> = [];
        let reqBodyOther = '';

        const dataMode = req.body as Record<string, unknown> || {};
        if (dataMode.mode === 'urlencoded' || dataMode.mode === 'params') {
          reqBodyType = 'form';
          const params = (dataMode.urlencoded || dataMode.params) as JsonObj[] || [];
          for (const p of params) {
            reqBodyForm.push({
              name: p.key as string || '',
              type: 'text',
              desc: '',
              required: '0',
              example: (p.value as string) || '',
              value: (p.value as string) || '',
            });
          }
        } else if (dataMode.mode === 'raw') {
          const rawData = dataMode.raw as string || '';
          if (contentType.includes('json')) {
            reqBodyType = 'json';
            try {
              const json = JSON.parse(rawData);
              reqBodyOther = JSON.stringify(json, null, 2);
            } catch {
              reqBodyOther = rawData;
            }
          } else {
            reqBodyType = 'text';
            reqBodyOther = rawData;
          }
        }

        // Extract responses
        let resBodyType = 'json';
        let resBody = '';
        const responses = item.response as JsonObj[] || [];
        if (responses.length > 0) {
          const resp = responses[0];
          const respBody = (resp.body as string) || '';
          try {
            const json = JSON.parse(respBody);
            resBody = JSON.stringify(json, null, 2);
            resBodyType = 'json';
          } catch {
            resBody = respBody;
            resBodyType = 'text';
          }
        }

        // Get category name from folder
        const parentId = item.parentId as string || '';
        const catname = groupName || folderMap.get(parentId) || '';

        if (catname && !cats.find(c => c.name === catname)) {
          cats.push({ name: catname, desc: '' });
        }

        apis.push({
          title: name,
          desc: (item.description as string) || '',
          method: method.toUpperCase(),
          path,
          catname,
          req_query: [],
          req_headers: reqHeaders,
          req_body_type: reqBodyType,
          req_body_form: reqBodyForm,
          req_body_other: reqBodyOther,
          req_body_is_json_schema: false,
          res_body_type: resBodyType,
          res_body: resBody,
          res_body_is_json_schema: false,
          markdown: '',
          tag: catname ? [catname] : [],
        });
      }
    }

    await processItems(items);

    // Use handleImportData for three-way merge
    const importResult = await handleImportData(apis, cats, {
      projectId: options.projectId,
      selectCatId: options.groupId,
      mode: options.mode || 'normal',
    });

    result.imported = importResult.success;
    result.existed = importResult.existed;
    result.failed = importResult.failed;
    result.errors = importResult.errors;
    result.endpoints = apis.map(a => ({ name: a.title, method: a.method, path: a.path }));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Import from HAR (HTTP Archive) format
 * Ported from yapi-plugin-import-har/client.js
 */
export async function importFromHar(
  harData: Record<string, unknown>,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, existed: 0, failed: 0, errors: [], endpoints: [] };
  const apis: any[] = [];
  const cats: any[] = [];

  try {
    const logData = (harData.log || {}) as any;
    const entries: any[] = (logData.entries || []) as any[];

    for (const entry of entries) {
      const request = entry.request as Record<string, unknown> || {};
      const response = entry.response as Record<string, unknown> || {};

      // Only process JSON responses (HAR import filter)
      const contentType = (response.content as Record<string, unknown>)?.mimeType as string || '';
      if (!contentType.includes('json')) {
        continue;
      }

      const method = (request.method as string) || 'GET';

      // Parse URL
      const urlStr = request.url as string || '';
      let path = urlStr;
      try {
        const urlObj = new URL(urlStr);
        path = urlObj.pathname + urlObj.search;
      } catch {
        // Use as-is
      }

      // Remove {{variable}} from path
      path = path.replace(/\{\{[^}]+\}\}/g, '');

      const name = `${method} ${path}`;

      // Extract query parameters
      const reqQuery: Array<{ name: string; value: string; desc: string; required: string }> = [];
      const queryString = (request.queryString as JsonObj[]) || [];
      for (const q of queryString) {
        reqQuery.push({
          name: q.name as string || '',
          value: (q.value as string) || '',
          desc: '',
          required: '0',
        });
      }

      // Extract headers
      const reqHeaders: Array<{ name: string; value: string; desc: string; required: string }> = [];
      const headers = (request.headers as JsonObj[]) || [];
      let reqBodyType = 'json';
      for (const h of headers) {
        if ((h.name as string).toLowerCase() === 'content-type') {
          const ct = h.value as string || '';
          if (ct.includes('json')) reqBodyType = 'json';
          else if (ct.includes('form')) reqBodyType = 'form';
          else if (ct.includes('text')) reqBodyType = 'text';
          continue;
        }
        reqHeaders.push({
          name: h.name as string,
          value: (h.value as string) || '',
          desc: '',
          required: '0',
        });
      }

      // Extract request body
      let reqBodyForm: Array<{ name: string; type: string; desc: string; required: string; example: string; value: string }> = [];
      let reqBodyOther = '';
      const postData = (request.postData as Record<string, unknown>) || {};
      if (postData.text) {
        const text = postData.text as string;
        if (reqBodyType === 'form') {
          // Parse form data
          const params = text.split('&').map(p => {
            const [k, ...v] = p.split('=');
            return { name: k || '', value: v.join('=') || '', desc: '', required: '0', example: v.join('=') || '', type: 'text' };
          });
          reqBodyForm = params;
        } else if (reqBodyType === 'json') {
          try {
            const json = JSON.parse(text);
            reqBodyOther = JSON.stringify(json, null, 2);
          } catch {
            reqBodyOther = text;
          }
        }
      }

      // Extract response body
      let resBodyType = 'json';
      let resBody = '';
      const respContent = (response.content as Record<string, unknown>) || {};
      const respBody = (respContent.text as string) || '';
      if (respBody) {
        try {
          const json = JSON.parse(respBody);
          resBody = JSON.stringify(json, null, 2);
          resBodyType = 'json';
        } catch {
          resBody = respBody;
          resBodyType = 'text';
        }
      }

      apis.push({
        title: name,
        desc: (entry.comment as string) || '',
        method: method.toUpperCase(),
        path,
        catname: '',
        req_query: reqQuery,
        req_headers: reqHeaders,
        req_body_type: reqBodyType,
        req_body_form: reqBodyForm,
        req_body_other: reqBodyOther,
        req_body_is_json_schema: false,
        res_body_type: resBodyType,
        res_body: resBody,
        res_body_is_json_schema: false,
        markdown: '',
        tag: [],
      });
    }

    // Use handleImportData for three-way merge
    const importResult = await handleImportData(apis, cats, {
      projectId: options.projectId,
      selectCatId: options.groupId,
      mode: options.mode || 'normal',
    });

    result.imported = importResult.success;
    result.existed = importResult.existed;
    result.failed = importResult.failed;
    result.errors = importResult.errors;
    result.endpoints = apis.map(a => ({ name: a.title, method: a.method, path: a.path }));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Import from YApi JSON format
 * Ported from yapi-plugin-import-yapi-json/client.js
 */
export async function importFromYApiJson(
  yapiJson: JsonObj[],
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, existed: 0, failed: 0, errors: [], endpoints: [] };
  const apis: any[] = [];
  const cats: any[] = [];

  try {
    // yapiJson is an array of { name, desc, list: [...] }
    for (const cat of yapiJson) {
      const catName = cat.name as string || '';
      const catDesc = cat.desc as string || '';
      cats.push({ name: catName, desc: catDesc });

      const list = (cat.list as JsonObj[]) || [];
      for (const api of list) {
        apis.push({
          title: (api.title as string) || '',
          desc: (api.desc as string) || '',
          method: (api.method as string)?.toUpperCase() || 'GET',
          path: (api.path as string) || '',
          catname: catName,
          req_params: (api.req_params as any[]) || [],
          req_query: (api.req_query as any[]) || [],
          req_headers: (api.req_headers as any[]) || [],
          req_body_type: (api.req_body_type as string) || 'json',
          req_body_form: (api.req_body_form as any[]) || [],
          req_body_other: (api.req_body_other as string) || '',
          req_body_is_json_schema: !!(api.req_body_is_json_schema),
          res_body_type: (api.res_body_type as string) || 'json',
          res_body: (api.res_body as string) || '',
          res_body_is_json_schema: !!(api.res_body_is_json_schema),
          markdown: (api.markdown as string) || '',
          tag: (api.tag as string[]) || [],
          api_opened: !!(api.api_opened),
          index: (api.index as number) || 0,
        });
      }
    }

    // Use handleImportData for three-way merge
    const importResult = await handleImportData(apis, cats, {
      projectId: options.projectId,
      selectCatId: options.groupId,
      mode: options.mode || 'normal',
    });

    result.imported = importResult.success;
    result.existed = importResult.existed;
    result.failed = importResult.failed;
    result.errors = importResult.errors;
    result.endpoints = apis.map(a => ({ name: a.title, method: a.method, path: a.path }));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Parse cURL command
 */
export function parseCurlCommand(
  curlCmd: string
): {
  method: string;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body?: unknown;
} {
  const parsed: {
    method: string;
    url: string;
    headers: Array<{ key: string; value: string }>;
    body?: unknown;
  } = {
    method: 'GET',
    url: '',
    headers: [],
  };

  try {
    // Remove line breaks and normalize
    const normalized = curlCmd.replace(/\\\n/g, ' ').replace(/\s+/g, ' ').trim();

    // Extract URL
    const urlMatch = normalized.match(/curl\s+(?:(?:-X|--request)\s+(\w+)\s+)?(?:'([^']*)'|"([^"]*)"|(\S+))/);
    if (urlMatch) {
      parsed.method = urlMatch[1]?.toUpperCase() || 'GET';
      parsed.url = urlMatch[2] || urlMatch[3] || urlMatch[4] || '';
    }

    // Also try URL forward
    let remaining = normalized;

    // Extract method
    const methodMatch = remaining.match(/(?:-X|--request)\s+['"]?(\w+)['"]?/i);
    if (methodMatch) {
      parsed.method = methodMatch[1].toUpperCase();
      remaining = remaining.replace(methodMatch[0], '');
    }

    // Detect POST from --data-raw / -d etc.
    if (/(?:--data(?:-raw|-binary|-urlencode)?\b)/.test(remaining) || /\s-d\s/.test(remaining)) {
      if (parsed.method === 'GET') parsed.method = 'POST';
    }

    // Extract headers
    const headerMatches = remaining.matchAll(/(?:-H|--header)\s+['"]([^'"]+)['"]/g);
    for (const m of headerMatches) {
      const [key, ...valueParts] = m[1].split(':');
      parsed.headers.push({ key: key.trim(), value: valueParts.join(':').trim() });
    }

    // Extract URL
    const urlMatch2 = remaining.match(/(https?:\/\/[^\s'"]+)/);
    if (urlMatch2) {
      parsed.url = urlMatch2[0];
    }

    // Extract body
    const bodyMatch = remaining.match(/(?:--data(?:-raw)?)\s+['"]([^'"]*?)['"]/);
    if (bodyMatch) {
      try {
        parsed.body = JSON.parse(bodyMatch[1]);
      } catch {
        parsed.body = bodyMatch[1];
      }
    }
  } catch (err: unknown) {
    // Parse error, return what we got
  }

  return parsed;
}

export async function importFromCurl(
  curlCmd: string,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, existed: 0, failed: 0, errors: [], endpoints: [] };
  const parsed = parseCurlCommand(curlCmd);

  if (!parsed.url) {
    result.errors.push('Failed to parse URL from cURL command');
    result.success = false;
    return result;
  }

  try {
    const urlObj = new URL(parsed.url);
    const path = urlObj.pathname + urlObj.search;

    // Convert headers to YApi format
    const reqHeaders: Array<{ name: string; value: string; desc: string; required: string }> = [];
    for (const h of parsed.headers) {
      reqHeaders.push({
        name: h.key,
        value: h.value,
        desc: '',
        required: '0',
      });
    }

    const apis = [{
      title: `${parsed.method} ${path}`,
      desc: '',
      method: parsed.method,
      path,
      catname: '',
      req_query: [],
      req_headers: reqHeaders,
      req_body_type: parsed.body ? 'json' : 'text',
      req_body_form: [],
      req_body_other: parsed.body ? JSON.stringify(parsed.body) : '',
      req_body_is_json_schema: false,
      res_body_type: 'json',
      res_body: '',
      res_body_is_json_schema: false,
      markdown: '',
      tag: [],
    }];

    const importResult = await handleImportData(apis, [], {
      projectId: options.projectId,
      selectCatId: options.groupId,
      mode: options.mode || 'normal',
    });

    result.imported = importResult.success;
    result.existed = importResult.existed;
    result.failed = importResult.failed;
    result.errors = importResult.errors;
    result.endpoints = [{ name: `${parsed.method} ${path}`, method: parsed.method, path }];
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Failed to import: ${error.message}`);
    result.success = false;
  }

  return result;
}
