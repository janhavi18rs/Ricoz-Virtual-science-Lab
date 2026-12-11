import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_reports_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { Assignment } from '../src/models/assignment.model';
import { ClassModel } from '../src/models/class.model';
import { Experiment } from '../src/models/experiment.model';
import { PlatformSetting } from '../src/models/platformSetting.model';
import { School } from '../src/models/school.model';
import { Submission } from '../src/models/submission.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';

describe('Assessment & Reporting Module (MongoDB Aggregations, RBAC, Filters, CSV Exports)', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 300 }),
  });

  let mongoServer: MongoMemoryServer;
  const password = 'Password123!';

  let classA1Id = '';
  let classA2Id = '';
  let classB1Id = '';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const passwordHash = await hashPassword(password);

    const [schoolA, schoolB] = await School.create([
      {
        name: 'Alpha Science High',
        code: 'alpha-high',
        contactEmail: 'office@alpha.edu',
        status: 'active',
        subscriptionTier: 'enterprise',
      },
      {
        name: 'Beta Preparatory School',
        code: 'beta-prep',
        contactEmail: 'office@beta.edu',
        status: 'active',
        subscriptionTier: 'standard',
      },
    ]);

    const [platformAdmin, , teacherA1, teacherA2, studentA1, studentA2, studentB1] =
      await User.create([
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
          email: 'sadmin@alpha.edu',
          passwordHash,
          firstName: 'Principal',
          lastName: 'Alpha',
          role: 'school_admin',
          status: 'active',
          schoolId: schoolA._id,
        },
        {
          email: 'teacher.a1@alpha.edu',
          passwordHash,
          firstName: 'Ada',
          lastName: 'Lovelace',
          role: 'teacher',
          status: 'active',
          schoolId: schoolA._id,
        },
        {
          email: 'teacher.a2@alpha.edu',
          passwordHash,
          firstName: 'Alan',
          lastName: 'Turing',
          role: 'teacher',
          status: 'active',
          schoolId: schoolA._id,
        },
        {
          email: 'student.a1@alpha.edu',
          passwordHash,
          firstName: 'Alice',
          lastName: 'Newton',
          role: 'student',
          status: 'active',
          schoolId: schoolA._id,
          gradeOrSubject: 'Grade 10',
        },
        {
          email: 'student.a2@alpha.edu',
          passwordHash,
          firstName: 'Bob',
          lastName: 'Faraday',
          role: 'student',
          status: 'active',
          schoolId: schoolA._id,
          gradeOrSubject: 'Grade 10',
        },
        {
          email: 'student.b1@beta.edu',
          passwordHash,
          firstName: 'Clara',
          lastName: 'Curie',
          role: 'student',
          status: 'active',
          schoolId: schoolB._id,
          gradeOrSubject: 'Grade 11',
        },
      ]);

    const [classA1, classA2, classB1] = await ClassModel.create([
      {
        schoolId: schoolA._id,
        name: 'Physics 10A',
        subject: 'physics',
        gradeLevel: 'Grade 10',
        academicYear: '2026-2027',
        teacherIds: [teacherA1._id],
        studentIds: [studentA1._id, studentA2._id],
      },
      {
        schoolId: schoolA._id,
        name: 'Chemistry 10B',
        subject: 'chemistry',
        gradeLevel: 'Grade 10',
        academicYear: '2026-2027',
        teacherIds: [teacherA2._id],
        studentIds: [studentA2._id],
      },
      {
        schoolId: schoolB._id,
        name: 'Beta Physics',
        subject: 'physics',
        gradeLevel: 'Grade 11',
        academicYear: '2026-2027',
        teacherIds: [],
        studentIds: [studentB1._id],
      },
    ]);

    classA1Id = classA1._id.toString();
    classA2Id = classA2._id.toString();
    classB1Id = classB1._id.toString();

    const [pendulumExp, titrationExp] = await Experiment.create([
      {
        title: 'Pendulum & Gravity Lab',
        slug: 'pendulum-gravity-rep',
        subject: 'physics',
        difficulty: 'beginner',
        simulationKey: 'pendulum-gravity',
        summary: 'Measure period versus string length.',
        description: 'Detailed pendulum investigation for secondary physics.',
        learningObjectives: ['Relate period to length'],
        safetyInstructions: ['Ensure stable mount'],
        status: 'published',
        reviewStatus: 'approved',
        createdBy: platformAdmin._id,
        reviewChecklist: {
          formulasVerified: true,
          safetyVerified: true,
          objectivesAligned: true,
        },
      },
      {
        title: 'Acid-Base Titration Lab',
        slug: 'titration-rep',
        subject: 'chemistry',
        difficulty: 'intermediate',
        simulationKey: 'acid-base-titration',
        summary: 'Determine equivalence volume of HCl using NaOH.',
        description: 'Detailed titration procedure with indicator selection.',
        learningObjectives: ['Locate equivalence point'],
        safetyInstructions: ['Wear goggles'],
        status: 'published',
        reviewStatus: 'approved',
        createdBy: platformAdmin._id,
        reviewChecklist: {
          formulasVerified: true,
          safetyVerified: true,
          objectivesAligned: true,
        },
      },
    ]);

    const pastDueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const futureDueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [assignPendulumOverdue, assignTitration] = await Assignment.create([
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        experimentId: pendulumExp._id,
        teacherId: teacherA1._id,
        title: 'Pendulum Period Investigation',
        dueDate: pastDueDate,
        maxScore: 100,
        status: 'active',
      },
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        experimentId: titrationExp._id,
        teacherId: teacherA1._id,
        title: 'Titration Equivalence Check',
        dueDate: futureDueDate,
        maxScore: 100,
        status: 'active',
      },
    ]);

    await Submission.create([
      // Student A1: graded high in physics (92) and submitted in chemistry (86)
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        assignmentId: assignPendulumOverdue._id,
        studentId: studentA1._id,
        experimentId: pendulumExp._id,
        subject: 'physics',
        status: 'graded',
        durationMinutes: 25,
        score: 92,
        observations: [{ timestamp: '00:45', note: 'Period doubled when length quadrupled' }],
        measurements: [{ trialIndex: 1, inputs: { lengthM: 1.0 }, outputs: { period: 2.01 } }],
        answers: [{ question: 'Explain T vs L', answer: 'T scales with sqrt(L)' }],
        conclusion: 'Confirmed square root relationship cleanly.',
        teacherFeedback: 'Excellent quantitative data table.',
        submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        reviewedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        assignmentId: assignTitration._id,
        studentId: studentA1._id,
        experimentId: titrationExp._id,
        subject: 'chemistry',
        status: 'reviewed',
        durationMinutes: 30,
        score: 86,
        observations: [{ timestamp: '01:20', note: 'Pink endpoint observed at 25.0 mL NaOH' }],
        conclusion: 'Equivalence reached at pH 7.00.',
        teacherFeedback: 'Good observation notes.',
        submittedAt: new Date(),
        reviewedAt: new Date(),
      },
      // Student A2: low score on titration (52) + did NOT complete overdue pendulum assignment (in_progress)
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        assignmentId: assignPendulumOverdue._id,
        studentId: studentA2._id,
        experimentId: pendulumExp._id,
        subject: 'physics',
        status: 'in_progress',
        durationMinutes: 5,
        observations: [],
      },
      {
        schoolId: schoolA._id,
        classId: classA1._id,
        assignmentId: assignTitration._id,
        studentId: studentA2._id,
        experimentId: titrationExp._id,
        subject: 'chemistry',
        status: 'graded',
        durationMinutes: 20,
        score: 52,
        observations: [{ timestamp: '01:00', note: 'Overshot endpoint' }],
        conclusion: 'Sample turned dark pink.',
        teacherFeedback: 'Add 0.1 mL drops near pH 6.5.',
        submittedAt: new Date(),
        reviewedAt: new Date(),
      },
      // School B student submission (should NEVER appear in School A or Teacher A reports)
      {
        schoolId: schoolB._id,
        classId: classB1._id,
        studentId: studentB1._id,
        experimentId: pendulumExp._id,
        subject: 'physics',
        status: 'graded',
        durationMinutes: 22,
        score: 98,
        observations: [{ timestamp: '00:30', note: 'Private School B student note' }],
        conclusion: 'Completed in School B.',
      },
    ]);

    await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      {
        $set: {
          'adminPermissions.allowStudentExportReports': true,
        },
      },
      { upsert: true }
    );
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

  it('provides student completion history, assessment scores, filters, and CSV export with strict isolation', async () => {
    const studentA1 = await loginAs('student.a1@alpha.edu');

    const res = await studentA1.get('/api/v1/student/reports');
    expect(res.status).toBe(200);
    expect(res.body.data.overview.totalRuns).toBe(2);
    expect(res.body.data.overview.completedRuns).toBe(2);
    expect(res.body.data.overview.avgScore).toBe(89);
    expect(res.body.data.scoreTrend).toHaveLength(2);
    expect(res.body.data.history[0].teacherFeedback).toBeTruthy();

    // Filter by subject
    const physRes = await studentA1.get('/api/v1/student/reports?subject=physics');
    expect(physRes.status).toBe(200);
    expect(physRes.body.data.overview.totalRuns).toBe(1);
    expect(physRes.body.data.overview.avgScore).toBe(92);

    // Probing an unauthorized class fails with 403
    const forbiddenClass = await studentA1.get(`/api/v1/student/reports?classId=${classA2Id}`);
    expect(forbiddenClass.status).toBe(403);

    // Export CSV works when enabled
    const csvRes = await studentA1.get('/api/v1/student/reports/export');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Pendulum & Gravity Lab');
    expect(csvRes.text).toContain('92');

    // Disable student export via platform admin and confirm 403
    const platformAdmin = await loginAs('platform.admin@vslab.io');
    await platformAdmin.patch('/api/v1/platform/settings').send({
      adminPermissions: {
        allowSchoolAdminUserCreation: true,
        allowSchoolAdminInvites: true,
        allowTeacherCustomInstructions: true,
        allowStudentExportReports: false,
      },
    });
    const blockedExport = await studentA1.get('/api/v1/student/reports/export');
    expect(blockedExport.status).toBe(403);
    expect(blockedExport.body.error.code).toBe('REPORT_EXPORT_DISABLED');
  });

  it('aggregates class completion statistics & support-needed students for authorized teachers only', async () => {
    const teacherA1 = await loginAs('teacher.a1@alpha.edu');

    const res = await teacherA1.get('/api/v1/teacher/reports');
    expect(res.status).toBe(200);
    expect(res.body.data.classStats).toHaveLength(1);
    expect(res.body.data.classStats[0].classId).toBe(classA1Id);
    expect(res.body.data.classStats[0].overdueCount).toBe(1);

    // Identifies student A2 needing support (overdue + score 52 < 65), never student A1 or School B
    const supportList = res.body.data.studentsNeedingSupport as Array<{
      email: string;
      supportReasons: string[];
    }>;
    expect(supportList).toHaveLength(1);
    expect(supportList[0].email).toBe('student.a2@alpha.edu');
    expect(supportList[0].supportReasons.length).toBeGreaterThanOrEqual(2);

    // Trying to access another teacher's classId is forbidden
    const forbidden = await teacherA1.get(`/api/v1/teacher/reports?classId=${classA2Id}`);
    expect(forbidden.status).toBe(403);

    const exportRes = await teacherA1.get('/api/v1/teacher/reports/export');
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.text).toContain('Physics 10A');
    expect(exportRes.text).not.toContain('student.b1@beta.edu');
  });

  it('returns school-scoped usage, completion trends, and blocks foreign class filters for school_admin', async () => {
    const schoolAdmin = await loginAs('sadmin@alpha.edu');

    const res = await schoolAdmin.get('/api/v1/school-admin/reports');
    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalRuns).toBe(4);
    expect(res.body.data.summary.completedRuns).toBe(3);
    expect(res.body.data.completionTrend.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.subjectBreakdown.length).toBe(2);

    // School B student must never appear in School A participation
    const emails = (res.body.data.studentParticipation as Array<{ email: string }>).map(
      (s) => s.email
    );
    expect(emails).not.toContain('student.b1@beta.edu');

    // Cross-school class filter blocked
    const forbidden = await schoolAdmin.get(`/api/v1/school-admin/reports?classId=${classB1Id}`);
    expect(forbidden.status).toBe(403);

    const csvRes = await schoolAdmin.get('/api/v1/school-admin/reports/export?subject=physics');
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Pendulum & Gravity Lab');
  });

  it('provides platform-wide usage, experiment popularity, filters, and CSV export without exposing student records', async () => {
    const platformAdmin = await loginAs('platform.admin@vslab.io');

    const res = await platformAdmin.get('/api/v1/platform/analytics/usage?days=30');
    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalRuns).toBe(5);
    expect(res.body.data.experimentPopularity.length).toBe(2);
    expect(res.body.data.experimentPopularity[0].title).toBe('Pendulum & Gravity Lab');
    expect(res.body.data.experimentPopularity[0].schoolCount).toBe(2);

    // Filter by subject=chemistry
    const chemRes = await platformAdmin.get(
      '/api/v1/platform/analytics/usage?days=30&subject=chemistry'
    );
    expect(chemRes.status).toBe(200);
    expect(chemRes.body.data.summary.totalRuns).toBe(2);
    expect(chemRes.body.data.experimentPopularity).toHaveLength(1);
    expect(chemRes.body.data.experimentPopularity[0].subject).toBe('chemistry');

    // Privacy invariant: Platform Admin payload and CSV never leak individual student identities or notes
    const rawJson = JSON.stringify(res.body.data);
    expect(rawJson).not.toContain('student.a1@alpha.edu');
    expect(rawJson).not.toContain('student.b1@beta.edu');
    expect(rawJson).not.toContain('Private School B student note');

    const csvRes = await platformAdmin.get('/api/v1/platform/analytics/export?days=30');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Experiment Popularity');
    expect(csvRes.text).toContain('Alpha Science High');
    expect(csvRes.text).not.toContain('student.a1@alpha.edu');
  });
});
