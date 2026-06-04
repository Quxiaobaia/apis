/**
 * Schema service - Business logic for data model management
 */
import { Types } from 'mongoose';
import { SchemaModel, ApiEndpointModel } from '../models/index.js';
import { NotFoundError } from '../utils/errors.js';

export class SchemaService {
  async create(data: {
    name: string;
    project: string;
    group?: string;
    definition: Record<string, unknown>;
  }) {
    const schema = await SchemaModel.create(data);

    // Update usedBy references for endpoints that reference this schema
    // (This will be done when endpoints are updated to reference the schema)

    return schema;
  }

  async findById(schemaId: string) {
    const schema = await SchemaModel.findById(schemaId)
      .populate('project', 'name')
      .populate('group', 'name');
    if (!schema) throw new NotFoundError('Schema', schemaId);
    return schema;
  }

  async findByProject(projectId: string) {
    return SchemaModel.find({ project: projectId }).sort({ name: 1 });
  }

  async update(schemaId: string, data: { name?: string; group?: string; definition?: Record<string, unknown> }) {
    const schema = await SchemaModel.findById(schemaId);
    if (!schema) throw new NotFoundError('Schema', schemaId);

    if (data.name !== undefined) schema.name = data.name;
    if (data.group !== undefined) schema.group = data.group ? new Types.ObjectId(data.group) : undefined;
    if (data.definition !== undefined) {
      schema.definition = data.definition;
      schema.version += 1;
    }

    await schema.save();
    return schema;
  }

  async delete(schemaId: string) {
    const schema = await SchemaModel.findById(schemaId);
    if (!schema) throw new NotFoundError('Schema', schemaId);

    // Check if schema is used by any endpoints
    if (schema.usedBy.length > 0) {
      // Remove reference from endpoints
      await ApiEndpointModel.updateMany(
        { schemas: schema._id },
        { $pull: { schemas: schema._id } },
      );
    }

    await schema.deleteOne();
  }
}
