/**
 * Mock type definitions and constants
 */

export const MOCK_RULE_TYPES = ['script', 'template', 'fixed', 'proxy'] as const;
export type MockRuleType = (typeof MOCK_RULE_TYPES)[number];

export const MATCH_OPERATORS = ['equals', 'contains', 'regex', 'exists'] as const;
export type MatchOperator = (typeof MATCH_OPERATORS)[number];

export const MOCK_RULE_TYPE_LABELS: Record<MockRuleType, string> = {
  fixed: 'Fixed Response',
  template: 'Template (Faker)',
  script: 'Custom Script',
  proxy: 'Proxy Forward',
};

export const MATCH_OPERATOR_LABELS: Record<MatchOperator, string> = {
  equals: 'Equals',
  contains: 'Contains',
  regex: 'Regex Match',
  exists: 'Exists',
};

/**
 * Faker template tokens supported by the mock engine
 */
export const FAKER_CATEGORIES = [
  'random',
  'person',
  'location',
  'internet',
  'phone',
  'number',
  'date',
  'lorem',
  'commerce',
  'company',
  'finance',
  'database',
  'datatype',
  'image',
  'string',
  'helpers',
] as const;

export type FakerCategory = (typeof FAKER_CATEGORIES)[number];
