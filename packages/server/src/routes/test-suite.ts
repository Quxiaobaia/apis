/**
 * Test Suite Routes - YApi-style interface collections (测试集合)
 * Collections store test config + reference cases in test_cases collection
 */
import type { FastifyInstance } from 'fastify';
import { TestSuiteModel, TestCaseModel } from '../models/index.js';
import { requireProjectRole } from '../services/rbac.service.js';

export default async function testSuiteRoutes(fastify: FastifyInstance) {

  /**
   * GET /api/collections?projectId=
   * List all test collections for a project
   */
  fastify.get(
    '/collections',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (req) => {
      const { projectId } = req.query as { projectId: string };
      const query: Record<string, unknown> = {};
      if (projectId) query.projectId = projectId;
      const cols = await TestSuiteModel.find(query)
        .sort({ index: 1, updatedAt: -1 })
        .lean();
      return { success: true, data: cols };
    },
  );

  /**
   * GET /api/collections/:id
   * Get a single collection with its test cases
   */
  fastify.get(
    '/collections/:id',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (req, reply) => {
      const { id } = req.params as { id: string };
      const col = await TestSuiteModel.findById(id).lean();
      if (!col) return reply.status(404).send({ success: false, error: 'Collection not found' });

      // Get cases belonging to this collection
      const cases = await TestCaseModel.find({ colId: id })
        .sort({ index: 1 })
        .lean();

      return { success: true, data: { ...col, cases } };
    },
  );

  /**
   * POST /api/collections
   * Create a new test collection
   */
  fastify.post(
    '/collections',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (req, reply) => {
      const userId = (req.user as any).userId;
      const body = req.body as {
        name: string; desc?: string; projectId: string;
        checkHttpCodeIs200?: boolean;
        checkResponseField?: { name: string; value: string; enable: boolean };
        checkScript?: { content: string; enable: boolean };
      };

      const col = await TestSuiteModel.create({
        ...body,
        uid: userId,
      });

      return reply.status(201).send({ success: true, data: col });
    },
  );

  /**
   * PUT /api/collections/:id
   * Update a test collection
   */
  fastify.put(
    '/collections/:id',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (req, reply) => {
      const { id } = req.params as { id: string };
      const data = req.body as Record<string, unknown>;
      const col = await TestSuiteModel.findByIdAndUpdate(
        id,
        { ...data },
        { new: true },
      ).lean();
      if (!col) return reply.status(404).send({ success: false, error: 'Collection not found' });
      return { success: true, data: col };
    },
  );

  /**
   * DELETE /api/collections/:id
   * Delete a collection and all its test cases
   */
  fastify.delete(
    '/collections/:id',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (req, reply) => {
      const { id } = req.params as { id: string };
      await Promise.all([
        TestSuiteModel.findByIdAndDelete(id),
        TestCaseModel.deleteMany({ colId: id }),
      ]);
      return { success: true, message: 'Collection and cases deleted' };
    },
  );

  /**
   * POST /api/collections/:id/run
   * Run all test cases in a collection
   */
  fastify.post(
    '/collections/:id/run',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (req, reply) => {
      const { id } = req.params as { id: string };
      const { environmentId } = req.body as { environmentId?: string; baseUrl?: string };

      const col = await TestSuiteModel.findById(id);
      if (!col) return reply.status(404).send({ success: false, error: 'Collection not found' });

      // Load cases
      const cases = await TestCaseModel.find({ colId: id }).sort({ index: 1 }).lean();

      // Load environment variables
      let envVars: Record<string, string> = {};
      if (environmentId) {
        const { EnvironmentModel } = await import('../models/index.js');
        const env = await EnvironmentModel.findById(environmentId).lean();
        if (env) {
          envVars = (env as any).variables || {};
        }
      }

      const results: Array<Record<string, unknown>> = [];
      let passed = 0; let failed = 0;
      const startTime = Date.now();

      for (const tc of cases) {
        if (!tc.enableScript && !col.checkHttpCodeIs200 &&
            !col.checkResponseField?.enable && !col.checkScript?.enable) {
          // Skip cases with no assertions
          continue;
        }
        try {
          const tcResult = await runTestCase(tc, col, envVars);
          results.push(tcResult);
          if (tcResult.passed) passed++; else failed++;
        } catch (err: unknown) {
          failed++;
          results.push({
            caseId: (tc as any)._id,
            caseName: tc.casename,
            passed: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      const duration = Date.now() - startTime;
      const runResult = {
        total: results.length,
        passed,
        failed,
        duration,
        runAt: new Date(),
        results,
      };

      // Save results
      col.lastRunResult = runResult;
      col.testReport = JSON.stringify(runResult);
      await col.save();

      return { success: true, data: runResult };
    },
  );
}

/**
 * Run a single test case against its interface
 */
async function runTestCase(
  tc: any,
  col: any,
  envVars: Record<string, string>,
): Promise<Record<string, unknown>> {
  // Get interface data
  const { ApiEndpointModel } = await import('../models/index.js');
  const iface = await ApiEndpointModel.findById(tc.interfaceId).lean();
  if (!iface) {
    return { caseId: tc._id, caseName: tc.casename, passed: false, error: 'Interface not found' };
  }

  const method = iface.method || 'GET';
  const path = iface.path || '/';
  const baseUrl = envVars['base_url'] || 'http://localhost:3000';
  const url = `${baseUrl}${path}`;

  // Build headers
  const headers: Record<string, string> = {};
  if (tc.reqHeaders) {
    for (const h of tc.reqHeaders) {
      if (h.name) headers[h.name] = replaceVariables(h.value || '', envVars);
    }
  }

  // Build query string
  const queryParts: string[] = [];
  if (tc.reqQuery) {
    for (const q of tc.reqQuery) {
      if (q.enable !== false && q.name) {
        queryParts.push(`${encodeURIComponent(q.name)}=${encodeURIComponent(replaceVariables(q.value || '', envVars))}`);
      }
    }
  }

  const fullUrl = queryParts.length > 0 ? `${url}?${queryParts.join('&')}` : url;

  try {
    const fetchOptions: RequestInit = { method, headers };
    if (tc.reqBodyOther && method !== 'GET' && method !== 'HEAD') {
      fetchOptions.body = tc.reqBodyOther;
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(fullUrl, fetchOptions);
    const resBody = await response.text();
    let jsonBody: unknown;
    try { jsonBody = JSON.parse(resBody); } catch { jsonBody = resBody; }

    // Run assertions
    const asserts: Array<{ type: string; expected: string; actual?: string; passed: boolean; description?: string }> = [];

    // 1. Check HTTP Code
    if (col.checkHttpCodeIs200) {
      asserts.push({
        type: 'status-code',
        expected: '200',
        actual: String(response.status),
        passed: response.status === 200,
        description: 'HTTP Status = 200',
      });
    }

    // 2. Check Response Field
    if (col.checkResponseField?.enable) {
      const fieldName = col.checkResponseField.name || 'code';
      const expectedVal = col.checkResponseField.value || '0';
      const actualVal = jsonBody && typeof jsonBody === 'object' ? String((jsonBody as any)[fieldName] ?? '') : '';
      asserts.push({
        type: 'response-field',
        expected: expectedVal,
        actual: actualVal,
        passed: actualVal === expectedVal,
        description: `Response.${fieldName} = ${expectedVal}`,
      });
    }

    // 3. Run collection-level script (simplified)
    if (col.checkScript?.enable && col.checkScript?.content) {
      try {
        const fn = new Function('status', 'body', 'headers', col.checkScript.content);
        fn(response.status, jsonBody, Object.fromEntries(response.headers.entries()));
        asserts.push({ type: 'script', expected: 'true', passed: true, description: 'Collection script passed' });
      } catch {
        asserts.push({ type: 'script', expected: 'true', passed: false, description: 'Collection script failed' });
      }
    }

    // 4. Run test-case script
    if (tc.enableScript && tc.testScript) {
      try {
        const fn = new Function('assert', 'status', 'body', 'headers', 'log', tc.testScript);
        const logs: string[] = [];
        fn(
          {
            equal: (a: unknown, b: unknown) => { if (a !== b) throw new Error(`Expected ${a} to equal ${b}`); },
            ok: (v: unknown) => { if (!v) throw new Error('Assertion failed'); },
            deepEqual: (a: unknown, b: unknown) => {
              if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`Deep equal failed`);
            },
          },
          response.status,
          jsonBody,
          Object.fromEntries(response.headers.entries()),
          (msg: string) => logs.push(msg),
        );
        asserts.push({ type: 'custom-script', expected: 'true', passed: true, description: 'Test script passed' });
      } catch (err: unknown) {
        asserts.push({
          type: 'custom-script',
          expected: 'true',
          passed: false,
          description: err instanceof Error ? err.message : 'Script error',
        });
      }
    }

    const allPassed = asserts.every(a => a.passed);
    return {
      caseId: tc._id,
      caseName: tc.casename,
      passed: allPassed,
      status: response.status,
      asserts,
    };
  } catch (err: unknown) {
    return {
      caseId: tc._id,
      caseName: tc.casename,
      passed: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function replaceVariables(text: string, variables: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, key) => variables[key] || `{{${key}}}`);
}
