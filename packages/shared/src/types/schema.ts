/**
 * Schema (data model) related types
 */

export interface ISchema {
  _id: string;
  name: string;
  project: string;
  group?: string;
  definition: Record<string, unknown>; // JSON Schema format
  version: number;
  usedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ICreateSchema {
  name: string;
  project: string;
  group?: string;
  definition: Record<string, unknown>;
}

export interface IUpdateSchema {
  name?: string;
  group?: string;
  definition?: Record<string, unknown>;
}
