import { NextFunction, Request, Response } from 'express';
import { School } from '../models/school.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  ACCESS_TOKEN_COOKIE,
  UserRole,
  verifyAccessToken,
} from '../utils/authTokens';

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  schoolId: string | null;
  status: 'invited' | 'active' | 'deactivated';
  tokenVersion: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function extractAccessToken(req: Request): string | null {
  const cookieToken = req.cookies?.[ACCESS_TOKEN_COOKIE];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length > 0) {
      return token;
    }
  }

  return null;
}

/**
 * Verifies the caller's JWT access token and ensures their account and school are active.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new AppError('Session has been revoked. Please log in again.', 401, 'SESSION_REVOKED');
    }

    if (user.status !== 'active') {
      throw new AppError(
        'Account is not active. Please contact your administrator.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }

    const userSchoolId = user.schoolId ? user.schoolId.toString() : null;

    if (user.role !== 'platform_admin') {
      if (!userSchoolId) {
        throw new AppError('User is not assigned to a valid school', 403, 'TENANT_MISSING');
      }

      const school = await School.findById(userSchoolId).select('status');
      if (!school || !['active', 'trial'].includes(school.status)) {
        throw new AppError(
          'Your school account is inactive, pending approval, or suspended',
          403,
          'SCHOOL_SUSPENDED'
        );
      }
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      schoolId: userSchoolId,
      status: user.status,
      tokenVersion: user.tokenVersion,
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Restricts route access to users whose role is included in allowedRoles.
 */
export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'You do not have permission to access this resource',
          403,
          'FORBIDDEN_ROLE'
        )
      );
      return;
    }

    next();
  };
}

/**
 * Enforces tenant isolation: non-platform_admin users may only access resources
 * matching their own schoolId. Prevents IDOR across schools.
 */
export function enforceSchoolScope(
  paramKey: string = 'schoolId',
  source: 'params' | 'query' | 'body' = 'params'
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (req.user.role === 'platform_admin') {
      next();
      return;
    }

    const container = req[source] as Record<string, unknown> | undefined;
    const requestedSchoolId = container?.[paramKey];

    if (
      requestedSchoolId !== undefined &&
      requestedSchoolId !== null &&
      String(requestedSchoolId) !== req.user.schoolId
    ) {
      next(
        new AppError(
          'Cross-school access is forbidden',
          403,
          'FORBIDDEN_SCHOOL_SCOPE'
        )
      );
      return;
    }

    next();
  };
}
