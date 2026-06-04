/**
 * Endpoint service - Business logic for API endpoint management
 */
import { Types } from 'mongoose';
import { ApiEndpointModel } from '../models/index.js';
import { NotFoundError, ConflictError } from '../utils/errors.js';

export class EndpointService {
  async create(data: {
    name: string;
    group: string;
    project: string;
    method: string;
    path: string;
    description?: string;
    status?: string;
    tags?: { key: string; value: string }[];
  }) {
    // Check for duplicate method+path in project
    const existing = await ApiEndpointModel.findOne({
      project: data.project,
      method: data.method,
      path: data.path,
    });
    if (existing) {
      throw new ConflictError(
        `Endpoint ${data.method} ${data.path} already exists in this project`,
      );
    }

    const endpoint = await ApiEndpointModel.create({
      ...data,
      request: {
        pathParams: [],
        queryParams: [],
        headers: [],
        body: null,
      },
      responses: [],
      schemas: [],
      version: 1,
    });

    return endpoint;
  }

  async findById(endpointId: string) {
    const endpoint = await ApiEndpointModel.findById(endpointId)
      .populate('group', 'name')
      .populate('lastEditedBy', 'username email avatar');
    if (!endpoint) throw new NotFoundError('Endpoint', endpointId);
    return endpoint;
  }

  async findByGroup(groupId: string) {
    return ApiEndpointModel.find({ group: groupId }).sort({ sort: 1, createdAt: 1 });
  }

  async findByProject(projectId: string) {
    return ApiEndpointModel.find({ project: projectId })
      .populate('group', 'name')
      .sort({ group: 1, sort: 1, createdAt: 1 });
  }

  async update(endpointId: string, data: Record<string, unknown>, userId: string) {
    const endpoint = await ApiEndpointModel.findById(endpointId);
    if (!endpoint) throw new NotFoundError('Endpoint', endpointId);

    // Check method+path uniqueness if changing
    if (data.method || data.path) {
      const method = (data.method as string) || endpoint.method;
      const path = (data.path as string) || endpoint.path;
      const existing = await ApiEndpointModel.findOne({
        project: endpoint.project,
        method,
        path,
        _id: { $ne: endpointId },
      });
      if (existing) {
        throw new ConflictError(`Endpoint ${method} ${path} already exists in this project`);
      }
    }

    Object.assign(endpoint, data);
    endpoint.lastEditedBy = new Types.ObjectId(userId);
    endpoint.version += 1;
    await endpoint.save();

    return endpoint;
  }

  async delete(endpointId: string) {
    const endpoint = await ApiEndpointModel.findByIdAndDelete(endpointId);
    if (!endpoint) throw new NotFoundError('Endpoint', endpointId);
  }

  async batchSort(items: { id: string; sort: number; group?: string }[]) {
    const bulkOps = items.map((item) => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(item.id) },
        update: {
          ...(item.sort !== undefined && { sort: item.sort }),
          ...(item.group && { group: new Types.ObjectId(item.group) }),
        },
      },
    }));

    await ApiEndpointModel.bulkWrite(bulkOps);
  }
}
