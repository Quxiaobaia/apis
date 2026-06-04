/**
 * Mock service - Business logic for mock rule management
 */
import { Types } from 'mongoose';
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

  /**
   * Find the best matching mock rule for a request
   */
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

  private matchRules(
    rule: any,
    request: { headers: Record<string, string>; query: Record<string, string>; body?: unknown },
  ): boolean {
    const { headerRules, queryRules, bodyRules } = rule.matchRules || {
      headerRules: [],
      queryRules: [],
      bodyRules: [],
    };

    // If no rules defined, it matches
    if (headerRules.length === 0 && queryRules.length === 0 && bodyRules.length === 0) {
      return true;
    }

    // Check header rules
    for (const r of headerRules) {
      if (!this.matchSingleRule(request.headers[r.field], r)) return false;
    }

    // Check query rules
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
      case 'equals':
        return value === rule.value;
      case 'contains':
        return value?.includes(rule.value) ?? false;
      case 'regex':
        return value ? new RegExp(rule.value).test(value) : false;
      case 'exists':
        return value !== undefined;
      default:
        return false;
    }
  }
}
