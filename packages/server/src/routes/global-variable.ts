/**
 * Global Variables Routes
 * 全局变量 CRUD（跨项目使用）
 */
import type { FastifyInstance } from 'fastify';
import { GlobalVariableModel } from '../models/index.js';

export default async function globalVariableRoutes(fastify: FastifyInstance) {
  // All routes require authentication
  fastify.addHook('preHandler', fastify.authenticate);

  // GET /api/globals - 获取当前用户的所有全局变量
  fastify.get('/', async (request, reply) => {
    const user = request.user!;
    const variables = await GlobalVariableModel
      .find({ user: user._id })
      .sort({ sort: 1, key: 1 })
      .lean();

    return {
      data: {
        items: variables,
        total: variables.length,
      },
    };
  });

  // POST /api/globals - 创建全局变量
  fastify.post('/', async (request, reply) => {
    const user = request.user!;
    const { key, value, description, isSecret } = request.body as any;

    if (!key || key.trim() === '') {
      return reply.status(400).send({ message: 'Key is required' });
    }

    // 检查是否已存在相同的 key
    const existing = await GlobalVariableModel.findOne({
      user: user._id,
      key: key.trim(),
    });
    if (existing) {
      return reply.status(409).send({ message: `Global variable "${key}" already exists` });
    }

    const variable = await GlobalVariableModel.create({
      user: user._id,
      key: key.trim(),
      value: value || '',
      description: description || '',
      isSecret: isSecret || false,
    });

    reply.status(201).send({ data: variable });
  });

  // PATCH /api/globals/:id - 更新全局变量
  fastify.patch('/:id', async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as any;
    const updates = request.body as any;

    const variable = await GlobalVariableModel.findOne({
      _id: id,
      user: user._id,
    });

    if (!variable) {
      return reply.status(404).send({ message: 'Global variable not found' });
    }

    // 如果修改 key，检查唯一性
    if (updates.key && updates.key !== variable.key) {
      const duplicate = await GlobalVariableModel.findOne({
        user: user._id,
        key: updates.key.trim(),
      });
      if (duplicate) {
        return reply.status(409).send({ message: `Global variable "${updates.key}" already exists` });
      }
    }

    Object.assign(variable, {
      ...updates,
      key: updates.key ? updates.key.trim() : variable.key,
    });
    await variable.save();

    return { data: variable };
  });

  // DELETE /api/globals/:id - 删除全局变量
  fastify.delete('/:id', async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as any;

    const variable = await GlobalVariableModel.findOne({
      _id: id,
      user: user._id,
    });

    if (!variable) {
      return reply.status(404).send({ message: 'Global variable not found' });
    }

    await variable.deleteOne();
    return { data: { success: true } };
  });
}
