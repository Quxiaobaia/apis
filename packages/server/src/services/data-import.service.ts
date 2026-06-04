/**
 * Data Import Service
 * Import APIs from OpenAPI, Postman, cURL formats
 */
import { ApiEndpointModel, ApiGroupModel } from '../models/index.js';

interface ImportOptions {
  projectId: string;
  groupId?: string;
  overwrite?: boolean;
}

interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
  endpoints: Array<{ name: string; method: string; path: string }>;
}

/**
 * Import from OpenAPI/Swagger 2.0 or 3.x specification
 */
export async function importFromOpenApi(
  spec: Record<string, unknown>,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, errors: [], endpoints: [] };

  try {
    const version = spec.swagger || spec.openapi || '3.0';
    const paths = spec.paths as Record<string, Record<string, unknown>> || {};

    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method.toLowerCase())) {
          const op = operation as Record<string, unknown>;
          const name = (op.summary as string) || (op.operationId as string) || `${method.toUpperCase()} ${path}`;
          
          // Extract query params
          const queryParams: Array<{ key: string; value: string; description?: string; required?: boolean }> = [];
          const parameters = (op.parameters as Array<Record<string, unknown>>) || [];
          for (const p of parameters) {
            if (p.in === 'query') {
              queryParams.push({
                key: p.name as string,
                value: (p.schema as Record<string, unknown>)?.example as string || '',
                description: p.description as string,
                required: p.required as boolean,
              });
            }
          }

          // Extract responses
          const responses: Array<{ status: number; description?: string; body?: unknown }> = [];
          const respObj = op.responses as Record<string, unknown> || {};
          for (const [code, resp] of Object.entries(respObj)) {
            const r = resp as Record<string, unknown>;
            const content = (r.content as Record<string, unknown>) || {};
            const jsonContent = content['application/json'] as Record<string, unknown> || {};
            const schema = (jsonContent.schema || jsonContent.example) as unknown;

            responses.push({
              status: parseInt(code, 10),
              description: r.description as string,
              body: schema || undefined,
            });
          }

          // Extract request body
          const rb = (op.requestBody as Record<string, unknown>) || {};
          const rbContent = (rb.content as Record<string, unknown>) || {};
          const rbJson = rbContent['application/json'] as Record<string, unknown> || {};
          const body = (rbJson.schema || rbJson.example) as unknown;

          // Extract tags for group matching
          const tags = op.tags as string[] || [];

          try {
            await ApiEndpointModel.create({
              project: options.projectId,
              groupId: options.groupId,
              name,
              method: method.toUpperCase(),
              path,
              description: op.description as string || '',
              tags,
              queryParams,
              body: body || undefined,
              responses: responses.length > 0 ? responses : undefined,
            });

            result.imported++;
            result.endpoints.push({ name, method: method.toUpperCase(), path });
          } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            result.errors.push(`Failed to import ${method.toUpperCase()} ${path}: ${error.message}`);
            result.skipped++;
          }
        }
      }
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Import from Postman Collection v2.1
 */
export async function importFromPostman(
  collection: Record<string, unknown>,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, errors: [], endpoints: [] };

  try {
    const items = collection.item as Array<Record<string, unknown>> || [];

    async function processItems(
      items: Array<Record<string, unknown>>,
      groupName?: string
    ) {
      // Create group if needed
      let groupId = options.groupId;
      if (groupName && !groupId) {
        const group = await ApiGroupModel.findOne({ project: options.projectId, name: groupName });
        if (group) {
          groupId = group._id.toString();
        } else {
          const newGroup = await ApiGroupModel.create({ project: options.projectId, name: groupName });
          groupId = newGroup._id.toString();
        }
      }

      for (const item of items) {
        // Folder/group
        if (item.item && Array.isArray(item.item)) {
          await processItems(item.item as Array<Record<string, unknown>>, item.name as string);
          continue;
        }

        // Request item
        const req = (item.request || {}) as Record<string, unknown>;
        const url = (req.url || {}) as Record<string, unknown>;
        const method = (req.method as string) || 'GET';
        const path = typeof url === 'string' ? url : (url.path as string || url.raw as string || '/');
        const name = (item.name as string) || `${method} ${path}`;

        // Extract headers
        const headers: Array<{ key: string; value: string }> = [];
        const reqHeaders = req.header as Array<Record<string, unknown>> || [];
        for (const h of reqHeaders) {
          headers.push({ key: h.key as string, value: h.value as string });
        }

        // Extract body
        let body: unknown;
        const reqBody = req.body as Record<string, unknown> || {};
        if (reqBody.raw) {
          try {
            body = JSON.parse(reqBody.raw as string);
          } catch {
            body = reqBody.raw;
          }
        }

        try {
          await ApiEndpointModel.create({
            project: options.projectId,
            groupId,
            name,
            method: method.toUpperCase(),
            path,
            description: (item.description as string) || '',
            headers,
            body: body || undefined,
          });

          result.imported++;
          result.endpoints.push({ name, method: method.toUpperCase(), path });
        } catch (err: unknown) {
          const error = err instanceof Error ? err : new Error(String(err));
          result.errors.push(`Failed to import ${method} ${path}: ${error.message}`);
          result.skipped++;
        }
      }
    }

    await processItems(items);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Parsing error: ${error.message}`);
    result.success = false;
  }

  return result;
}

/**
 * Import from cURL command
 */
export function parseCurlCommand(
  curlCmd: string
): {
  method: string;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body?: unknown;
} {
  const result: {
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
      result.method = urlMatch[1]?.toUpperCase() || 'GET';
      result.url = urlMatch[2] || urlMatch[3] || urlMatch[4] || '';
    }

    // Also try URL forward
    let remaining = normalized;

    // Extract method
    const methodMatch = remaining.match(/(?:-X|--request)\s+['"]?(\w+)['"]?/i);
    if (methodMatch) {
      result.method = methodMatch[1].toUpperCase();
      remaining = remaining.replace(methodMatch[0], '');
    }

    // Detect POST from --data-raw / -d etc
    if ((/--data(?:-raw|-binary|-urlencode)?\b/).test(remaining) || (/\s-d\s/).test(remaining)) {
      if (result.method === 'GET') result.method = 'POST';
    }

    // Extract headers
    const headerMatches = remaining.matchAll(/(?:-H|--header)\s+['"]([^'"]+)['"]/g);
    for (const m of headerMatches) {
      const [key, ...valueParts] = m[1].split(':');
      result.headers.push({ key: key.trim(), value: valueParts.join(':').trim() });
    }

    // Extract URL
    const urlMatch2 = remaining.match(/(?:https?:\/\/[^\s'"]+)/);
    if (urlMatch2) {
      result.url = urlMatch2[0];
    }

    // Extract body
    const bodyMatch = remaining.match(/(?:--data(?:-raw)?)\s+['"]([^'"]*?)['"]/);
    if (bodyMatch) {
      try {
        result.body = JSON.parse(bodyMatch[1]);
      } catch {
        result.body = bodyMatch[1];
      }
    }
  } catch (err: unknown) {
    // Parse error, return what we got
  }

  return result;
}

export async function importFromCurl(
  curlCmd: string,
  options: ImportOptions
): Promise<ImportResult> {
  const result: ImportResult = { success: true, imported: 0, skipped: 0, errors: [], endpoints: [] };
  const parsed = parseCurlCommand(curlCmd);

  if (!parsed.url) {
    result.errors.push('Failed to parse URL from cURL command');
    result.success = false;
    return result;
  }

  try {
    const urlObj = new URL(parsed.url);
    const path = urlObj.pathname + urlObj.search;

    await ApiEndpointModel.create({
      project: options.projectId,
      groupId: options.groupId,
      name: `${parsed.method} ${path}`,
      method: parsed.method,
      path,
      headers: parsed.headers.length > 0 ? parsed.headers : undefined,
      body: parsed.body || undefined,
    });

    result.imported++;
    result.endpoints.push({ name: `${parsed.method} ${path}`, method: parsed.method, path });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    result.errors.push(`Failed to import: ${error.message}`);
    result.success = false;
  }

  return result;
}
