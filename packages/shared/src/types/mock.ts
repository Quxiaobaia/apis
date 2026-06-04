/**
 * Mock rule related types
 */

import type { MockRuleType, MatchOperator } from '../constants/mock-types';

export interface IMatchRule {
  field: string;
  operator: MatchOperator;
  value: string;
}

export interface IMockRule {
  _id: string;
  endpoint: string;
  project: string;
  name: string;
  type: MockRuleType;
  matchRules: {
    headerRules: IMatchRule[];
    queryRules: IMatchRule[];
    bodyRules: IMatchRule[];
  };
  response: {
    statusCode: number;
    delay: number;
    headers: Record<string, string>;
    body?: unknown;
    script?: string;
    proxyUrl?: string;
  };
  enabled: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateMockRule {
  endpoint: string;
  name: string;
  type: MockRuleType;
  matchRules?: Partial<IMockRule['matchRules']>;
  response?: Partial<IMockRule['response']>;
  enabled?: boolean;
  priority?: number;
}

export interface IUpdateMockRule {
  name?: string;
  type?: MockRuleType;
  matchRules?: Partial<IMockRule['matchRules']>;
  response?: Partial<IMockRule['response']>;
  enabled?: boolean;
  priority?: number;
}
