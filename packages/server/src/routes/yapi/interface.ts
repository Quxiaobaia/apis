/**
 * YApi 风格接口路由
 * 对齐 YApi server/router.js interface 配置（18 个端点）
 */
import type { FastifyInstance } from 'fastify';
import { yapiInterfaceService } from '../../services/yapi-interface.service';

export default async function yapiInterfaceRoutes(fastify: FastifyInstance) {
  const prefix = '/api/interface';
  const auth = { preHandler: fastify.yapiAuth };

  // 接口 CRUD
  fastify.post(`${prefix}/add`, { ...auth, handler: (r, rp) => yapiInterfaceService.add(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/list`, { ...auth, handler: (r, rp) => yapiInterfaceService.list(r, rp) });
  fastify.get(`${prefix}/get`, { ...auth, handler: (r, rp) => yapiInterfaceService.get(r, rp) });
  fastify.post(`${prefix}/up`, { ...auth, handler: (r, rp) => yapiInterfaceService.up(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/del`, { ...auth, handler: (r, rp) => yapiInterfaceService.del(r, rp) });
  fastify.post(`${prefix}/save`, { ...auth, handler: (r, rp) => yapiInterfaceService.save(r, rp, r.yapiUser!) });
  fastify.get(`${prefix}/list_cat`, { ...auth, handler: (r, rp) => yapiInterfaceService.listByCat(r, rp) });
  fastify.get(`${prefix}/list_menu`, { ...auth, handler: (r, rp) => yapiInterfaceService.listMenu(r, rp) });
  fastify.get(`${prefix}/list_open`, { ...auth, handler: (r, rp) => yapiInterfaceService.listOpen(r, rp) });
  fastify.post(`${prefix}/up_index`, { ...auth, handler: (r, rp) => yapiInterfaceService.upIndex(r, rp) });
  fastify.post(`${prefix}/schema2json`, { ...auth, handler: (r, rp) => yapiInterfaceService.schema2json(r, rp) });
  fastify.get(`${prefix}/get_custom_field`, { ...auth, handler: (r, rp) => yapiInterfaceService.getCustomField(r, rp) });

  // 分类 CRUD
  fastify.post(`${prefix}/add_cat`, { ...auth, handler: (r, rp) => yapiInterfaceService.addCat(r, rp, r.yapiUser!) });
  fastify.post(`${prefix}/up_cat`, { ...auth, handler: (r, rp) => yapiInterfaceService.upCat(r, rp) });
  fastify.post(`${prefix}/del_cat`, { ...auth, handler: (r, rp) => yapiInterfaceService.delCat(r, rp) });
  fastify.get(`${prefix}/getCatMenu`, { ...auth, handler: (r, rp) => yapiInterfaceService.getCatMenu(r, rp) });
  fastify.post(`${prefix}/up_cat_index`, { ...auth, handler: (r, rp) => yapiInterfaceService.upCatIndex(r, rp) });
}
