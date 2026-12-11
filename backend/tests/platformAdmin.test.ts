import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_platform_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { Experiment } from '../src/models/experiment.model';
import { School } from '../src/models/school.model';
import { Submission } from '../src/models/submission.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';

describe('Platform Administrator APIs', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let pendingSchoolId: string;
  let activeSchoolId: string;
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const activeSchool = await School.create({
      name: 'Crestview High School',
      code: 'crestview-high',
      contactEmail: 'admin@crestview.edu',
      country: 'United States',
      status: 'active',
      subscriptionTier: 'enterprise',
    });

    const pendingSchool = await School.create({
      name: 'Horizon Science Academy',
      code: 'horizon-academy',
      contactEmail: 'admin@horizon.edu',
      country: 'Canada',
      status: 'pending',
      subscriptionTier: 'standard',
    });

    activeSchoolId = activeSchool._id.toString();
    pendingSchoolId = pendingSchool._id.toString();

    const passwordHash = await hashPassword(password);

    const platformAdmin = await User.create({
      email: 'platform.admin@vslab.io',
      firstName: 'Alex',
      lastName: 'Admin',
      role: 'platform_admin',
      schoolId: null,
      status: 'active',
      passwordHash,
    });

    await User.create({
      email: 'school.admin@crestview.edu',
      firstName: 'Sarah',
      lastName: 'Crest',
      role: 'school_admin',
      schoolId: activeSchool._id,
      status: 'active',
      passwordHash,
    });

    await User.create({
      email: 'teacher@crestview.edu',
      firstName: 'Marcus',
      lastName: 'Teach',
      role: 'teacher',
      schoolId: activeSchool._id,
      status: 'active',
      passwordHash,
    });

    const student = await User.create({
      email: 'student@crestview.edu',
      firstName: 'Maya',
      lastName: 'Learn',
      role: 'student',
      schoolId: activeSchool._id,
      status: 'active',
      passwordHash,
    });

    await User.create({
      email: 'pending.admin@horizon.edu',
      firstName: 'Henry',
      lastName: 'Horizon',
      role: 'school_admin',
      schoolId: pendingSchool._id,
      status: 'active',
      passwordHash,
    });

    const exp = await Experiment.create({
      title: 'Simple Pendulum & Gravity',
      slug: 'simple-pendulum-gravity',
      subject: 'physics',
      gradeLevels: ['Grade 9', 'Grade 10'],
      difficulty: 'beginner',
      estimatedDurationMinutes: 25,
      simulationKey: 'pendulum-gravity',
      summary: 'Explore how pendulum length and gravity affect oscillation period.',
      description: 'Students vary string length, mass, and gravitational acceleration to measure period T.',
      learningObjectives: ['Measure oscillation period accurately', 'Verify T depends on sqrt(L/g)'],
      safetyInstructions: ['Ensure virtual bob clearance before release'],
      procedureSteps: ['Set length to 1.0 m', 'Release from 15 degrees', 'Record 10 oscillations'],
      status: 'published',
      reviewStatus: 'approved',
      publishedAt: new Date(),
      createdBy: platformAdmin._id,
    });

    await Submission.create([
      {
        schoolId: activeSchool._id,
        studentId: student._id,
        experimentId: exp._id,
        subject: 'physics',
        status: 'completed',
        durationMinutes: 24,
        score: 92,
        completedAt: new Date(),
      },
      {
        schoolId: activeSchool._id,
        studentId: student._id,
        experimentId: exp._id,
        subject: 'physics',
        status: 'in_progress',
        durationMinutes: 10,
      },
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    await mongoServer.stop();
  });

  async function loginAs(email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return agent;
  }

  it('blocks non-platform_admin roles from Platform Admin APIs', async () => {
    const schoolAdmin = await loginAs('school.admin@crestview.edu');

    expect((await schoolAdmin.get('/api/v1/platform/analytics/overview')).status).toBe(403);
    expect((await schoolAdmin.get('/api/v1/platform/settings')).status).toBe(403);
    expect((await schoolAdmin.get('/api/v1/platform/audit-logs')).status).toBe(403);
    expect(
      (await schoolAdmin.patch(`/api/v1/schools/${activeSchoolId}/status`).send({ status: 'deactivated' })).status
    ).toBe(403);
    expect(
      (
        await schoolAdmin.post('/api/v1/experiments').send({
          title: 'Unauthorized Lab',
          subject: 'chemistry',
          simulationKey: 'titration',
          summary: 'Unauthorized creation attempt.',
          description: 'Should be blocked for school_admin role.',
        })
      ).status
    ).toBe(403);
  });

  it('manages schools: search, paginate, approve pending, deactivate, and inspect users', async () => {
    const admin = await loginAs('platform.admin@vslab.io');

    const listRes = await admin.get('/api/v1/schools?search=Horizon&status=pending&page=1&limit=5');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.schools).toHaveLength(1);
    expect(listRes.body.meta.total).toBe(1);

    // Pending school user cannot log in yet
    const pendingLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'pending.admin@horizon.edu', password });
    expect(pendingLogin.status).toBe(403);

    // Approve pending school -> login works
    const approveRes = await admin
      .patch(`/api/v1/schools/${pendingSchoolId}/status`)
      .send({ status: 'active' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.school.status).toBe('active');

    const approvedLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'pending.admin@horizon.edu', password });
    expect(approvedLogin.status).toBe(200);

    // Inspect school details & associated users
    const detailsRes = await admin.get(`/api/v1/schools/${activeSchoolId}/details`);
    expect(detailsRes.status).toBe(200);
    expect(detailsRes.body.data.users.length).toBe(3);
    expect(detailsRes.body.data.stats.studentsCount).toBe(1);
    expect(detailsRes.body.data.stats.teachersCount).toBe(1);
    expect(detailsRes.body.data.stats.completedSubmissions).toBe(1);

    // Deactivate school
    const deactivateRes = await admin
      .patch(`/api/v1/schools/${pendingSchoolId}/status`)
      .send({ status: 'deactivated' });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.school.status).toBe('deactivated');
  });

  it('manages experiments & content review lifecycle (draft -> review -> publish -> archive, delete draft only)', async () => {
    const admin = await loginAs('platform.admin@vslab.io');

    // Create first draft experiment
    const createRes = await admin.post('/api/v1/experiments').send({
      title: 'Acid-Base Titration Lab',
      subject: 'chemistry',
      gradeLevels: ['Grade 10', 'Grade 11'],
      difficulty: 'intermediate',
      estimatedDurationMinutes: 35,
      simulationKey: 'acid-base-titration',
      summary: 'Determine unknown molarity of an acid using phenolphthalein indicator.',
      description:
        'Students dispense NaOH from a virtual burette into HCl while monitoring pH and indicator color shift.',
      learningObjectives: ['Identify equivalence point on a pH curve'],
      safetyInstructions: ['Wear virtual lab goggles and handle strong bases carefully'],
      procedureSteps: ['Fill burette with 0.1M NaOH', 'Add 2 drops phenolphthalein'],
    });
    expect(createRes.status).toBe(201);
    const expId = createRes.body.data.experiment._id as string;

    // Publishing before content review approval is blocked when requireContentReviewBeforePublish=true
    const blockedPublish = await admin
      .patch(`/api/v1/experiments/${expId}/status`)
      .send({ status: 'published' });
    expect(blockedPublish.status).toBe(400);
    expect(blockedPublish.body.error.code).toBe('CONTENT_REVIEW_REQUIRED');

    // Approve content review -> publish succeeds
    const reviewRes = await admin.patch(`/api/v1/experiments/${expId}/review`).send({
      reviewStatus: 'approved',
      reviewNotes: 'Objectives and safety instructions verified.',
    });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.experiment.reviewStatus).toBe('approved');

    const publishRes = await admin
      .patch(`/api/v1/experiments/${expId}/status`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.experiment.status).toBe('published');

    // Deleting a published experiment fails
    const blockedDelete = await admin.delete(`/api/v1/experiments/${expId}`);
    expect(blockedDelete.status).toBe(400);
    expect(blockedDelete.body.error.code).toBe('CANNOT_DELETE_NON_DRAFT');

    // Archive published experiment
    const archiveRes = await admin
      .patch(`/api/v1/experiments/${expId}/status`)
      .send({ status: 'archived' });
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.experiment.status).toBe('archived');

    // Create a second draft and delete it
    const draftRes = await admin.post('/api/v1/experiments').send({
      title: 'Temporary Biology Draft',
      subject: 'biology',
      simulationKey: 'enzyme-kinetics',
      summary: 'Temporary draft experiment for deletion test.',
      description: 'Detailed description for temporary draft biology experiment.',
    });
    expect(draftRes.status).toBe(201);
    const draftId = draftRes.body.data.experiment._id as string;

    const deleteDraftRes = await admin.delete(`/api/v1/experiments/${draftId}`);
    expect(deleteDraftRes.status).toBe(200);
    expect(deleteDraftRes.body.data.deletedId).toBe(draftId);
  });

  it('persists simulationConfig and enforces subject-matter reviewChecklist before approval/publish', async () => {
    const admin = await loginAs('platform.admin@vslab.io');

    const createRes = await admin.post('/api/v1/experiments').send({
      title: 'Series & Parallel Circuits Lab',
      subject: 'physics',
      gradeLevels: ['Grade 10'],
      difficulty: 'beginner',
      estimatedDurationMinutes: 25,
      simulationKey: 'ohms-law-circuit',
      summary: 'Explore series and parallel resistor circuits using Ohms law.',
      description: 'Students measure equivalent resistance, branch currents, and power.',
      learningObjectives: ['Compute equivalent resistance in series and parallel'],
      safetyInstructions: ['Verify power supply voltage before closing circuit switch'],
      simulationConfig: {
        visualType: 'circuit',
        timeMode: 'step',
        defaultParameters: {
          voltageV: 12,
          switchClosed: true,
        },
        controls: [
          {
            key: 'voltageV',
            label: 'Supply Voltage',
            type: 'slider',
            unit: 'V',
            min: 1,
            max: 24,
            step: 0.5,
            defaultValue: 12,
          },
          {
            key: 'switchClosed',
            label: 'Circuit Switch',
            type: 'toggle',
            defaultValue: true,
          },
        ],
        outputs: [
          { key: 'totalCurrentA', label: 'Total Current', unit: 'A', precision: 3 },
        ],
        chart: {
          title: 'Voltage vs Current',
          xKey: 'voltageV',
          xLabel: 'Voltage (V)',
          yKey: 'totalCurrentA',
          yLabel: 'Current (A)',
        },
      },
    });
    expect(createRes.status).toBe(201);
    const expId = createRes.body.data.experiment._id as string;
    expect(createRes.body.data.experiment.simulationConfig.visualType).toBe('circuit');
    expect(createRes.body.data.experiment.simulationConfig.controls).toHaveLength(2);
    expect(createRes.body.data.experiment.simulationConfig.controls[0].key).toBe('voltageV');

    const getRes = await admin.get(`/api/v1/experiments/${expId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.experiment.simulationConfig.visualType).toBe('circuit');

    // Incomplete checklist must reject approval
    const incompleteReview = await admin.patch(`/api/v1/experiments/${expId}/review`).send({
      reviewStatus: 'approved',
      reviewNotes: 'Missing objective check.',
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: false,
      },
    });
    expect(incompleteReview.status).toBe(400);
    expect(incompleteReview.body.error.code).toBe('REVIEW_CHECKLIST_INCOMPLETE');

    // Complete checklist allows approval and publishing
    const fullReview = await admin.patch(`/api/v1/experiments/${expId}/review`).send({
      reviewStatus: 'approved',
      reviewNotes: 'All SME items verified.',
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
    });
    expect(fullReview.status).toBe(200);
    expect(fullReview.body.data.experiment.reviewChecklist.objectivesAligned).toBe(true);

    const publishRes = await admin
      .patch(`/api/v1/experiments/${expId}/status`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.experiment.status).toBe('published');
  });

  it('returns real overview metrics, usage analytics, platform settings, and audit logs', async () => {
    const admin = await loginAs('platform.admin@vslab.io');

    const overviewRes = await admin.get('/api/v1/platform/analytics/overview');
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.totals.schools).toBe(2);
    expect(overviewRes.body.data.totals.students).toBe(1);
    expect(overviewRes.body.data.totals.teachers).toBe(1);
    expect(overviewRes.body.data.totals.experiments).toBeGreaterThanOrEqual(2);
    expect(overviewRes.body.data.totals.completedSubmissions).toBe(1);
    expect(overviewRes.body.data.recentActivities.length).toBeGreaterThan(0);

    const usageRes = await admin.get('/api/v1/platform/analytics/usage?days=30');
    expect(usageRes.status).toBe(200);
    expect(Array.isArray(usageRes.body.data.completionTrend)).toBe(true);
    expect(usageRes.body.data.schoolActivity.length).toBe(2);

    const settingsRes = await admin.patch('/api/v1/platform/settings').send({
      maintenanceMode: false,
      allowSelfExploration: true,
      adminPermissions: {
        allowSchoolAdminUserCreation: true,
        allowSchoolAdminInvites: false,
        allowTeacherCustomInstructions: true,
        allowStudentExportReports: true,
      },
    });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.settings.adminPermissions.allowSchoolAdminInvites).toBe(false);

    const auditRes = await admin.get('/api/v1/platform/audit-logs?targetType=settings&page=1&limit=10');
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.logs.length).toBeGreaterThanOrEqual(1);
    expect(auditRes.body.data.logs[0].action).toBe('SETTINGS_UPDATED');
  });
});
