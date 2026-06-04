/**
 * Test Case related types shared between client and server
 */

export type TestStatus = 'ok' | 'invalid' | 'error' | '';

export interface ITestCaseQueryItem {
  name: string;
  value: string;
  enable?: boolean;
}

export interface ITestCaseHeaderItem {
  name: string;
  value: string;
}

export interface ITestCaseFormItem {
  name: string;
  value: string;
  enable?: boolean;
}

export interface ITestCase {
  _id: string;
  casename: string;
  uid: string;
  colId: string;
  projectId: string;
  interfaceId: string;
  index: number;
  caseEnv?: string;

  // Request params
  reqQuery?: ITestCaseQueryItem[];
  reqHeaders?: ITestCaseHeaderItem[];
  reqParams?: { name: string; value: string }[];
  reqBodyForm?: ITestCaseFormItem[];
  reqBodyOther?: string;

  // Test result
  testResBody?: string;
  testResHeader?: Record<string, unknown>;
  testStatus?: TestStatus;

  // Test script
  enableScript?: boolean;
  testScript?: string;

  // Mock verify
  mockVerify?: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface ICreateTestCase {
  casename: string;
  colId: string;
  projectId: string;
  interfaceId: string;
  index?: number;
}

export interface IUpdateTestCase {
  casename?: string;
  caseEnv?: string;
  reqQuery?: ITestCaseQueryItem[];
  reqHeaders?: ITestCaseHeaderItem[];
  reqBodyForm?: ITestCaseFormItem[];
  reqBodyOther?: string;
  testScript?: string;
  enableScript?: boolean;
  mockVerify?: boolean;
}
