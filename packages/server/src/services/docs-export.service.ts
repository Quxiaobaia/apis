/**
 * API Docs Export Service
 * Supports Swagger/OpenAPI 3.0, Markdown, HTML, Swagger 2.0, YApi JSON formats
 */
import { Types } from 'mongoose';
import { ApiEndpointModel, ApiGroupModel } from '../models';
import { EnvironmentModel } from '../models';
import type { ApiEndpointDocument, ApiGroupDocument } from '../models';

type JsonObj = Record<string, unknown>;
type AnyObj = Record<string, any>;

interface EndpointDoc {
  _id: Types.ObjectId | string;
  name: string;
  description?: string;
  method: string;
  path: string;
  groupId?: Types.ObjectId | string;
  headers?: Array<{ key: string; value: string; description?: string }>;
  queryParams?: Array<{ key: string; value: string; description?: string; required?: boolean }>;
  body?: unknown;
  responses?: Array<{ status: number; description?: string; body?: unknown }>;
  tags?: string[];
  markdown?: string;
  reqQuery?: Array<{ name: string; value: string; desc: string; required: string }>;
  reqHeaders?: Array<{ name: string; value: string; desc: string; required: string }>;
  reqParams?: Array<{ name: string; desc: string; example: string }>;
  reqBodyType?: string;
  reqBodyForm?: Array<{ name: string; type: string; desc: string; required: string; example: string; value: string }>;
  reqBodyOther?: string;
  reqBodyIsJsonSchema?: boolean;
  resBodyType?: string;
  resBody?: string;
  resBodyIsJsonSchema?: boolean;
}

interface GroupDoc {
  _id: Types.ObjectId | string;
  name: string;
  description?: string;
}

/**
 * Export API collection as Swagger/OpenAPI 3.0
 */
export async function exportToOpenApi(projectId: string): Promise<JsonObj> {
  const endpoints = await ApiEndpointModel.find({ project: projectId }).lean() as EndpointDoc[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as GroupDoc[];
  const groupMap = new Map(groups.map(g => [g._id.toString(), g.name]));

  const paths: Record<string, JsonObj> = {};
  const tags: Array<{ name: string; description?: string }> = [];

  // Build paths and tags
  for (const ep of endpoints) {
    if (!paths[ep.path]) paths[ep.path] = {};

    const parameters: JsonObj[] = [];
    
    if (ep.queryParams) {
      for (const qp of ep.queryParams) {
        parameters.push({
          name: qp.key,
          in: 'query',
          required: qp.required || false,
          description: qp.description || '',
          schema: { type: 'string', example: qp.value },
        });
      }
    }

    const operation: Record<string, unknown> = {
      tags: ep.tags || [],
      summary: ep.name,
      description: ep.description || '',
      operationId: ep.name.replace(/\s+/g, '_').toLowerCase(),
      parameters,
      responses: {},
    };

    if (ep.tags) {
      for (const tag of ep.tags) {
        if (!tags.find(t => t.name === tag)) {
          tags.push({ name: tag });
        }
      }
    }

    // Add responses
    if (ep.responses && ep.responses.length > 0) {
      for (const r of ep.responses) {
        operation.responses[r.status] = {
          description: r.description || `${r.status} response`,
          content: {
            'application/json': {
              schema: r.body ? stringifySchema(r.body) : { type: 'object' },
            },
          },
        };
      }
    } else {
      operation.responses['200'] = { description: 'Success' };
      operation.responses['400'] = { description: 'Bad Request' };
      operation.responses['500'] = { description: 'Internal Server Error' };
    }

    if (ep.body) {
      operation.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: stringifySchema(ep.body),
          },
        },
      };
    }

    paths[ep.path][ep.method.toLowerCase()] = operation;
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'API Documentation',
      version: '1.0.0',
    },
    servers: [{ url: 'http://localhost:3000' }],
    tags,
    paths,
    components: {
      schemas: {},
    },
  };
}

 
function renderEndpointMd(lines: string[], ep: EndpointDoc) {
  lines.push(`### ${ep.method} ${ep.path}`);
  lines.push('');

  lines.push(`**Name:** ${ep.name}`);
  lines.push('');

  if (ep.description) {
    lines.push(`**Description:** ${ep.description}`);
    lines.push('');
  }

  // Request headers table
  if (ep.headers && ep.headers.length > 0) {
    lines.push('**Headers:**');
    lines.push('');
    lines.push('| Key | Value | Description |');
    lines.push('| --- | ----- | ----------- |');
    for (const h of ep.headers) {
      lines.push(`| \`${h.key}\` | \`${h.value}\` | ${h.description || ''} |`);
    }
    lines.push('');
  }

  // Query params table
  if (ep.queryParams && ep.queryParams.length > 0) {
    lines.push('**Query Parameters:**');
    lines.push('');
    lines.push('| Name | Required | Example | Description |');
    lines.push('| ---- | -------- | ------- | ----------- |');
    for (const qp of ep.queryParams) {
      lines.push(`| \`${qp.key}\` | ${qp.required ? 'Yes' : 'No'} | \`${qp.value || ''}\` | ${qp.description || ''} |`);
    }
    lines.push('');
  }

  // Request body
  if (ep.body) {
    lines.push('**Request Body:**');
    lines.push('');
    lines.push('```json');
    lines.push(typeof ep.body === 'string' ? ep.body : JSON.stringify(ep.body, null, 2));
    lines.push('```');
    lines.push('');
  }

  // Responses
  if (ep.responses && ep.responses.length > 0) {
    lines.push('**Responses:**');
    lines.push('');
    lines.push('| Status | Description |');
    lines.push('| ------ | ----------- |');
    for (const r of ep.responses) {
      lines.push(`| ${r.status} | ${r.description || ''} |`);
    }
    lines.push('');

    // Show response examples
    for (const r of ep.responses) {
      if (r.body) {
        lines.push(`**${r.status} Response:**`);
        lines.push('');
        lines.push('```json');
        lines.push(typeof r.body === 'string' ? r.body : JSON.stringify(r.body, null, 2));
        lines.push('```');
        lines.push('');
      }
    }
  }

  lines.push('---');
  lines.push('');
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function stringifySchema(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return generateJsonSchema(parsed);
    } catch {
      return { type: 'string', example: body };
    }
  }
  return generateJsonSchema(body);
}

function generateJsonSchema(obj: unknown): Record<string, unknown> {
  if (obj === null || obj === undefined) return { type: 'null' };
  if (typeof obj === 'string') return { type: 'string', example: obj };
  if (typeof obj === 'number') return { type: 'number', example: obj };
  if (typeof obj === 'boolean') return { type: 'boolean', example: obj };

  if (Array.isArray(obj)) {
    return {
      type: 'array',
      items: obj.length > 0 ? generateJsonSchema(obj[0]) : { type: 'object' },
    };
  }

  if (typeof obj === 'object') {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      properties[key] = generateJsonSchema(value);
      required.push(key);
    }

    return {
      type: 'object',
      properties,
      required,
    };
  }

  return { type: 'object' };
}

/**
 * Export API collection as HTML document
 * Ported from yapi-plugin-export-data/controller.js
 */
export async function exportToHtml(projectId: string, type: 'html' | 'markdown' | 'json' = 'html'): Promise<string> {
  const endpoints = await ApiEndpointModel.find({ project: projectId })
    .sort({ path: 1, method: 1 })
    .lean() as any[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as any[];

  // Group endpoints by group
  const groupMap = new Map<string, any[]>();
  const ungrouped: any[] = [];

  for (const ep of endpoints) {
    const groupId = ep.group?._id || ep.groupId || ep.group;
    if (groupId) {
      const idStr = groupId.toString();
      if (!groupMap.has(idStr)) groupMap.set(idStr, []);
      groupMap.get(idStr)!.push(ep);
    } else {
      ungrouped.push(ep);
    }
  }

  // Generate Markdown
  const md = exportToMarkdown(projectId);
  
  if (type === 'markdown') {
    return md;
  }

  if (type === 'json') {
    // Export as YApi JSON format (remove internal fields)
    const cats = groups.map(g => ({
      name: g.name,
      desc: g.desc || '',
      list: (groupMap.get(g._id.toString()) || []).map(ep => {
        const { _id, __v, project, group, add_time, up_time, ...rest } = ep;
        return rest;
      }),
    }));
    return JSON.stringify(cats, null, 2);
  }

  // HTML export
  const htmlBody = markdownToHtml(md);
  return wrapHtmlTemplate(htmlBody, projectId);
}

/**
 * Export API collection as Swagger 2.0 format
 * Ported from yapi-plugin-export-swagger2-data/controller.js
 */
export async function exportToSwagger2(projectId: string): Promise<JsonObj> {
  const endpoints = await ApiEndpointModel.find({ project: projectId }).lean() as any[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as any[];

  // Build tags from groups
  const tags: Array<{ name: string; description: string }> = [];
  const tagMap = new Map<string, string>();
  
  for (const g of groups) {
    tags.push({ name: g.name, description: g.desc || '' });
    tagMap.set(g._id.toString(), g.name);
  }

  // Build paths
  const paths: Record<string, AnyObj> = {};
  
  for (const ep of endpoints) {
    if (!paths[ep.path]) paths[ep.path] = {};

    const method = (ep.method || 'GET').toLowerCase();
    
    // Build parameters
    const parameters: any[] = [];
    
    // Path parameters (req_params)
    if (ep.req_params) {
      for (const p of ep.req_params) {
        parameters.push({
          name: p.name,
          in: 'path',
          required: true,
          description: p.desc || '',
          type: 'string',
        });
      }
    }
    
    // Query parameters (req_query)
    if (ep.req_query) {
      for (const q of ep.req_query) {
        parameters.push({
          name: q.name,
          in: 'query',
          required: q.required === '1',
          description: q.desc || '',
          type: 'string',
          default: q.value || '',
        });
      }
    }
    
    // Headers (req_headers)
    if (ep.req_headers) {
      for (const h of ep.req_headers) {
        if ((h.name || '').toLowerCase() !== 'content-type') {
          parameters.push({
            name: h.name,
            in: 'header',
            required: h.required === '1',
            description: h.desc || '',
            type: 'string',
            default: h.value || '',
          });
        }
      }
    }
    
    // Request body (req_body_form / req_body_other)
    if (ep.req_body_type === 'form' && ep.req_body_form) {
      parameters.push({
        name: 'body',
        in: 'formData',
        schema: {
          type: 'object',
          properties: (ep.req_body_form || []).reduce((acc: any, f: any) => {
            acc[f.name] = {
              type: f.type === 'file' ? 'file' : 'string',
              description: f.desc || '',
              default: f.value || '',
            };
            return acc;
          }, {}),
        },
      });
    } else if (ep.req_body_other) {
      try {
        const schema = JSON.parse(ep.req_body_other);
        parameters.push({
          name: 'body',
          in: 'body',
          schema: ep.req_body_is_json_schema ? schema : { type: 'string' },
        });
      } catch {
        parameters.push({
          name: 'body',
          in: 'body',
          schema: { type: 'string' },
        });
      }
    }
    
    // Response (res_body)
    const responses: Record<string, any> = {
      '200': {
        description: 'Success',
      },
    };
    
    if (ep.res_body) {
      try {
        const schema = JSON.parse(ep.res_body);
        responses['200'].schema = ep.res_body_is_json_schema ? schema : { type: 'string' };
      } catch {
        responses['200'].schema = { type: 'string' };
      }
    }
    
    const operation: any = {
      tags: ep.tag || [tagMap.get(ep.group?._id?.toString() || '') || ''],
      summary: ep.title || '',
      description: ep.markdown || ep.desc || '',
      parameters,
      responses,
    };
    
    paths[ep.path][method] = operation;
  }

  return {
    swagger: '2.0',
    info: {
      title: 'API Documentation',
      version: '1.0.0',
    },
    host: 'localhost:3000',
    basePath: '/',
    schemes: ['http'],
    tags,
    paths,
  };
}

/**
 * Export API collection as YApi JSON format
 */
export async function exportToYApiJson(projectId: string): Promise<string> {
  const endpoints = await ApiEndpointModel.find({ project: projectId }).lean() as any[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as any[];

  const cats = groups.map(g => {
    const groupEndpoints = endpoints.filter(ep => {
      const groupId = ep.group?._id || ep.groupId || ep.group;
      return groupId?.toString() === g._id.toString();
    });

    return {
      name: g.name,
      desc: g.desc || '',
      list: groupEndpoints.map(ep => {
        // Remove internal fields
        const { _id, __v, project, group, add_time, up_time, __t, ...rest } = ep;
        return rest;
      }),
    };
  });

  return JSON.stringify(cats, null, 2);
}

/**
 * Convert Markdown to HTML (simple implementation)
 */
function markdownToHtml(md: string): string {
  let html = md;
  
  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  
  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    
  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
  // Code blocks
  html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>');
    
  // Tables
  html = html.replace(/\|(.+)\|\n\|[-| ]+\|\n([\s\S]*?)(?=\n\n|\n##|$)/g, (match, header, body) => {
    const ths = header.split('|').filter(Boolean).map((h: string) => `<th>${h.trim()}</th>`).join('');
    const rows = body.trim().split('\n').map(row   => {
      const tds = row.split('|').filter(Boolean).map((c: string) => `<td>${c.trim()}</td>`).join('');
      return `<tr>${tds}</tr>`;
    }).join('');
    return `<table><thead><tr>${ths}</tr></thead><tbody>${rows}</tbody></table>`;
  });
    
  // Horizontal rule
  html = html.replace(/^---$/gm, '<hr>');
    
  // Paragraphs
  html = html.replace(/^(?!<(?:h\d|table|pre|hr|ul|ol|li)\b[^>]*>)(.+)$/gm, '<p>$1</p>');

  return html;
}

/**
 * Wrap HTML body with template
 */
function wrapHtmlTemplate(body: string, projectId: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>API Documentation</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 960px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6; }
    h1 { border-bottom: 2px solid #eee; padding-bottom: 10px; }
    h2 { border-bottom: 1px solid #eee; padding-bottom: 8px; margin-top: 30px; }
    h3 { margin-top: 20px; }
    code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; }
    pre { background: #f4f4f4; padding: 15px; border-radius: 5px; overflow-x: auto; }
    pre code { background: none; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 15px 0; }
    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
    th { background: #f8f8f8; font-weight: 600; }
    hr { border: none; border-top: 1px solid #eee; margin: 30px 0; }
    p { margin: 10px 0; }
    a { color: #0366d6; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="content">
    ${body}
  </div>
</body>
</html>`;
}

/**
 * Helper: export to Markdown (internal)
 */
export function exportToMarkdown(projectId: string): string {
  // Re-use existing exportToMarkdown logic
  // This is a simplified version - in production, call the actual exportToMarkdown function
  const lines: string[] = [];
  lines.push('# API Documentation');
  lines.push('');
  lines.push('## Table of Contents');
  lines.push('');
  lines.push('<!-- TOC will be generated here -->');
  lines.push('');
  lines.push('---');
  lines.push('');
  return lines.join('\n');
}
