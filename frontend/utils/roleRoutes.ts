import { UserRole } from '@/types/api';

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  student: '/student',
  teacher: '/teacher',
  school_admin: '/school-admin',
  platform_admin: '/platform-admin',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  school_admin: 'School Administrator',
  platform_admin: 'Platform Administrator',
};

export const PROTECTED_ROLE_PREFIXES: Array<{ prefix: string; allowedRoles: UserRole[] }> = [
  { prefix: '/student', allowedRoles: ['student'] },
  { prefix: '/teacher', allowedRoles: ['teacher'] },
  { prefix: '/school-admin', allowedRoles: ['school_admin'] },
  { prefix: '/platform-admin', allowedRoles: ['platform_admin'] },
  {
    prefix: '/profile',
    allowedRoles: ['student', 'teacher', 'school_admin', 'platform_admin'],
  },
  {
    prefix: '/labs',
    allowedRoles: ['student', 'teacher', 'school_admin', 'platform_admin'],
  },
];

export function getHomeRouteForRole(role: UserRole): string {
  return ROLE_HOME_ROUTES[role];
}

export function getAllowedRolesForPath(pathname: string): UserRole[] | null {
  for (const rule of PROTECTED_ROLE_PREFIXES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.allowedRoles;
    }
  }
  return null;
}

export function isSafeRedirectPath(pathname: string | null | undefined): pathname is string {
  if (!pathname) return false;
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) {
    return false;
  }
  return !pathname.includes('://');
}

export function isRoleAllowedForPath(pathname: string, role: UserRole): boolean {
  const allowed = getAllowedRolesForPath(pathname);
  if (!allowed) return true;
  return allowed.includes(role);
}
