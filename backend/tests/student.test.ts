import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_student_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { Assignment } from '../src/models/assignment.model';
import { ClassModel } from '../src/models/class.model';
import { Experiment } from '../src/models/experiment.model';
import { School } from '../src/models/school.model';
import { Submission } from '../src/models/submission.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';

describe('Student Dashboard, Player Sessions & Data Access Controls', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let schoolId: string;
  let pubExpId: string;
  let assignment1Id: string;
  let assignment2OtherClassId: string;
  let student2SubmissionId: string;
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const school = await School.create({
      name: 'Oakridge High',
      code: 'oakridge-student-test',
      contactEmail: 'admin@oakridge.edu',
      status: 'active',
    });
    schoolId = school._id.toString();

    const passwordHash = await hashPassword(password);

    const platformAdmin = await User.create({
      email: 'platform@vslab.io',
      firstName: 'Pat',
      lastName: 'Platform',
      role: 'platform_admin',
      schoolId: null,
      status: 'active',
      passwordHash,
    });

    const teacher = await User.create({
      email: 'teacher@oakridge.edu',
      firstName: 'Marcus',
      lastName: 'Bennett',
      role: 'teacher',
      schoolId: school._id,
      status: 'active',
      passwordHash,
    });

    const student1 = await User.create({
      email: 'student1@oakridge.edu',
      firstName: 'Maya',
      lastName: 'Lin',
      role: 'student',
      schoolId: school._id,
      status: 'active',
      passwordHash,
    });

    const student2 = await User.create({
      email: 'student2@oakridge.edu',
      firstName: 'Noah',
      lastName: 'Patel',
      role: 'student',
      schoolId: school._id,
      status: 'active',
      passwordHash,
    });

    const pubExp = await Experiment.create({
      title: 'Simple Pendulum & Gravity',
      slug: 'pendulum-student-test',
      subject: 'physics',
      topic: 'Mechanics',
      gradeLevels: ['Grade 10'],
      difficulty: 'beginner',
      estimatedDurationMinutes: 25,
      simulationKey: 'pendulum-gravity',
      summary: 'Explore simple harmonic motion.',
      description: 'Measure period T against length L.',
      theory: 'T = 2 * pi * sqrt(L / g)',
      prerequisites: ['Basic algebra'],
      learningObjectives: ['Verify period scaling with length'],
      safetyInstructions: ['Keep angle under 20 degrees'],
      procedureSteps: ['Set L=1m', 'Measure period'],
      questions: [{ id: 'q1', prompt: 'What happens when L quadruples?' }],
      status: 'published',
      reviewStatus: 'approved',
      createdBy: platformAdmin._id,
    });
    pubExpId = pubExp._id.toString();

    const class1 = await ClassModel.create({
      schoolId: school._id,
      name: 'Physics 10A',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      teacherIds: [teacher._id],
      studentIds: [student1._id],
    });

    const class2 = await ClassModel.create({
      schoolId: school._id,
      name: 'Physics 10B (Other Class)',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      teacherIds: [teacher._id],
      studentIds: [student2._id],
    });

    const assign1 = await Assignment.create({
      schoolId: school._id,
      classId: class1._id,
      experimentId: pubExp._id,
      teacherId: teacher._id,
      title: 'Pendulum Investigation 10A',
    });
    assignment1Id = assign1._id.toString();

    const assign2 = await Assignment.create({
      schoolId: school._id,
      classId: class2._id,
      experimentId: pubExp._id,
      teacherId: teacher._id,
      title: 'Pendulum Investigation 10B',
    });
    assignment2OtherClassId = assign2._id.toString();

    const sub2 = await Submission.create({
      schoolId: school._id,
      classId: class2._id,
      assignmentId: assign2._id,
      studentId: student2._id,
      experimentId: pubExp._id,
      subject: 'physics',
      status: 'in_progress',
    });
    student2SubmissionId = sub2._id.toString();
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

  it('blocks non-student roles from /api/v1/student endpoints', async () => {
    const teacher = await loginAs('teacher@oakridge.edu');
    expect((await teacher.get('/api/v1/student/dashboard')).status).toBe(403);
    expect((await teacher.get('/api/v1/student/submissions')).status).toBe(403);
  });

  it('returns student-scoped dashboard and experiment details', async () => {
    const student1 = await loginAs('student1@oakridge.edu');

    const dashRes = await student1.get('/api/v1/student/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totals.enrolledClasses).toBe(1);
    expect(dashRes.body.data.totals.assignedExperiments).toBe(1);
    expect(dashRes.body.data.assignedExperiments[0].assignmentId).toBe(assignment1Id);

    const expRes = await student1.get(`/api/v1/experiments/${pubExpId}`);
    expect(expRes.status).toBe(200);
    expect(expRes.body.data.experiment.theory).toContain('sqrt');
    expect(expRes.body.data.experiment.prerequisites).toContain('Basic algebra');
  });

  it('supports starting, saving draft, restarting, and submitting an assigned experiment', async () => {
    const student1 = await loginAs('student1@oakridge.edu');

    const startRes = await student1
      .post('/api/v1/student/submissions/start')
      .send({ experimentId: pubExpId, assignmentId: assignment1Id });
    expect(startRes.status).toBe(200);
    const submissionId = startRes.body.data.submission._id as string;
    expect(startRes.body.data.submission.status).toBe('in_progress');

    // Save draft observations & measurements
    const patchRes = await student1
      .patch(`/api/v1/student/submissions/${submissionId}`)
      .send({
        observations: [{ timestamp: '00:01:10', note: 'Measured L=1.0m, T=2.01s', metric: '2.01s' }],
        measurements: [{ trialIndex: 1, inputs: { lengthM: 1.0 }, outputs: { periodS: 2.01 } }],
        answers: [{ question: 'What happens when L quadruples?', answer: 'Period doubles.' }],
        conclusion: 'Draft conclusion pending final trial.',
        durationMinutes: 12,
      });
    expect(patchRes.status).toBe(200);

    // Restart clears transient observations/measurements
    const restartRes = await student1.post(
      `/api/v1/student/submissions/${submissionId}/restart`
    );
    expect(restartRes.status).toBe(200);
    expect(restartRes.body.data.submission.observations).toEqual([]);

    // Submit final results
    const submitRes = await student1
      .post(`/api/v1/student/submissions/${submissionId}/submit`)
      .send({
        observations: [{ timestamp: '00:03:00', note: 'L=1.0m -> T=2.006s; L=2.0m -> T=2.838s' }],
        measurements: [{ trialIndex: 1, inputs: { lengthM: 1.0 }, outputs: { periodS: 2.006 } }],
        answers: [{ question: 'What happens when L quadruples?', answer: 'Period doubles.' }],
        conclusion: 'Period scales with the square root of pendulum length.',
        durationMinutes: 20,
      });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.submission.status).toBe('submitted');

    // Cannot edit or re-submit after submission
    expect(
      (
        await student1
          .patch(`/api/v1/student/submissions/${submissionId}`)
          .send({ conclusion: 'Tamper after submit' })
      ).status
    ).toBe(400);
  });

  it('prevents cross-student IDOR and unauthorized assignment/self-exploration access', async () => {
    const student1 = await loginAs('student1@oakridge.edu');

    // Cannot view, edit, restart, or submit student2's submission
    expect((await student1.get(`/api/v1/student/submissions/${student2SubmissionId}`)).status).toBe(
      403
    );
    expect(
      (
        await student1
          .patch(`/api/v1/student/submissions/${student2SubmissionId}`)
          .send({ conclusion: 'Hijacked' })
      ).status
    ).toBe(403);
    expect(
      (await student1.post(`/api/v1/student/submissions/${student2SubmissionId}/restart`)).status
    ).toBe(403);

    // Cannot view or start assignment for a class not enrolled in
    expect(
      (await student1.get(`/api/v1/student/assignments/${assignment2OtherClassId}`)).status
    ).toBe(403);
    expect(
      (
        await student1
          .post('/api/v1/student/submissions/start')
          .send({ experimentId: pubExpId, assignmentId: assignment2OtherClassId })
      ).status
    ).toBe(403);

    // When school disables self-exploration, unassigned start is blocked
    await School.findByIdAndUpdate(schoolId, {
      $set: { 'settings.allowStudentSelfExploration': false },
    });

    const selfStartBlocked = await student1
      .post('/api/v1/student/submissions/start')
      .send({ experimentId: pubExpId });
    expect(selfStartBlocked.status).toBe(403);
    expect(selfStartBlocked.body.error.code).toBe('SELF_EXPLORATION_DISABLED');
  });
});
