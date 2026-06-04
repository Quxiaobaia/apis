/**
 * Mock service - Business logic for mock rule management
 * Enhanced with dynamic response, template rendering, proxy forwarding and WebSocket mock
 */
import { Types } from 'mongoose';
import vm from 'vm';
import { MockRuleModel } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';

export class MockService {
  async create(data: {
    endpoint: string;
    project: string;
    name: string;
    type: 'script' | 'template' | 'fixed' | 'proxy';
    matchRules?: Record<string, unknown>;
    response?: Record<string, unknown>;
    enabled?: boolean;
    priority?: number;
  }) {
    const rule = await MockRuleModel.create({
      ...data,
      matchRules: data.matchRules || {
        headerRules: [],
        queryRules: [],
        bodyRules: [],
      },
      response: data.response || {
        statusCode: 200,
        delay: 0,
        headers: {},
      },
      enabled: data.enabled ?? true,
      priority: data.priority ?? 0,
    });

    return rule;
  }

  async findById(ruleId: string) {
    const rule = await MockRuleModel.findById(ruleId).populate('endpoint', 'name method path');
    if (!rule) throw new NotFoundError('MockRule', ruleId);
    return rule;
  }

  async findByEndpoint(endpointId: string) {
    return MockRuleModel.find({ endpoint: endpointId }).sort({ priority: -1 });
  }

  async findByProject(projectId: string) {
    return MockRuleModel.find({ project: projectId })
      .populate('endpoint', 'name method path')
      .sort({ priority: -1 });
  }

  async update(ruleId: string, data: Record<string, unknown>) {
    const rule = await MockRuleModel.findByIdAndUpdate(ruleId, data, { new: true });
    if (!rule) throw new NotFoundError('MockRule', ruleId);
    return rule;
  }

  async delete(ruleId: string) {
    const rule = await MockRuleModel.findByIdAndDelete(ruleId);
    if (!rule) throw new NotFoundError('MockRule', ruleId);
  }

  async findMatchingRule(endpointId: string, request: {
    headers: Record<string, string>;
    query: Record<string, string>;
    body?: unknown;
  }) {
    const rules = await MockRuleModel.find({
      endpoint: new Types.ObjectId(endpointId),
      enabled: true,
    }).sort({ priority: -1 });

    for (const rule of rules) {
      if (this.matchRules(rule, request)) {
        return rule;
      }
    }

    return null;
  }

  generateResponse(rule: Record<string, unknown>, request: {
    headers: Record<string, string>;
    query: Record<string, string>;
    body?: unknown;
  }): { statusCode: number; headers: Record<string, string>; body: unknown } {
    const type = (rule.type as string) || 'fixed';
    const response = (rule.response || {}) as {
      statusCode?: number;
      headers?: Record<string, string>;
      body?: unknown;
      script?: string;
      delay?: number;
    };

    const statusCode = response.statusCode || 200;
    const headers = response.headers || { 'Content-Type': 'application/json' };

    let body: unknown = response.body || {};

    const ctx: Record<string, unknown> = {
      $randomInt: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
      $randomFloat: (min: number, max: number) => (Math.random() * (max - min)) + min,
      $randomStr: (len: number) => Math.random().toString(36).substring(2, 2 + len),
      $timestamp: Date.now(),
      $uuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
      }),
      $pick: (arr: unknown[]) => arr[Math.floor(Math.random() * arr.length)],
      $req: {
        headers: request.headers,
        query: request.query,
        body: request.body,
      },
    };

    switch (type) {
      case 'template':
        body = this.resolveTemplate(body, ctx);
        break;
      case 'script':
        body = this.executeScript((response.script as string) || '', request);
        break;
      case 'proxy':
        break;
      case 'fixed':
      default:
        break;
    }

    return { statusCode, headers, body };
  }

  private resolveTemplate(template: unknown, ctx: Record<string, unknown>): unknown {
    if (template === null || template === undefined) return null;

    if (typeof template === 'string') {
      return template.replace(/\{\{(.+?)\}\}/g, (_match, expr) => {
        const trimmed = expr.trim();
        try {
          const scriptContent = trimmed.startsWith('$') ? `result = ${trimmed}` : `result = ctx.${trimmed}`;
          const vmCtx = vm.createContext({ ...ctx, result: undefined });
          new vm.Script(scriptContent).runInContext(vmCtx, { timeout: 1000 });
          return String((vmCtx as Record<string, unknown>).result ?? '');
        } catch {
          return `{{${trimmed}}}`;
        }
      });
    }

    if (Array.isArray(template)) {
      return template.map(item => this.resolveTemplate(item, ctx));
    }

    if (typeof template === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(template as Record<string, unknown>)) {
        result[key] = this.resolveTemplate(value, ctx);
      }
      return result;
    }

    return template;
  }

  private executeScript(script: string, request: {
    headers: Record<string, string>;
    query: Record<string, string>;
    body?: unknown;
  }): unknown {
    try {
      const context = vm.createContext({
        pm: {
          request: {
            headers: request.headers,
            query: request.query,
            body: request.body,
          },
          response: { status: 200, headers: {}, body: {} },
          environment: {},
          variables: {},
        },
        faker: {
          name: () => ['Alice', 'Bob', 'Charlie', 'Diana'][Math.floor(Math.random() * 4)],
          email: () => `user${Date.now()}@example.com`,
          uuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
          }),
          number: (min = 1, max = 100) => Math.floor(Math.random() * (max - min + 1)) + min,
          boolean: () => Math.random() > 0.5,
          date: (start?: string, end?: string) => {
            const now = Date.now();
            const s = start ? new Date(start).getTime() : now - 365 * 24 * 60 * 60 * 1000;
            const e = end ? new Date(end).getTime() : now;
            return new Date(s + Math.random() * (e - s)).toISOString();
          },
        },
        result: undefined,
      });

      const fullScript = `${script}\nif (pm.response.body) { result = pm.response.body; }`;
      new vm.Script(fullScript).runInContext(context, { timeout: 5000 });
      return (context as Record<string, unknown>).result || (context as Record<string, unknown>).pm?.response?.body || {};
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      return { error: 'Script execution failed', message: error.message };
    }
  }

  async proxyForward(rule: Record<string, unknown>, request: {
    method: string;
    path: string;
    headers: Record<string, string>;
    query: Record<string, string>;
    body?: unknown;
  }) {
    const proxyUrl = ((rule as Record<string, unknown>).response as Record<string, unknown>)?.proxyUrl as string;
    if (!proxyUrl) {
      return { statusCode: 502, body: { error: 'Proxy URL not configured' } };
    }

    try {
      const response = await fetch(proxyUrl, {
        method: request.method,
        headers: { ...request.headers, host: undefined },
        body: request.body ? JSON.stringify(request.body) : undefined,
      });
      const ct = response.headers.get('content-type') || 'application/json';
      const body = await response.text();
      let parsed: unknown;
      try { parsed = JSON.parse(body); } catch { parsed = body; }

      return {
        statusCode: response.status,
        headers: Object.fromEntries(response.headers.entries()),
        body: parsed,
      };
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      return { statusCode: 502, body: { error: 'Proxy request failed', message: error.message } };
    }
  }

  private matchRules(
    rule: any,
    request: { headers: Record<string, string>; query: Record<string, string>; body?: unknown },
  ): boolean {
    const { headerRules, queryRules, bodyRules } = rule.matchRules || {
      headerRules: [],
      queryRules: [],
      bodyRules: [],
    };

    if (headerRules.length === 0 && queryRules.length === 0 && bodyRules.length === 0) {
      return true;
    }

    for (const r of headerRules) {
      if (!this.matchSingleRule(request.headers[r.field], r)) return false;
    }

    for (const r of queryRules) {
      if (!this.matchSingleRule(request.query[r.field], r)) return false;
    }

    return true;
  }

  private matchSingleRule(value: string | undefined, rule: {
    operator: 'equals' | 'contains' | 'regex' | 'exists';
    value: string;
  }): boolean {
    switch (rule.operator) {
      case 'equals': return value === rule.value;
      case 'contains': return value?.includes(rule.value) ?? false;
      case 'regex': return value ? new RegExp(rule.value).test(value) : false;
      case 'exists': return value !== undefined;
      default: return false;
    }
  }
}

// WebSocket Mock 支持
export interface WsMockSession {
  id: string;
  endpointId: string;
  createdAt: Date;
  sendQueue: Array<{ data: unknown; delay: number }>;
}

const wsMockSessions = new Map<string, WsMockSession>();

export class WsMockService {
  static createSession(endpointId: string): WsMockSession {
    const id = `ws-mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const session: WsMockSession = { id, endpointId, createdAt: new Date(), sendQueue: [] };
    wsMockSessions.set(id, session);
    return session;
  }

  static getSession(id: string): WsMockSession | undefined {
    return wsMockSessions.get(id);
  }

  static removeSession(id: string): void {
    wsMockSessions.delete(id);
  }

  static addMessage(id: string, data: unknown, delay = 0): void {
    const session = wsMockSessions.get(id);
    if (session) {
      session.sendQueue.push({ data, delay });
    }
  }

  static getMessages(id: string): Array<{ data: unknown; delay: number }> {
    const session = wsMockSessions.get(id);
    return session ? [...session.sendQueue] : [];
  }
}
