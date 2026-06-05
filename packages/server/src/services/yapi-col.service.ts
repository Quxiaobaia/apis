/**
 * YApi 测试集合 + 用例服务
 * 对齐 YApi server/controllers/interfaceCol.js（16 个端点）
 */
import { InterfaceColModel, InterfaceCaseModel, ApiEndpointModel, ProjectModel, EnvironmentModel } from '../models';
import { resReturn, resError } from '../utils/yapi-response';
import { yapiTime } from '../utils/yapi-crypto';
import type { YApiAuthUser } from '../plugins/yapi-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  runSingleCase,
  runCollection,
  type TestResult,
  type RunCollectionResult,
} from './test-runner';

export class YApiColService {

  async addCol(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { name, project_id, desc, color } = request.body as any;
    if (!name || !project_id) return reply.send(resReturn(null, 400, '名称和项目id不能为空'));

    const result = await InterfaceColModel.create({
      name, project_id, desc: desc || '', color: color || '',
      uid: currentUser.uid, add_time: yapiTime(), up_time: yapiTime(),
    });
    return reply.send(resReturn(result));
  }

  async list(request: FastifyRequest, reply: FastifyReply) {
    const project_id = parseInt((request.query as any).project_id, 10);
    if (!project_id) return reply.send(resReturn(null, 400, '项目id不能为空'));

    const list = await InterfaceColModel.find({ project_id }).lean();
    return reply.send(resReturn(list));
  }

  async upCol(request: FastifyRequest, reply: FastifyReply) {
    const { id, name, desc, color } = request.body as any;
    const updateData: Record<string, any> = { up_time: yapiTime() };
    if (name) updateData.name = name;
    if (desc !== undefined) updateData.desc = desc;
    if (color) updateData.color = color;

    const result = await InterfaceColModel.findByIdAndUpdate(id, updateData, { new: true });
    return reply.send(resReturn(result));
  }

  async delCol(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.query as any).id, 10);
    await InterfaceColModel.findByIdAndDelete(id).catch(() => {});
    await InterfaceCaseModel.deleteMany({ col_id: id }).catch(() => {});
    return reply.send(resReturn('ok'));
  }

  async upColIndex(request: FastifyRequest, reply: FastifyReply) {
    const { id, index } = request.body as any;
    await InterfaceColModel.findByIdAndUpdate(id, { index });
    return reply.send(resReturn('ok'));
  }

  // ============================================================
  // 用例 CRUD
  // ============================================================

  async addCase(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const result = await InterfaceCaseModel.create({
      ...params, col_id: params.col_id, uid: currentUser.uid,
      add_time: yapiTime(), up_time: yapiTime(),
    });
    return reply.send(resReturn(result));
  }

  async getCaseList(request: FastifyRequest, reply: FastifyReply) {
    const col_id = parseInt((request.query as any).col_id, 10);
    if (!col_id) return reply.send(resReturn(null, 400, 'col_id不能为空'));

    const list = await InterfaceCaseModel.find({ col_id }).sort({ index: 1 }).lean();
    return reply.send(resReturn(list));
  }

  async getCase(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.query as any).id, 10);
    const result = await InterfaceCaseModel.findById(id).lean();
    return reply.send(resReturn(result));
  }

  async upCase(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const result = await InterfaceCaseModel.findByIdAndUpdate(
      params._id,
      { ...params, up_time: yapiTime(), uid: currentUser.uid },
      { new: true },
    );
    return reply.send(resReturn(result));
  }

  async delCase(request: FastifyRequest, reply: FastifyReply) {
    const id = parseInt((request.query as any).id, 10);
    await InterfaceCaseModel.findByIdAndDelete(id);
    return reply.send(resReturn('ok'));
  }

  async upCaseIndex(request: FastifyRequest, reply: FastifyReply) {
    const { id, index } = request.body as any;
    await InterfaceCaseModel.findByIdAndUpdate(id, { index });
    return reply.send(resReturn('ok'));
  }

  /**
   * 运行测试脚本
   * 移植自 YApi commons.js runCaseScript()
   * 请求响应由调用方传入（params.response）
   */
  async runScript(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const params = request.body as any;
    const { response, script, col_id, interface_id } = params;
    if (!response || !col_id) {
      return reply.send(resError(400, '缺少 response 或 col_id 参数'));
    }

    const colData = await InterfaceColModel.findById(col_id).lean();
    if (!colData) return reply.send(resError(400, '测试集合不存在'));

    const logs: string[] = [];
    const context: Record<string, unknown> = {
      assert: require('assert'),
      status: response.status,
      body: typeof response.body === 'string' ? (() => { try { return JSON.parse(response.body); } catch { return response.body; } })() : response.body,
      header: response.header || {},
      records: params.records || {},
      params: params.params || {},
      log: (msg: unknown) => { logs.push(`log: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`); },
    };

    try {
      // 1. 检查 HTTP 状态码
      if ((colData as any).checkHttpCodeIs200) {
        if (+response.status !== 200) {
          throw new Error('Http status code 不是 200，请检查(该规则来源于 [测试集->通用规则配置] )');
        }
      }

      // 2. 检查响应字段
      const cf = (colData as any).checkResponseField;
      if (cf?.enable) {
        const body = context.body;
        const actual = body && typeof body === 'object' ? String((body as Record<string, unknown>)[cf.name ?? 'code'] ?? '') : '';
        if (actual !== (cf.value ?? '0')) {
          throw new Error(`返回json ${(cf.name ?? 'code')} 值不是${cf.value ?? '0'}，请检查(该规则来源于 [测试集->通用规则配置] )`);
        }
      }

      // 3. 检查响应 Schema
      if ((colData as any).checkResponseSchema && interface_id) {
        const iface = await ApiEndpointModel.findById(interface_id).lean();
        if (iface && (iface as any).res_body_is_json_schema && (iface as any).res_body) {
          try {
            const schema = typeof (iface as any).res_body === 'string'
              ? JSON.parse((iface as any).res_body)
              : (iface as any).res_body;
            const Ajv = require('ajv');
            const ajv = new Ajv();
            const valid = ajv.validate(schema, context.body);
            if (!valid) {
              throw new Error(`返回Json 不符合 response 定义的数据结构,原因: ${JSON.stringify(ajv.errors)}\n数据结构如下：\n${JSON.stringify(schema, null, 2)}`);
            }
          } catch (e: unknown) {
            if (e instanceof Error && e.message.includes('返回Json')) throw e;
            logs.push(`Schema 校验异常: ${e instanceof Error ? e.message : String(e)}`);
          }
        }
      }

      // 4. 执行集合级脚本
      const cs = (colData as any).checkScript;
      if (cs?.enable && cs?.content) {
        logs.push(`执行集合脚本: ${cs.content}`);
        const { runScriptInSandbox } = await import('../utils/mock-sandbox');
        await runScriptInSandbox({ ...context, Random: (await import('mockjs')).Random }, cs.content);
      }

      // 5. 执行用例级脚本
      if (script) {
        logs.push(`执行用例脚本: ${script}`);
        const { runScriptInSandbox } = await import('../utils/mock-sandbox');
        await runScriptInSandbox({ ...context, Random: (await import('mockjs')).Random }, script);
      }

      return reply.send(resReturn({ passed: true, logs }));
    } catch (err: unknown) {
      logs.push(`Error: ${err instanceof Error ? err.message : String(err)}`);
      return reply.send(resReturn({ passed: false, logs }, 400, err instanceof Error ? err.message : String(err)));
    }
  }

  /**
   * 获取测试集合的环境变量列表
   * 移植自 YApi interfaceCol.js getCaseEnvList()
   */
  async getCaseEnvList(request: FastifyRequest, reply: FastifyReply) {
    const col_id = parseInt((request.query as any).col_id, 10);
    if (!col_id) return reply.send(resReturn(null, 400, 'col_id不能为空'));

    const colData = await InterfaceColModel.findById(col_id).lean();
    if (!colData) return reply.send(resReturn(null, 400, '测试集合不存在'));

    // 获取集合下所有用例关联的项目，去重
    const caseList = await InterfaceCaseModel.find({ col_id }).lean();
    const projectIdSet = new Set(caseList.map((c: any) => c.project_id).filter(Boolean));
    const projectList = [...projectIdSet];

    // 获取每个项目及环境变量
    const result: Array<{ name: string; env: unknown[] }> = [];
    for (const pid of projectList) {
      const proj = await ProjectModel.findById(pid).lean();
      if (proj) {
        result.push({
          name: (proj as any).name || `项目${pid}`,
          env: (proj as any).env || [],
        });
      }
    }
      return reply.send(resReturn(result));
  }

  /**
   * 运行测试集合（批量运行所有用例）
   * 移植自 YApi 自动化测试集合运行逻辑
   */
  async runCollection(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { col_id, environment_id, base_url } = request.body as any;
    if (!col_id) return reply.send(resReturn(null, 400, 'col_id 不能为空'));

    try {
      const { runCollection } = await import('./test-runner');
      const result = await runCollection(
        parseInt(col_id, 10),
        environment_id ? parseInt(environment_id, 10) : undefined,
        base_url,
        {
          InterfaceColModel,
          InterfaceCaseModel,
          ApiEndpointModel,
          ProjectModel,
          EnvironmentModel,
        },
      );

      return reply.send(resReturn({
        col_id,
        result: result.results,
        summary: {
          total: result.total,
          passed: result.passed,
          failed: result.failed,
          duration: result.duration,
          run_at: result.runAt,
        },
        html_report: result.htmlReport,
      }));
    } catch (e: unknown) {
      const err = e as Error;
      return reply.send(resReturn(null, 400, err.message));
    }
  }

  async addCaseList(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { col_id, cases } = request.body as any;
    if (!col_id || !Array.isArray(cases)) return reply.send(resReturn(null, 400, '参数错误'));

    const docs = cases.map((c: any) => ({
      ...c, col_id, uid: currentUser.uid, add_time: yapiTime(), up_time: yapiTime(),
    }));
    const result = await InterfaceCaseModel.insertMany(docs);
    return reply.send(resReturn(result));
  }

  async cloneCaseList(request: FastifyRequest, reply: FastifyReply, currentUser: YApiAuthUser) {
    const { col_id, case_ids, target_col_id } = request.body as any;
    const sourceCases = await InterfaceCaseModel.find({ _id: { $in: case_ids } }).lean();

    const docs = sourceCases.map((c: any) => ({
      ...c, _id: undefined, col_id: target_col_id || col_id,
      uid: currentUser.uid, add_time: yapiTime(), up_time: yapiTime(),
    }));
    const result = await InterfaceCaseModel.insertMany(docs);
    return reply.send(resReturn(result));
  }
}

export const yapiColService = new YApiColService();
