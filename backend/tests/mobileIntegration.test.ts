import http from 'node:http';
import { AddressInfo } from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_mobile_e2e_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { ApiClientError } from '../../mobile/src/services/apiClient';
import {
  acceptInviteRequest,
  getCurrentUserRequest,
  loginRequest,
  logoutRequest,
  updateOwnProfileRequest,
} from '../../mobile/src/services/auth.service';
import { fetchBackendHealth } from '../../mobile/src/services/health.service';
import {
  fetchPublishedExperiments,
  fetchStudentDashboard,
  fetchStudentReports,
  saveStudentSubmissionDraft,
  startStudentExperimentSession,
  submitStudentExperimentResults,
} from '../../mobile/src/services/student.service';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAuthTokens,
} from '../../mobile/src/services/tokenStorage';
import { resolveAuthRedirect } from '../../mobile/src/utils/roleRoutes';
import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { ClassModel } from '../src/models/class.model';
import { Experiment } from '../src/models/experiment.model';
import { School } from '../src/models/school.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';
import { generateInviteToken, hashOpaqueToken } from '../src/utils/authTokens';

describe('Mobile Client Services -> Live Express Backend Integration', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let httpServer: http.Server;
  let schoolId = '';
  let experimentId = '';
  let inviteToken = '';
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    await new Promise<void>((resolve) => {
      httpServer = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = httpServer.address() as AddressInfo;
    process.env.EXPO_PUBLIC_API_BASE_URL = `http://127.0.0.1:${addr.port}/api/v1`;

    const passwordHash = await hashPassword(password);
    const school = await School.create({
      name: 'Mobile Integration High',
      code: 'mobile-high',
      contactEmail: 'admin@mobilehigh.edu',
      status: 'active',
    });
    schoolId = school._id.toString();

    inviteToken = generateInviteToken();

    const [admin, student] = await User.create([
      {
        email: 'platform.admin@vslab.io',
        passwordHash,
        firstName: 'Platform',
        lastName: 'Admin',
        role: 'platform_admin',
        status: 'active',
        schoolId: null,
      },
      {
        email: 'mobile.student@mobilehigh.edu',
        passwordHash,
        firstName: 'Maya',
        lastName: 'Curie',
        role: 'student',
        status: 'active',
        schoolId: school._id,
        gradeOrSubject: 'Grade 10',
      },
      {
        email: 'mobile.teacher@mobilehigh.edu',
        passwordHash,
        firstName: 'Alan',
        lastName: 'Turing',
        role: 'teacher',
        status: 'active',
        schoolId: school._id,
        gradeOrSubject: 'Physics',
      },
      {
        email: 'invited.student@mobilehigh.edu',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'student',
        status: 'invited',
        schoolId: school._id,
        inviteTokenHash: hashOpaqueToken(inviteToken),
        inviteExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    ]);

    await ClassModel.create({
      schoolId: school._id,
      name: 'Physics 10M',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      academicYear: '2026-2027',
      teacherIds: [],
      studentIds: [student._id],
    });

    const exp = await Experiment.create({
      title: 'Pendulum & Gravity Lab',
      slug: 'pendulum-mobile-e2e',
      subject: 'physics',
      difficulty: 'beginner',
      simulationKey: 'pendulum-gravity',
      summary: 'Verify pendulum period vs length over mobile API.',
      description: 'Interactive pendulum investigation run from the Expo mobile client.',
      learningObjectives: ['Relate period T to length L'],
      safetyInstructions: ['Verify pivot stability'],
      status: 'published',
      reviewStatus: 'approved',
      createdBy: admin._id,
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
    });
    experimentId = exp._id.toString();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await disconnectDatabase();
    await mongoServer.stop();
  });

  it('communicates with Express health, auth, student dashboard, catalogue, lab session, and reports APIs', async () => {
    // 1. Health endpoint via mobile health.service
    const health = await fetchBackendHealth(true);
    expect(health.status).toBe('ok');
    expect(health.database.connected).toBe(true);

    // 2. Login via mobile auth.service stores tokens & hydrates user
    const user = await loginRequest('mobile.student@mobilehigh.edu', password);
    expect(user.role).toBe('student');
    expect(await getAccessToken()).toBeTruthy();
    expect(await getRefreshToken()).toBeTruthy();

    const me = await getCurrentUserRequest();
    expect(me.email).toBe('mobile.student@mobilehigh.edu');

    // 3. Profile update
    const updatedProfile = await updateOwnProfileRequest({ bio: 'Exploring labs on mobile' });
    expect(updatedProfile.bio).toBe('Exploring labs on mobile');

    // 4. Student dashboard & catalogue
    const dashboard = await fetchStudentDashboard();
    expect(dashboard.totals.enrolledClasses).toBe(1);

    const catalogue = await fetchPublishedExperiments({ subject: 'physics' });
    expect(catalogue.experiments.length).toBeGreaterThanOrEqual(1);

    // 5. Start session -> save draft -> submit results -> inspect reports
    const session = await startStudentExperimentSession({ experimentId });
    expect(session.status).toBe('in_progress');

    const draft = await saveStudentSubmissionDraft(session._id, {
      observations: [{ timestamp: '00:00:15', note: 'Measured T = 2.01s at L = 1.0m' }],
      measurements: [{ trialIndex: 1, inputs: { lengthM: 1.0 }, outputs: { measuredPeriodS: 2.01 } }],
      conclusion: 'Draft conclusion.',
      durationMinutes: 5,
    });
    expect(draft.observations).toHaveLength(1);

    const submitted = await submitStudentExperimentResults(session._id, {
      observations: [{ timestamp: '00:00:15', note: 'Measured T = 2.01s at L = 1.0m' }],
      measurements: [{ trialIndex: 1, inputs: { lengthM: 1.0 }, outputs: { measuredPeriodS: 2.01 } }],
      answers: [],
      conclusion: 'Period scales proportionally with sqrt(L).',
      durationMinutes: 6,
    });
    expect(submitted.status).toBe('submitted');

    const reports = await fetchStudentReports({ subject: 'physics' });
    expect(reports.overview.completedRuns).toBe(1);

    // 6. Logout clears mobile tokens
    await logoutRequest();
    expect(await getAccessToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
  });

  it('verifies Screen 1 authentication errors, token auto-refresh, invite activation, and non-student gate', async () => {
    await clearAuthTokens();

    // Invalid credentials surface ApiClientError and leave storage empty
    await expect(
      loginRequest('mobile.student@mobilehigh.edu', 'WrongPassword99!')
    ).rejects.toBeInstanceOf(ApiClientError);
    expect(await getAccessToken()).toBeNull();

    // Invite activation works with X-Client-Platform: mobile and issues Bearer tokens
    const activated = await acceptInviteRequest(inviteToken, 'InvitedPass123');
    expect(activated.email).toBe('invited.student@mobilehigh.edu');
    expect(activated.status).toBe('active');
    expect(activated.schoolId).toBe(schoolId);
    expect(resolveAuthRedirect(activated, '(auth)')).toBe('/(tabs)');

    // Corrupt access token while keeping valid refresh token triggers automatic 401 -> /auth/refresh -> retry
    const validRefresh = await getRefreshToken();
    expect(validRefresh).toBeTruthy();
    await saveAuthTokens({
      accessToken: 'expired-or-invalid-access-token',
      refreshToken: validRefresh!,
    });
    const refreshedUser = await getCurrentUserRequest();
    expect(refreshedUser.email).toBe('invited.student@mobilehigh.edu');
    expect(await getAccessToken()).not.toBe('expired-or-invalid-access-token');
    await logoutRequest();

    // Non-student roles login cleanly on the API but are redirected to /unauthorized by the mobile gate
    const teacher = await loginRequest('mobile.teacher@mobilehigh.edu', password);
    expect(teacher.role).toBe('teacher');
    expect(resolveAuthRedirect(teacher, '(auth)')).toBe('/unauthorized');
    await logoutRequest();
    expect(await getAccessToken()).toBeNull();
  });
});
