/**
 * YApi 风格测试集合路由（16 端点）
 */
import type { FastifyInstance } from 'fastify';
import { yapiColService } from '../../services/yapi-col.service';

export default async function yapiColRoutes(fastify: FastifyInstance) {
  const prefix = '/api/col';
  const auth = { preHandler: fastify.yapiAuth };

  fastify.post(`${prefix}/add_col`, { ...auth, handler: (r, rp) => yapiColService.addCol(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/list`, { ...auth, handler: (r, rp) => yapiColService.list(r, rp) });
  fastify.post(`${prefix}/up_col`, { ...auth, handler: (r, rp) => yapiColService.upCol(r, rp) });
  fastify.get(`${prefix}/del_col`, { ...auth, handler: (r, rp) => yapiColService.delCol(r, rp) });
  fastify.post(`${prefix}/up_col_index`, { ...auth, handler: (r, rp) => yapiColService.upColIndex(r, rp) });
  fastify.get(`${prefix}/case_list`, { ...auth, handler: (r, rp) => yapiColService.getCaseList(r, rp) });
  fastify.get(`${prefix}/case`, { ...auth, handler: (r, rp) => yapiColService.getCase(r, rp) });
  fastify.post(`${prefix}/add_case`, { ...auth, handler: (r, rp) => yapiColService.addCase(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/up_case`, { ...auth, handler: (r, rp) => yapiColService.upCase(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/del_case`, { ...auth, handler: (r, rp) => yapiColService.delCase(r, rp) });
  fastify.post(`${prefix}/up_case_index`, { ...auth, handler: (r, rp) => yapiColService.upCaseIndex(r, rp) });
  fastify.post(`${prefix}/run_script`, { ...auth, handler: (r, rp) => yapiColService.runScript(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/run_collection`, { ...auth, handler: (r, rp) => yapiColService.runCollection(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/case_env_list`, { ...auth, handler: (r, rp) => yapiColService.getCaseEnvList(r, rp) });
  fastify.post(`${prefix}/add_case_list`, { ...auth, handler: (r, rp) => yapiColService.addCaseList(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/clone_case_list`, { ...auth, handler: (r, rp) => yapiColService.cloneCaseList(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/case_list_by_var_params`, { ...auth, handler: (r, rp) => yapiColService.getCaseList(r, rp) });
}
