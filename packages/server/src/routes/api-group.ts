/**
 * API Group routes - Tree structure management
 */
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ApiGroupModel } from '../models/index.js';
import { requireProjectRole } from '../services/rbac.service.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';

const apiGroupRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  /**
   * GET /api/groups/project/:projectId
   * Get all groups for a project (as tree)
   */
  fastify.get(
    '/project/:projectId',
    { preHandler: [fastify.authenticate, requireProjectRole('viewer')] },
    async (request) => {
      const { projectId } = request.params as { projectId: string };
      return ApiGroupModel.find({ project: projectId }).sort({ sort: 1, createdAt: 1 });
    },
  );

  /**
   * POST /api/groups
   * Create a new group
   */
  fastify.post(
    '/',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const body = request.body as {
        name: string;
        project: string;
        parent?: string | null;
        description?: string;
      };

      const group = await ApiGroupModel.create({
        name: body.name,
        project: body.project,
        parent: body.parent || null,
        description: body.description,
      });

      // Update parent's children array if parent exists
      if (body.parent) {
        await ApiGroupModel.findByIdAndUpdate(body.parent, {
          $push: { children: group._id },
        });
      }

      return reply.status(201).send(group);
    },
  );

  /**
   * PATCH /api/groups/:groupId
   * Update a group
   */
  fastify.patch(
    '/:groupId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const { groupId } = request.params as { groupId: string };
      const body = request.body as {
        name?: string;
        parent?: string | null;
        sort?: number;
        description?: string;
        isExpanded?: boolean;
      };

      const group = await ApiGroupModel.findById(groupId);
      if (!group) throw new NotFoundError('ApiGroup', groupId);

      // Handle parent change (move group)
      if (body.parent !== undefined && body.parent !== group.parent?.toString()) {
        // Remove from old parent
        if (group.parent) {
          await ApiGroupModel.findByIdAndUpdate(group.parent, {
            $pull: { children: group._id },
          });
        }

        // Add to new parent
        if (body.parent) {
          await ApiGroupModel.findByIdAndUpdate(body.parent, {
            $push: { children: group._id },
          });
        }

        group.parent = body.parent || null;
      }

      if (body.name !== undefined) group.name = body.name;
      if (body.sort !== undefined) group.sort = body.sort;
      if (body.description !== undefined) group.description = body.description;
      if (body.isExpanded !== undefined) group.isExpanded = body.isExpanded;

      await group.save();
      return group;
    },
  );

  /**
   * DELETE /api/groups/:groupId
   * Delete a group and all its children
   */
  fastify.delete(
    '/:groupId',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request, reply) => {
      const { groupId } = request.params as { groupId: string };

      const group = await ApiGroupModel.findById(groupId);
      if (!group) throw new NotFoundError('ApiGroup', groupId);

      // Recursively collect all descendant IDs
      const descendantIds = await collectDescendants(groupId);

      // Remove all descendants
      await ApiGroupModel.deleteMany({ _id: { $in: descendantIds } });

      // Remove from parent's children
      if (group.parent) {
        await ApiGroupModel.findByIdAndUpdate(group.parent, {
          $pull: { children: group._id },
        });
      }

      // Delete the group itself
      await group.deleteOne();

      return reply.status(204).send();
    },
  );

  /**
   * POST /api/groups/batch-sort
   * Batch update sort order and parent
   */
  fastify.post(
    '/batch-sort',
    { preHandler: [fastify.authenticate, requireProjectRole('editor')] },
    async (request) => {
      const body = request.body as { items: { id: string; sort: number; parent?: string }[] };

      const bulkOps = body.items.map((item) => ({
        updateOne: {
          filter: { _id: item.id },
          update: {
            sort: item.sort,
            ...(item.parent !== undefined && { parent: item.parent || null }),
          },
        },
      }));

      await ApiGroupModel.bulkWrite(bulkOps);
      return { success: true };
    },
  );
};

/**
 * Recursively collect all descendant group IDs
 */
async function collectDescendants(parentId: string): Promise<string[]> {
  const ids: string[] = [parentId];
  const children = await ApiGroupModel.find({ parent: parentId });

  for (const child of children) {
    const childDescendants = await collectDescendants(child._id.toString());
    ids.push(...childDescendants);
  }

  return ids;
}

export default apiGroupRoutes;
