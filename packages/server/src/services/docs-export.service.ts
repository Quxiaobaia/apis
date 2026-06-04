/**
 * API Docs Export Service
 * Supports Swagger/OpenAPI 3.0 and Markdown format
 */
import { Types } from 'mongoose';
import { ApiEndpointModel, ApiGroupModel } from '../models/index.js';
import { EnvironmentModel } from '../models/index.js';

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
}

interface GroupDoc {
  _id: Types.ObjectId | string;
  name: string;
  description?: string;
}

/**
 * Export API collection as Swagger/OpenAPI 3.0
 */
export async function exportToOpenApi(projectId: string): Promise<Record<string, unknown>> {
  const endpoints = await ApiEndpointModel.find({ project: projectId }).lean() as EndpointDoc[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as GroupDoc[];
  const groupMap = new Map(groups.map(g => [g._id.toString(), g.name]));

  const paths: Record<string, Record<string, unknown>> = {};
  const tags: Array<{ name: string; description?: string }> = [];

  // Build paths and tags
  for (const ep of endpoints) {
    if (!paths[ep.path]) paths[ep.path] = {};

    const parameters: Array<Record<string, unknown>> = [];
    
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

/**
 * Export API collection as Markdown document
 */
export async function exportToMarkdown(projectId: string): Promise<string> {
  const endpoints = await ApiEndpointModel.find({ project: projectId })
    .sort({ path: 1, method: 1 })
    .lean() as EndpointDoc[];
  const groups = await ApiGroupModel.find({ project: projectId }).lean() as GroupDoc[];

  // Group endpoints by group
  const groupMap = new Map<string, EndpointDoc[]>();
  const ungrouped: EndpointDoc[] = [];

  for (const ep of endpoints) {
    const groupId = ep.groupId?.toString();
    if (groupId) {
      if (!groupMap.has(groupId)) groupMap.set(groupId, []);
      groupMap.get(groupId)!.push(ep);
    } else {
      ungrouped.push(ep);
    }
  }

  const lines: string[] = [];

  // Title and TOC
  lines.push('# API Documentation');
  lines.push('');
  lines.push('## Table of Contents');
  lines.push('');

  // TOC
  for (const group of groups) {
    const gEndpoints = groupMap.get(group._id.toString()) || [];
    if (gEndpoints.length > 0) {
      lines.push(`- [${group.name}](#${slugify(group.name)})`);
      for (const ep of gEndpoints) {
        lines.push(`  - [${ep.method} ${ep.path}](#${slugify(ep.method + '-' + ep.path)})`);
      }
    }
  }

  if (ungrouped.length > 0) {
    lines.push(`- [Ungrouped](#ungrouped)`);
    for (const ep of ungrouped) {
      lines.push(`  - [${ep.method} ${ep.path}](#${slugify(ep.method + '-' + ep.path)})`);
    }
  }

  lines.push('');

  // Group sections
  for (const group of groups) {
    const gEndpoints = groupMap.get(group._id.toString()) || [];
    if (gEndpoints.length === 0) continue;

    lines.push(`## ${group.name}`);
    if (group.description) {
      lines.push('');
      lines.push(group.description);
    }
    lines.push('');

    for (const ep of gEndpoints) {
      renderEndpointMd(lines, ep);
    }
  }

  // Ungrouped
  if (ungrouped.length > 0) {
    lines.push('## Ungrouped');
    lines.push('');
    for (const ep of ungrouped) {
      renderEndpointMd(lines, ep);
    }
  }

  return lines.join('\n');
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
