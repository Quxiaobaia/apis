/**
 * RBAC Permission definitions
 */

// Team-level roles and their allowed actions
export const TEAM_ROLES = ['owner', 'admin', 'member', 'guest'] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const TEAM_PERMISSIONS: Record<TeamRole, string[]> = {
  owner: [
    'team:delete',
    'team:transfer',
    'team:update',
    'team:member:invite',
    'team:member:remove',
    'team:member:update-role',
    'project:create',
    'project:read',
    'project:update',
    'project:delete',
  ],
  admin: [
    'team:update',
    'team:member:invite',
    'team:member:remove',
    'team:member:update-role',
    'project:create',
    'project:read',
    'project:update',
    'project:delete',
  ],
  member: [
    'project:create',
    'project:read',
    'project:update',
  ],
  guest: [
    'project:read',
  ],
};

// Project-level roles and their allowed actions
export const PROJECT_ROLES = ['owner', 'admin', 'editor', 'viewer'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const PROJECT_PERMISSIONS: Record<ProjectRole, string[]> = {
  owner: [
    'project:delete',
    'project:transfer',
    'project:settings',
    'project:member:manage',
    'project:import',
    'project:export',
    'endpoint:create',
    'endpoint:read',
    'endpoint:update',
    'endpoint:delete',
    'schema:create',
    'schema:read',
    'schema:update',
    'schema:delete',
    'mock:create',
    'mock:read',
    'mock:update',
    'mock:delete',
    'environment:create',
    'environment:read',
    'environment:update',
    'environment:delete',
  ],
  admin: [
    'project:settings',
    'project:member:manage',
    'project:import',
    'project:export',
    'endpoint:create',
    'endpoint:read',
    'endpoint:update',
    'endpoint:delete',
    'schema:create',
    'schema:read',
    'schema:update',
    'schema:delete',
    'mock:create',
    'mock:read',
    'mock:update',
    'mock:delete',
    'environment:create',
    'environment:read',
    'environment:update',
    'environment:delete',
  ],
  editor: [
    'endpoint:create',
    'endpoint:read',
    'endpoint:update',
    'endpoint:delete',
    'schema:create',
    'schema:read',
    'schema:update',
    'schema:delete',
    'mock:create',
    'mock:read',
    'mock:update',
    'mock:delete',
    'environment:read',
  ],
  viewer: [
    'endpoint:read',
    'schema:read',
    'mock:read',
    'environment:read',
  ],
};

/**
 * Check if a team role has a specific permission
 */
export function hasTeamPermission(role: TeamRole, permission: string): boolean {
  return TEAM_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Check if a project role has a specific permission
 */
export function hasProjectPermission(role: ProjectRole, permission: string): boolean {
  return PROJECT_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Get the minimum team role required for a permission
 */
export function getMinTeamRoleForPermission(permission: string): TeamRole | null {
  const roleOrder: TeamRole[] = ['owner', 'admin', 'member', 'guest'];
  for (const role of roleOrder) {
    if (TEAM_PERMISSIONS[role].includes(permission)) {
      return role;
    }
  }
  return null;
}

/**
 * Get the minimum project role required for a permission
 */
export function getMinProjectRoleForPermission(permission: string): ProjectRole | null {
  const roleOrder: ProjectRole[] = ['owner', 'admin', 'editor', 'viewer'];
  for (const role of roleOrder) {
    if (PROJECT_PERMISSIONS[role].includes(permission)) {
      return role;
    }
  }
  return null;
}
