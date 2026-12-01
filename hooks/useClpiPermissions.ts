'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ClpiRoleKey,
  DEFAULT_CLPI_ROLES,
  checkClpiPermission,
} from '@/app/clpi-models/personnel/types';

export function useClpiPermissions(moduleId: string) {
  const [loading, setLoading] = useState(true);
  const [availableRoles, setAvailableRoles] = useState<ClpiRoleKey[]>(['MEMBER']);
  const [activeRole, setActiveRole] = useState<ClpiRoleKey>('MEMBER');
  const [permissions, setPermissions] = useState<string[]>([]);

  const resolvePermissions = useCallback(async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';
      let userId = '';
      try {
        const rawUser = localStorage.getItem('user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          const u = parsed.user || parsed;
          userId = String(u.user_id || u._id || u.id || '').trim();
        }
      } catch {}

      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (userId) headers['x-user-id'] = userId;

      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/clpi/my-access`, { headers });

      let userRoles: ClpiRoleKey[] = ['MEMBER'];
      let serverDefaultRole: ClpiRoleKey = 'MEMBER';
      let roleMatrix = DEFAULT_CLPI_ROLES;

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.roles) && data.roles.length > 0) {
          userRoles = data.roles;
        }
        if (data?.defaultRole) {
          serverDefaultRole = data.defaultRole;
        }
        if (Array.isArray(data?.rolePermissions) && data.rolePermissions.length > 0) {
          roleMatrix = data.rolePermissions;
        }
      }

      setAvailableRoles(userRoles);

      let currentRole = (typeof window !== 'undefined'
        ? localStorage.getItem('clpi_active_role')
        : null) as ClpiRoleKey | null;

      if (!currentRole || !userRoles.includes(currentRole)) {
        currentRole = userRoles.includes(serverDefaultRole)
          ? serverDefaultRole
          : userRoles[0] || 'MEMBER';
        if (typeof window !== 'undefined') {
          localStorage.setItem('clpi_active_role', currentRole);
        }
      }

      setActiveRole(currentRole);

      const matchedRole =
        roleMatrix.find((r: any) => r.key === currentRole) ||
        DEFAULT_CLPI_ROLES.find((r) => r.key === currentRole);

      setPermissions(matchedRole?.permissions || []);
    } catch {
      const fallbackRole =
        ((typeof window !== 'undefined'
          ? localStorage.getItem('clpi_active_role')
          : 'MEMBER') as ClpiRoleKey) || 'MEMBER';
      const defaultDef = DEFAULT_CLPI_ROLES.find((r) => r.key === fallbackRole);
      setPermissions(defaultDef ? defaultDef.permissions : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    resolvePermissions();
    window.addEventListener('clpi_permissions_updated', resolvePermissions);
    window.addEventListener('clpi_role_changed', resolvePermissions);
    return () => {
      window.removeEventListener('clpi_permissions_updated', resolvePermissions);
      window.removeEventListener('clpi_role_changed', resolvePermissions);
    };
  }, [resolvePermissions]);

  const switchRole = (nextRole: ClpiRoleKey) => {
    if (!availableRoles.includes(nextRole)) return;
    localStorage.setItem('clpi_active_role', nextRole);
    setActiveRole(nextRole);
    window.dispatchEvent(new Event('clpi_role_changed'));
  };

  const isAdminRole = activeRole === 'ADMIN';

  return {
    loading,
    availableRoles,
    activeRole,
    switchRole,
    isClpiAdmin: isAdminRole,
    canView: isAdminRole || checkClpiPermission(permissions, moduleId, 'view'),
    canCreate: isAdminRole || checkClpiPermission(permissions, moduleId, 'create'),
    canEdit: isAdminRole || checkClpiPermission(permissions, moduleId, 'edit'),
    canDelete: isAdminRole || checkClpiPermission(permissions, moduleId, 'delete'),
    refreshPermissions: resolvePermissions,
  };
}