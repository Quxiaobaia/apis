/**
 * Version history related types
 */

export type VersionTargetType = 'endpoint' | 'schema' | 'project';
export type VersionAction = 'create' | 'update' | 'delete' | 'restore';

export interface IVersionHistory {
  _id: string;
  targetType: VersionTargetType;
  targetId: string;
  author: string;
  action: VersionAction;
  snapshot: Record<string, unknown>;
  diff?: Record<string, unknown>;
  previousVersion?: string;
  message?: string;
  createdAt: string;
}

export interface IVersionHistoryQuery {
  targetType?: VersionTargetType;
  targetId?: string;
  action?: VersionAction;
  page?: number;
  limit?: number;
}
