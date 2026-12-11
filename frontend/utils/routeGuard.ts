import { jwtVerify } from 'jose';
import { UserRole } from '@/types/api';
import { getAllowedRolesForPath, isRoleAllowedForPath } from './roleRoutes';

export const ACCESS_TOKEN_COOKIE = 'vsl_access_token';
export const REFRESH_TOKEN_COOKIE = 'vsl_refresh_token';

export interface RouteAccessDecision {
  action: 'allow' | 'redirect_login' | 'redirect_unauthorized';
  role?: UserRole;
}

const VALID_ROLES = new Set<UserRole>([
  'student',
  'teacher',
  'school_admin',
  'platform_admin',
]);

/**
 * Evaluates whether a request with optional access/refresh cookies may proceed to pathname.
 */
export async function evaluateRouteAccess(
  pathname: string,
  accessToken: string | undefined,
  refreshToken: string | undefined,
  jwtAccessSecret: string | undefined
): Promise<RouteAccessDecision> {
  const allowedRoles = getAllowedRolesForPath(pathname);
  if (!allowedRoles) {
    return { action: 'allow' };
  }

  if (!accessToken) {
    // Allow client RoleGuard to attempt silent refresh when a refresh cookie exists
    if (refreshToken) {
      return { action: 'allow' };
    }
    return { action: 'redirect_login' };
  }

  if (!jwtAccessSecret) {
    return { action: 'redirect_login' };
  }

  try {
    const secretKey = new TextEncoder().encode(jwtAccessSecret);
    const { payload } = await jwtVerify(accessToken, secretKey);
    const role = payload.role as UserRole | undefined;

    if (!role || !VALID_ROLES.has(role) || payload.type !== 'access') {
      return { action: 'redirect_login' };
    }

    if (!isRoleAllowedForPath(pathname, role)) {
      return { action: 'redirect_unauthorized', role };
    }

    return { action: 'allow', role };
  } catch {
    if (refreshToken) {
      return { action: 'allow' };
    }
    return { action: 'redirect_login' };
  }
}
