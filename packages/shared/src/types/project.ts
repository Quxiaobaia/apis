/**
 * Project related types shared between client and server
 */

export type ProjectRole = 'owner' | 'admin' | 'editor' | 'viewer';

export type AuthType = 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth2';

export interface IProjectPermission {
  user: string;
  role: ProjectRole;
}

export interface IProjectSettings {
  baseUrl: string;
  auth: {
    type: AuthType;
    config: Record<string, unknown>;
  };
}

export interface IProject {
  _id: string;
  name: string;
  description?: string;
  team: string;
  members: string[];
  permissions: IProjectPermission[];
  settings: IProjectSettings;
  currentVersion: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateProject {
  name: string;
  description?: string;
  teamId: string;
}

export interface IUpdateProject {
  name?: string;
  description?: string;
  settings?: Partial<IProjectSettings>;
  isArchived?: boolean;
}
