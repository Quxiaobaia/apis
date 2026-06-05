/**
 * Search routes - YApi style
 * GET /api/interface/search - search within project
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { SearchService } from '../services/search.service';
import { resReturn } from '../utils/yapi-response';

const searchRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const searchService = new SearchService();

  /**
   * GET /api/interface/search
   * YApi 风格搜索（对齐 YApi server/controllers/search.js）
   * 查询参数：q=关键词，project_id=项目ID
   * 搜索范围：接口名称、接口路径、数据模型名称
   */
  fastify.get('/api/interface/search', {
    preHandler: fastify.yapiAuth,
  }, async (request: any, reply: any) => {
    const { q, project_id } = request.query;
    if (!q) return reply.send(resReturn([]));
    if (!project_id) return reply.send(resReturn([]));

    const results = await searchService.search(parseInt(project_id, 10), q, 20);
    return reply.send(resReturn(results));
  });
};

export default searchRoutes;
