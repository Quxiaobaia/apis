/**
 * Project related types shared between client and server
 */

export type ProjectRole = 'owner' | 'admin' | 'editor' | 'viewer';

export type AuthType = 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth2';

// ---- YApi-style env/types ----

export interface IProjectEnvHeader {
  name: string;
  value: string;
}

export interface IProjectEnvGlobal {
  name: string;
  value: string;
}

export interface IProjectEnv {
  name: string;
  domain: string;
  header: IProjectEnvHeader[];
  global: IProjectEnvGlobal[];
}

export interface IProjectTag {
  name: string;
  desc: string;
}

// ---- Permission & Settings ----

export interface IProjectPermission {
  user: string;
  role: ProjectRole;
}

export interface IProjectAuth {
  type: AuthType;
  config: Record<string, unknown>;
}

export interface IProjectSettings {
  baseUrl: string;
  auth: IProjectAuth;
}

// ---- Main Project interface ----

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

  // YApi-style fields
  basepath?: string;
  env?: IProjectEnv[];
  preScript?: string;
  afterScript?: string;
  projectMockScript?: string;
  isMockOpen?: boolean;
  isJson5?: boolean;
  tag?: IProjectTag[];
  switchNotice?: boolean;
  strictMode?: boolean;
  icon?: string;
  color?: string;
  openApiToken?: string;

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

  // YApi-style fields
  basepath?: string;
  env?: IProjectEnv[];
  preScript?: string;
  afterScript?: string;
  projectMockScript?: string;
  isMockOpen?: boolean;
  tag?: IProjectTag[];
  icon?: string;
  color?: string;
}
