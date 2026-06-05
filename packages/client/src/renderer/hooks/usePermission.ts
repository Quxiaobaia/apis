/**
 * Permission check hook - role-based access control
 */
import { useMemo } from 'react';
import { ROLES } from '../types/constants';

interface PermissionCheck {
  canEdit: boolean;   // Can modify data
  canManage: boolean; // Can manage members/settings
  canDelete: boolean; // Can delete resources
  isOwner: boolean;   // Is group/project owner
  isAdmin: boolean;   // Is system admin
}

/**
 * Check user permissions based on their role and the resource owner's role.
 *
 * YApi role hierarchy (lower = higher privilege):
 * - admin (0) = system admin
 * - owner (10) = resource owner
 * - dev (20) = developer
 * - guest (30) = read-only
 * - member (40) = basic member
 */
export function usePermission(userRole: string, ownerRole?: string): PermissionCheck {
  return useMemo(() => {
    const role = ROLES[userRole] ?? 999;
    const owner = ownerRole ? ROLES[ownerRole] ?? 999 : 999;

    return {
      canEdit: role <= 20,   // admin, owner, dev
      canManage: role <= 10, // admin, owner
      canDelete: role <= 10, // admin, owner
      isOwner: role <= 10,   // admin, owner
      isAdmin: role === 0,   // admin only
    };
  }, [userRole, ownerRole]);
}
