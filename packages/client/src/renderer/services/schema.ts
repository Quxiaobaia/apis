/**
 * Schema (data model) API service
 */
import request from './request';
import type { ISchema, ICreateSchema, IUpdateSchema } from '@apis/shared';

export const schemaApi = {
  /** List all schemas in a project */
  listByProject: (projectId: string) =>
    request.get<ISchema[]>(`/api/schemas/project/${projectId}`),

  /** Get schema details */
  get: (schemaId: string) =>
    request.get<ISchema>(`/api/schemas/${schemaId}`),

  /** Create a new schema */
  create: (data: ICreateSchema) =>
    request.post<ISchema>('/api/schemas', data),

  /** Update a schema */
  update: (schemaId: string, data: IUpdateSchema) =>
    request.patch<ISchema>(`/api/schemas/${schemaId}`, data),

  /** Delete a schema */
  delete: (schemaId: string) =>
    request.delete(`/api/schemas/${schemaId}`),
};
