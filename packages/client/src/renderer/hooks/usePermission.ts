/**
 * Permission hook - Check if current user has specific permissions
 */
import { useCallback } from 'react';
import { hasProjectPermission, type ProjectRole } from '@apis/shared';

export function usePermission(currentRole?: ProjectRole) {
  const checkPermission = useCallback(
    (permission: string): boolean => {
      if (!currentRole) return false;
      return hasProjectPermission(currentRole, permission);
    },
    [currentRole],
  );

  const canEdit = checkPermission('endpoint:update');
  const canCreate = checkPermission('endpoint:create');
  const canDelete = checkPermission('endpoint:delete');
  const canManageMembers = checkPermission('project:member:manage');

  return {
    checkPermission,
    canEdit,
    canCreate,
    canDelete,
    canManageMembers,
  };
}
