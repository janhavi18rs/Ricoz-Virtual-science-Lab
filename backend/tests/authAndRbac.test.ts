import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_auth_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { env } from '../src/config/env';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { School } from '../src/models/school.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';
import { parseDurationToMs } from '../src/utils/authTokens';

describe('Authentication, RBAC, Multi-Tenancy & User Management', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let schoolAId: string;
  let schoolBId: string;
  let schoolBStudentId: string;
  let schoolATeacherId: string;

  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const schoolA = await School.create({
      name: 'Alpha Secondary School',
      code: 'alpha-school',
      contactEmail: 'admin@alpha.edu',
      status: 'active',
    });
    const schoolB = await School.create({
      name: 'Beta Secondary School',
      code: 'beta-school',
      contactEmail: 'admin@beta.edu',
      status: 'active',
    });

    schoolAId = schoolA._id.toString();
    schoolBId = schoolB._id.toString();

    const passwordHash = await hashPassword(password);

    await User.create({
      email: 'platform@vslab.io',
      firstName: 'Pat',
      lastName: 'Platform',
      role: 'platform_admin',
      schoolId: null,
      status: 'active',
      passwordHash,
    });

    await User.create({
      email: 'admin.a@alpha.edu',
      firstName: 'Alice',
      lastName: 'AdminA',
      role: 'school_admin',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });

    const teacherA = await User.create({
      email: 'teacher.a@alpha.edu',
      firstName: 'Tom',
      lastName: 'TeacherA',
      role: 'teacher',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });
    schoolATeacherId = teacherA._id.toString();

    await User.create({
      email: 'student.a@alpha.edu',
      firstName: 'Sam',
      lastName: 'StudentA',
      role: 'student',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });

    await User.create({
      email: 'admin.b@beta.edu',
      firstName: 'Bob',
      lastName: 'AdminB',
      role: 'school_admin',
      schoolId: schoolB._id,
      status: 'active',
      passwordHash,
    });

    const studentB = await User.create({
      email: 'student.b@beta.edu',
      firstName: 'Bella',
      lastName: 'StudentB',
      role: 'student',
      schoolId: schoolB._id,
      status: 'active',
      passwordHash,
    });
    schoolBStudentId = studentB._id.toString();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await mongoServer.stop();
  });

  async function loginAgent(email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return { agent, res };
  }

  describe('Authentication & Session Security', () => {
    it('sets HttpOnly cookies on valid login and never leaks passwordHash', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'student.a@alpha.edu', password });

      expect(res.status).toBe(200);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.refreshTokenHash).toBeUndefined();

      const setCookies = res.headers['set-cookie'] as unknown as string[];
      expect(Array.isArray(setCookies)).toBe(true);
      const accessCookie = setCookies.find(
        (c) => c.includes('vsl_access_token=') && c.includes('HttpOnly')
      );
      expect(accessCookie).toBeTruthy();
      const expectedMaxAgeSec = Math.floor(
        parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, 2 * 60 * 60 * 1000) / 1000
      );
      expect(accessCookie).toContain(`Max-Age=${expectedMaxAgeSec}`);
      expect(setCookies.some((c) => c.includes('vsl_refresh_token=') && c.includes('HttpOnly'))).toBe(
        true
      );

      expect(parseDurationToMs('15m', 1000)).toBe(15 * 60 * 1000);
      expect(parseDurationToMs('2h', 1000)).toBe(2 * 60 * 60 * 1000);
      expect(parseDurationToMs('7d', 1000)).toBe(7 * 24 * 60 * 60 * 1000);
      expect(parseDurationToMs('120', 1000)).toBe(120 * 1000);
      expect(parseDurationToMs('invalid', 5000)).toBe(5000);
    });

    it('rejects invalid credentials with generic 401 and invalid format with 400', async () => {
      const badPass = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'student.a@alpha.edu', password: 'WrongPassword1!' });
      expect(badPass.status).toBe(401);
      expect(badPass.body.error.code).toBe('INVALID_CREDENTIALS');

      const missingUser = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@alpha.edu', password });
      expect(missingUser.status).toBe(401);
      expect(missingUser.body.error.message).toBe(badPass.body.error.message);

      const badInput = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: '' });
      expect(badInput.status).toBe(400);
      expect(badInput.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rotates refresh tokens, detects token reuse, and revokes session on logout', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'teacher.a@alpha.edu', password });

      const initialCookies = loginRes.headers['set-cookie'] as unknown as string[];

      // First refresh succeeds and rotates refresh token
      const refreshRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', initialCookies);
      expect(refreshRes.status).toBe(200);

      // Replaying old refresh token triggers TOKEN_REUSE and revokes session
      const replayRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', initialCookies);
      expect(replayRes.status).toBe(401);
      expect(replayRes.body.error.code).toBe('TOKEN_REUSE');

      // Login again, logout, and verify previous access cookie is rejected
      const secondLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'teacher.a@alpha.edu', password });
      const secondCookies = secondLogin.headers['set-cookie'] as unknown as string[];

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', secondCookies);
      expect(logoutRes.status).toBe(200);

      const meAfterLogout = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', secondCookies);
      expect(meAfterLogout.status).toBe(401);
    });

    it('applies rate limiting on authentication endpoints', async () => {
      const limitedApp = createApp({
        authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 3 }),
      });

      for (let i = 0; i < 3; i += 1) {
        const res = await request(limitedApp)
          .post('/api/v1/auth/login')
          .send({ email: 'student.a@alpha.edu', password: 'WrongPassword1!' });
        expect(res.status).toBe(401);
      }

      const blocked = await request(limitedApp)
        .post('/api/v1/auth/login')
        .send({ email: 'student.a@alpha.edu', password: 'WrongPassword1!' });
      expect(blocked.status).toBe(429);
      expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('Role-Based Access Control (All 4 Roles)', () => {
    it('blocks unauthenticated access to protected routes', async () => {
      const endpoints = [
        '/api/v1/auth/me',
        '/api/v1/schools',
        '/api/v1/users',
        '/api/v1/rbac/student',
        '/api/v1/rbac/teacher',
        '/api/v1/rbac/school-admin',
        '/api/v1/rbac/platform-admin',
      ];

      for (const ep of endpoints) {
        const res = await request(app).get(ep);
        expect(res.status).toBe(401);
      }
    });

    it('restricts each role exclusively to its permitted scope endpoints', async () => {
      const roleMatrix = [
        { email: 'student.a@alpha.edu', allowed: '/api/v1/rbac/student' },
        { email: 'teacher.a@alpha.edu', allowed: '/api/v1/rbac/teacher' },
        { email: 'admin.a@alpha.edu', allowed: '/api/v1/rbac/school-admin' },
        { email: 'platform@vslab.io', allowed: '/api/v1/rbac/platform-admin' },
      ];

      const allScopes = roleMatrix.map((r) => r.allowed);

      for (const entry of roleMatrix) {
        const { agent } = await loginAgent(entry.email);
        for (const scopeUrl of allScopes) {
          const res = await agent.get(scopeUrl);
          if (scopeUrl === entry.allowed) {
            expect(res.status).toBe(200);
          } else {
            expect(res.status).toBe(403);
            expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
          }
        }
      }
    });
  });

  describe('Multi-Tenant School Isolation & IDOR Prevention', () => {
    it('prevents school_admin from accessing or mutating other schools or platform school lists', async () => {
      const { agent: adminA } = await loginAgent('admin.a@alpha.edu');

      // Own school read succeeds
      const ownSchool = await adminA.get(`/api/v1/schools/${schoolAId}`);
      expect(ownSchool.status).toBe(200);
      expect(ownSchool.body.data.school.code).toBe('alpha-school');

      // Other school read forbidden (IDOR blocked)
      const otherSchool = await adminA.get(`/api/v1/schools/${schoolBId}`);
      expect(otherSchool.status).toBe(403);
      expect(otherSchool.body.error.code).toBe('FORBIDDEN_SCHOOL_SCOPE');

      // Platform-wide school listing/creation/updating forbidden
      expect((await adminA.get('/api/v1/schools')).status).toBe(403);
      expect(
        (
          await adminA.post('/api/v1/schools').send({
            name: 'Rogue School',
            code: 'rogue-school',
            contactEmail: 'rogue@school.edu',
          })
        ).status
      ).toBe(403);
      expect(
        (await adminA.patch(`/api/v1/schools/${schoolAId}`).send({ name: 'Hacked Name' })).status
      ).toBe(403);
    });

    it('scopes school_admin user listing and prevents cross-school user read/write/status changes', async () => {
      const { agent: adminA } = await loginAgent('admin.a@alpha.edu');

      // Listing returns only School A users
      const listRes = await adminA.get('/api/v1/users');
      expect(listRes.status).toBe(200);
      const schoolIds = listRes.body.data.users.map((u: { schoolId: string }) => u.schoolId);
      expect(schoolIds.every((id: string) => id === schoolAId)).toBe(true);

      // Querying another schoolId explicitly is forbidden
      const crossQuery = await adminA.get(`/api/v1/users?schoolId=${schoolBId}`);
      expect(crossQuery.status).toBe(403);

      // Reading/updating/deactivating School B user is forbidden
      expect((await adminA.get(`/api/v1/users/${schoolBStudentId}`)).status).toBe(403);
      expect(
        (await adminA.patch(`/api/v1/users/${schoolBStudentId}`).send({ firstName: 'Hack' })).status
      ).toBe(403);
      expect(
        (
          await adminA
            .patch(`/api/v1/users/${schoolBStudentId}/status`)
            .send({ status: 'deactivated' })
        ).status
      ).toBe(403);

      // Creating user in School B or escalating role is forbidden
      const crossCreate = await adminA.post('/api/v1/users').send({
        email: 'cross@beta.edu',
        firstName: 'Cross',
        lastName: 'Tenant',
        role: 'student',
        schoolId: schoolBId,
      });
      expect(crossCreate.status).toBe(403);

      const escalateCreate = await adminA.post('/api/v1/users').send({
        email: 'escalate@alpha.edu',
        firstName: 'Esc',
        lastName: 'Alate',
        role: 'platform_admin',
      });
      expect(escalateCreate.status).toBe(403);

      // Malformed ObjectId returns 400
      const badId = await adminA.get('/api/v1/users/not-a-valid-object-id');
      expect(badId.status).toBe(400);
    });

    it('allows platform_admin to manage all schools and create school_admins', async () => {
      const { agent: platformAdmin } = await loginAgent('platform@vslab.io');

      const allSchools = await platformAdmin.get('/api/v1/schools');
      expect(allSchools.status).toBe(200);
      expect(allSchools.body.data.schools.length).toBeGreaterThanOrEqual(2);

      const createdSchool = await platformAdmin.post('/api/v1/schools').send({
        name: 'Gamma STEM High',
        code: 'gamma-stem',
        contactEmail: 'admin@gamma.edu',
      });
      expect(createdSchool.status).toBe(201);
      const gammaId = createdSchool.body.data.school._id;

      // Suspend Gamma, then reactivate
      const suspendRes = await platformAdmin
        .patch(`/api/v1/schools/${gammaId}`)
        .send({ status: 'suspended' });
      expect(suspendRes.status).toBe(200);

      const createdAdmin = await platformAdmin.post('/api/v1/users').send({
        email: 'admin.gamma@gamma.edu',
        firstName: 'Grace',
        lastName: 'Gamma',
        role: 'school_admin',
        schoolId: gammaId,
        password,
      });
      expect(createdAdmin.status).toBe(201);

      // Login blocked while school is suspended
      const blockedLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin.gamma@gamma.edu', password });
      expect(blockedLogin.status).toBe(403);
      expect(blockedLogin.body.error.code).toBe('SCHOOL_SUSPENDED');

      // Reactivate school -> login succeeds
      await platformAdmin.patch(`/api/v1/schools/${gammaId}`).send({ status: 'active' });
      const activeLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin.gamma@gamma.edu', password });
      expect(activeLogin.status).toBe(200);
    });
  });

  describe('User Invitations, Activation/Deactivation & Profile Updates', () => {
    it('supports inviting a user, accepting the invite, and activating/deactivating accounts', async () => {
      const { agent: adminA } = await loginAgent('admin.a@alpha.edu');

      const inviteRes = await adminA.post('/api/v1/users').send({
        email: 'invited.student@alpha.edu',
        firstName: 'Ivy',
        lastName: 'Invited',
        role: 'student',
        gradeOrSubject: 'Grade 11',
      });
      expect(inviteRes.status).toBe(201);
      expect(inviteRes.body.data.user.status).toBe('invited');
      const inviteToken = inviteRes.body.data.inviteToken as string;
      const invitedUserId = inviteRes.body.data.user.id as string;
      expect(typeof inviteToken).toBe('string');

      // Accepting invite sets password and logs user in
      const acceptRes = await request(app)
        .post('/api/v1/auth/accept-invite')
        .send({ token: inviteToken, password: 'NewStrongPassword1!' });
      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.data.user.status).toBe('active');

      const invitedCookies = acceptRes.headers['set-cookie'] as unknown as string[];

      // Deactivating user immediately revokes their session and blocks login
      const deactivateRes = await adminA
        .patch(`/api/v1/users/${invitedUserId}/status`)
        .send({ status: 'deactivated' });
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.user.status).toBe('deactivated');

      const meAfterDeactivate = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', invitedCookies);
      expect([401, 403]).toContain(meAfterDeactivate.status);

      const loginDeactivated = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'invited.student@alpha.edu', password: 'NewStrongPassword1!' });
      expect(loginDeactivated.status).toBe(403);
      expect(loginDeactivated.body.error.code).toBe('ACCOUNT_INACTIVE');

      // Reactivating restores login
      const reactivateRes = await adminA
        .patch(`/api/v1/users/${invitedUserId}/status`)
        .send({ status: 'active' });
      expect(reactivateRes.status).toBe(200);

      const loginReactivated = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'invited.student@alpha.edu', password: 'NewStrongPassword1!' });
      expect(loginReactivated.status).toBe(200);
    });

    it('permits users to update allowed profile fields and rejects mass-assignment', async () => {
      const { agent: studentAgent } = await loginAgent('student.a@alpha.edu');

      const validUpdate = await studentAgent.patch('/api/v1/users/me/profile').send({
        bio: 'Interested in organic chemistry and optics.',
        gradeOrSubject: 'Grade 10 Honors',
      });
      expect(validUpdate.status).toBe(200);
      expect(validUpdate.body.data.user.bio).toBe('Interested in organic chemistry and optics.');

      // Attempt to escalate role via profile endpoint -> rejected by strict Zod schema
      const massAssignAttempt = await studentAgent.patch('/api/v1/users/me/profile').send({
        firstName: 'Sam',
        role: 'platform_admin',
      });
      expect(massAssignAttempt.status).toBe(400);
      expect(massAssignAttempt.body.error.code).toBe('VALIDATION_ERROR');

      // Student cannot read other users' records
      const readTeacher = await studentAgent.get(`/api/v1/users/${schoolATeacherId}`);
      expect(readTeacher.status).toBe(403);
    });

    it('supports opt-in mobile Bearer token & refresh token flow via X-Client-Platform: mobile', async () => {
      // Web login without header does not leak tokens in JSON body
      const webLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'student.a@alpha.edu',
        password,
      });
      expect(webLogin.status).toBe(200);
      expect(webLogin.body.data.tokens).toBeUndefined();

      // Mobile login returns tokens in JSON body for SecureStore persistence
      const mobileLogin = await request(app)
        .post('/api/v1/auth/login')
        .set('X-Client-Platform', 'mobile')
        .send({ email: 'student.a@alpha.edu', password });
      expect(mobileLogin.status).toBe(200);
      const { accessToken, refreshToken } = mobileLogin.body.data.tokens as {
        accessToken: string;
        refreshToken: string;
      };
      expect(typeof accessToken).toBe('string');
      expect(typeof refreshToken).toBe('string');

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('student.a@alpha.edu');

      const refreshRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('X-Client-Platform', 'mobile')
        .send({ refreshToken });
      expect(refreshRes.status).toBe(200);
      expect(typeof refreshRes.body.data.tokens.accessToken).toBe('string');
    });
  });
});
