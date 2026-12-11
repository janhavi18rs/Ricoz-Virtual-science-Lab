import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { UserRole } from '../types/api';
import { evaluateRouteAccess } from '../utils/routeGuard';

const TEST_SECRET = 'test-access-secret-key-at-least-32-chars';

async function createToken(role: UserRole, type: string = 'access'): Promise<string> {
  return new SignJWT({
    sub: '507f1f77bcf86cd799439011',
    role,
    schoolId: role === 'platform_admin' ? null : '507f1f77bcf86cd799439012',
    tokenVersion: 0,
    type,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .sign(new TextEncoder().encode(TEST_SECRET));
}

describe('Next.js Route Protection (All 4 Roles)', () => {
  const roleRoutes: Array<{ role: UserRole; allowedPath: string }> = [
    { role: 'student', allowedPath: '/student' },
    { role: 'teacher', allowedPath: '/teacher' },
    { role: 'school_admin', allowedPath: '/school-admin' },
    { role: 'platform_admin', allowedPath: '/platform-admin' },
  ];

  it('redirects unauthenticated requests on protected routes to /login', async () => {
    for (const { allowedPath } of roleRoutes) {
      const decision = await evaluateRouteAccess(allowedPath, undefined, undefined, TEST_SECRET);
      expect(decision.action).toBe('redirect_login');
    }

    const profileDecision = await evaluateRouteAccess('/profile', undefined, undefined, TEST_SECRET);
    expect(profileDecision.action).toBe('redirect_login');
  });

  it('allows public routes without tokens', async () => {
    for (const publicPath of ['/', '/login', '/accept-invite', '/unauthorized']) {
      const decision = await evaluateRouteAccess(publicPath, undefined, undefined, TEST_SECRET);
      expect(decision.action).toBe('allow');
    }
  });

  it('rejects tampered or wrong-type tokens by redirecting to /login', async () => {
    const refreshLikeToken = await createToken('student', 'refresh');
    const badTypeDecision = await evaluateRouteAccess(
      '/student',
      refreshLikeToken,
      undefined,
      TEST_SECRET
    );
    expect(badTypeDecision.action).toBe('redirect_login');

    const tamperedDecision = await evaluateRouteAccess(
      '/student',
      'invalid.jwt.token',
      undefined,
      TEST_SECRET
    );
    expect(tamperedDecision.action).toBe('redirect_login');
  });

  it('enforces strict role isolation across all 4 role routes and allows shared /profile & /labs', async () => {
    for (const current of roleRoutes) {
      const token = await createToken(current.role);

      for (const target of roleRoutes) {
        const decision = await evaluateRouteAccess(
          target.allowedPath,
          token,
          undefined,
          TEST_SECRET
        );

        if (current.role === target.role) {
          expect(decision.action).toBe('allow');
          expect(decision.role).toBe(current.role);
        } else {
          expect(decision.action).toBe('redirect_unauthorized');
        }
      }

      const profileDecision = await evaluateRouteAccess('/profile', token, undefined, TEST_SECRET);
      expect(profileDecision.action).toBe('allow');

      const labsDecision = await evaluateRouteAccess('/labs', token, undefined, TEST_SECRET);
      expect(labsDecision.action).toBe('allow');

      for (const subPath of [
        '/platform-admin/schools',
        '/platform-admin/users',
        '/platform-admin/experiments',
        '/platform-admin/content',
        '/platform-admin/analytics',
        '/platform-admin/settings',
      ]) {
        const subDecision = await evaluateRouteAccess(subPath, token, undefined, TEST_SECRET);
        expect(subDecision.action).toBe(
          current.role === 'platform_admin' ? 'allow' : 'redirect_unauthorized'
        );
      }

      for (const schoolSubPath of [
        '/school-admin/students',
        '/school-admin/teachers',
        '/school-admin/classes',
        '/school-admin/reports',
        '/school-admin/settings',
      ]) {
        const subDecision = await evaluateRouteAccess(
          schoolSubPath,
          token,
          undefined,
          TEST_SECRET
        );
        expect(subDecision.action).toBe(
          current.role === 'school_admin' ? 'allow' : 'redirect_unauthorized'
        );
      }

      for (const teacherSubPath of [
        '/teacher/classes',
        '/teacher/experiments',
        '/teacher/assignments',
        '/teacher/progress',
        '/teacher/submissions',
      ]) {
        const subDecision = await evaluateRouteAccess(
          teacherSubPath,
          token,
          undefined,
          TEST_SECRET
        );
        expect(subDecision.action).toBe(
          current.role === 'teacher' ? 'allow' : 'redirect_unauthorized'
        );
      }

      for (const studentSubPath of [
        '/student/experiments',
        '/student/experiments/507f1f77bcf86cd799439011',
        '/student/player/507f1f77bcf86cd799439011',
        '/student/progress',
      ]) {
        const subDecision = await evaluateRouteAccess(
          studentSubPath,
          token,
          undefined,
          TEST_SECRET
        );
        expect(subDecision.action).toBe(
          current.role === 'student' ? 'allow' : 'redirect_unauthorized'
        );
      }
    }
  });
});
