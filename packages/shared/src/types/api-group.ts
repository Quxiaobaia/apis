/**
 * ApiGroup (API folder tree) related types
 */

export interface IApiGroup {
  _id: string;
  name: string;
  project: string;
  parent: string | null;
  children: string[];
  sort: number;
  description?: string;
  isExpanded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateGroup {
  name: string;
  project: string;
  parent?: string | null;
  description?: string;
}

export interface IUpdateGroup {
  name?: string;
  parent?: string | null;
  sort?: number;
  description?: string;
  isExpanded?: boolean;
}

export interface IMoveGroup {
  parentId: string | null;
  sort: number;
}
