/**
 * RBAC Authorization middleware and decorators
 */
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { TeamModel } from '../models/index.js';
import { ProjectModel } from '../models/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import {
  hasTeamPermission,
  hasProjectPermission,
  type TeamRole,
  type ProjectRole,
} from '@apis/shared';

// Role hierarchy: lower index = higher privilege
const TEAM_ROLE_HIERARCHY: TeamRole[] = ['owner', 'admin', 'member', 'guest'];
const PROJECT_ROLE_HIERARCHY: ProjectRole[] = ['owner', 'admin', 'editor', 'viewer'];

/**
 * Get the team role for a user in a team
 */
export async function getTeamRole(userId: string, teamId: string): Promise<TeamRole | null> {
  const team = await TeamModel.findById(teamId);
  if (!team) return null;

  // Owner check
  if (team.owner.toString() === userId) return 'owner';

  // Member role check
  const member = team.members.find((m) => m.user.toString() === userId);
  return (member?.role as TeamRole) ?? null;
}

/**
 * Get the project role for a user in a project
 */
export async function getProjectRole(
  userId: string,
  projectId: string,
): Promise<ProjectRole | null> {
  const project = await ProjectModel.findById(projectId);
  if (!project) return null;

  // Check project-level permissions first
  const permission = project.permissions.find((p) => p.user.toString() === userId);
  if (permission) return permission.role as ProjectRole;

  // Fall back to team-level role mapping
  const teamRole = await getTeamRole(userId, project.team.toString());
  if (!teamRole) return null;

  // Map team role to project role
  const roleMap: Record<TeamRole, ProjectRole> = {
    owner: 'owner',
    admin: 'admin',
    member: 'editor',
    guest: 'viewer',
  };
  return roleMap[teamRole];
}

/**
 * Check if a role meets the minimum required level
 */
function meetsMinTeamRole(userRole: TeamRole, requiredRole: TeamRole): boolean {
  const userLevel = TEAM_ROLE_HIERARCHY.indexOf(userRole);
  const requiredLevel = TEAM_ROLE_HIERARCHY.indexOf(requiredRole);
  return userLevel <= requiredLevel;
}

function meetsMinProjectRole(userRole: ProjectRole, requiredRole: ProjectRole): boolean {
  const userLevel = PROJECT_ROLE_HIERARCHY.indexOf(userRole);
  const requiredLevel = PROJECT_ROLE_HIERARCHY.indexOf(requiredRole);
  return userLevel <= requiredLevel;
}

/**
 * Fastify preHandler: Require team membership with minimum role
 */
export function requireTeamRole(minRole: TeamRole) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = (request.user as any)?._id || (request.user as any)?.userId;
    if (!userId) {
      throw new ForbiddenError('Authentication required');
    }

    const teamId = (request.params as any)?.teamId || (request.body as any)?.teamId;
    if (!teamId) {
      throw new ForbiddenError('Team ID is required');
    }

    const role = await getTeamRole(userId, teamId);
    if (!role) {
      throw new NotFoundError('Team', teamId);
    }

    if (!meetsMinTeamRole(role, minRole)) {
      throw new ForbiddenError(
        `Requires team role '${minRole}' or higher, but you have '${role}'`,
      );
    }

    // Attach role info to request for downstream use
    (request as any).teamRole = role;
  };
}

/**
 * Fastify preHandler: Require project access with minimum role
 */
export function requireProjectRole(minRole: ProjectRole) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = (request.user as any)?._id || (request.user as any)?.userId;
    if (!userId) {
      throw new ForbiddenError('Authentication required');
    }

    const projectId =
      (request.params as any)?.projectId || (request.body as any)?.projectId;
    if (!projectId) {
      throw new ForbiddenError('Project ID is required');
    }

    const role = await getProjectRole(userId, projectId);
    if (!role) {
      throw new NotFoundError('Project', projectId);
    }

    if (!meetsMinProjectRole(role, minRole)) {
      throw new ForbiddenError(
        `Requires project role '${minRole}' or higher, but you have '${role}'`,
      );
    }

    // Attach role info to request for downstream use
    (request as any).projectRole = role;
  };
}

/**
 * Check a specific permission for a project context
 */
export function requireProjectPermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = (request.user as any)?._id || (request.user as any)?.userId;
    if (!userId) {
      throw new ForbiddenError('Authentication required');
    }

    const projectId =
      (request.params as any)?.projectId || (request.body as any)?.projectId;
    if (!projectId) {
      throw new ForbiddenError('Project ID is required');
    }

    const role = await getProjectRole(userId, projectId);
    if (!role || !hasProjectPermission(role, permission)) {
      throw new ForbiddenError(`You don't have permission: ${permission}`);
    }

    (request as any).projectRole = role;
  };
}
