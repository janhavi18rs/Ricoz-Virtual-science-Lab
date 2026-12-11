import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_teacher_test';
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

describe('Teacher Dashboard APIs & Authorization Boundaries', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let teacher1ClassId: string;
  let teacher2ClassId: string;
  let otherSchoolClassId: string;
  let student1Id: string;
  let student2Id: string;
  let otherSchoolStudentId: string;
  let publishedExpId: string;
  let draftExpId: string;
  let teacher1SubmissionId: string;
  let teacher2SubmissionId: string;
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const school1 = await School.create({
      name: 'Oakridge High',
      code: 'oakridge-teacher-test',
      contactEmail: 'admin@oakridge.edu',
      status: 'active',
    });

    const school2 = await School.create({
      name: 'Riverdale Prep',
      code: 'riverdale-teacher-test',
      contactEmail: 'admin@riverdale.edu',
      status: 'active',
    });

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

    const teacher1 = await User.create({
      email: 'teacher1@oakridge.edu',
      firstName: 'Marcus',
      lastName: 'Bennett',
      role: 'teacher',
      schoolId: school1._id,
      status: 'active',
      passwordHash,
    });

    const teacher2 = await User.create({
      email: 'teacher2@oakridge.edu',
      firstName: 'Diane',
      lastName: 'Wells',
      role: 'teacher',
      schoolId: school1._id,
      status: 'active',
      passwordHash,
    });

    const student1 = await User.create({
      email: 'student1@oakridge.edu',
      firstName: 'Maya',
      lastName: 'Lin',
      role: 'student',
      schoolId: school1._id,
      status: 'active',
      passwordHash,
    });
    student1Id = student1._id.toString();

    const student2 = await User.create({
      email: 'student2@oakridge.edu',
      firstName: 'Noah',
      lastName: 'Patel',
      role: 'student',
      schoolId: school1._id,
      status: 'active',
      passwordHash,
    });
    student2Id = student2._id.toString();

    const otherTeacher = await User.create({
      email: 'teacher@riverdale.edu',
      firstName: 'Elena',
      lastName: 'Rostova',
      role: 'teacher',
      schoolId: school2._id,
      status: 'active',
      passwordHash,
    });

    const otherStudent = await User.create({
      email: 'student@riverdale.edu',
      firstName: 'Liam',
      lastName: 'Kerr',
      role: 'student',
      schoolId: school2._id,
      status: 'active',
      passwordHash,
    });
    otherSchoolStudentId = otherStudent._id.toString();

    const pubExp = await Experiment.create({
      title: 'Acid-Base Titration',
      slug: 'acid-base-titration-teacher-test',
      subject: 'chemistry',
      topic: 'Acids & Bases',
      gradeLevels: ['Grade 10'],
      difficulty: 'intermediate',
      simulationKey: 'acid-base-titration',
      summary: 'Titrate strong acid with strong base.',
      description: 'Measure pH and equivalence point during titration.',
      learningObjectives: ['Identify equivalence point'],
      safetyInstructions: ['Wear goggles'],
      status: 'published',
      reviewStatus: 'approved',
      createdBy: platformAdmin._id,
    });
    publishedExpId = pubExp._id.toString();

    const draftExp = await Experiment.create({
      title: 'Unpublished Draft Lab',
      slug: 'draft-lab-teacher-test',
      subject: 'physics',
      topic: 'Optics',
      simulationKey: 'optics-bench',
      summary: 'Draft experiment not yet published.',
      description: 'Should not be visible or assignable by teachers.',
      status: 'draft',
      reviewStatus: 'pending_review',
      createdBy: platformAdmin._id,
    });
    draftExpId = draftExp._id.toString();

    const class1 = await ClassModel.create({
      schoolId: school1._id,
      name: 'Oakridge Chem 10A',
      subject: 'chemistry',
      gradeLevel: 'Grade 10',
      teacherIds: [teacher1._id],
      studentIds: [student1._id], // student2 is NOT enrolled in teacher1's class
    });
    teacher1ClassId = class1._id.toString();

    const class2 = await ClassModel.create({
      schoolId: school1._id,
      name: 'Oakridge Physics 11A (Other Teacher)',
      subject: 'physics',
      gradeLevel: 'Grade 11',
      teacherIds: [teacher2._id],
      studentIds: [student2._id],
    });
    teacher2ClassId = class2._id.toString();

    const otherClass = await ClassModel.create({
      schoolId: school2._id,
      name: 'Riverdale Bio 9A',
      subject: 'biology',
      gradeLevel: 'Grade 9',
      teacherIds: [otherTeacher._id],
      studentIds: [otherStudent._id],
    });
    otherSchoolClassId = otherClass._id.toString();

    const assign1 = await Assignment.create({
      schoolId: school1._id,
      classId: class1._id,
      experimentId: pubExp._id,
      teacherId: teacher1._id,
      title: 'Overdue Titration Lab',
      dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    });

    const sub1 = await Submission.create({
      schoolId: school1._id,
      classId: class1._id,
      assignmentId: assign1._id,
      studentId: student1._id,
      experimentId: pubExp._id,
      subject: 'chemistry',
      status: 'submitted',
      observations: [{ timestamp: '00:05:00', note: 'Color shifted at 24.5 mL' }],
      answers: [{ question: 'Endpoint pH?', answer: '8.3' }],
      conclusion: 'Equivalence point reached.',
      submittedAt: new Date(),
    });
    teacher1SubmissionId = sub1._id.toString();

    const sub2 = await Submission.create({
      schoolId: school1._id,
      classId: class2._id,
      studentId: student2._id,
      experimentId: pubExp._id,
      subject: 'chemistry',
      status: 'submitted',
    });
    teacher2SubmissionId = sub2._id.toString();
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

  it('blocks non-teacher roles from /api/v1/teacher routes', async () => {
    const student = await loginAs('student1@oakridge.edu');
    expect((await student.get('/api/v1/teacher/dashboard')).status).toBe(403);
    expect((await student.get('/api/v1/teacher/submissions')).status).toBe(403);
  });

  it('restricts teacher access exclusively to authorized classes and enrolled students', async () => {
    const teacher1 = await loginAs('teacher1@oakridge.edu');

    // Authorized class access succeeds
    const ownClassRes = await teacher1.get(`/api/v1/classes/${teacher1ClassId}`);
    expect(ownClassRes.status).toBe(200);

    // Unauthorized same-school class (teacher2's class) is forbidden
    expect((await teacher1.get(`/api/v1/classes/${teacher2ClassId}`)).status).toBe(403);
    expect(
      (await teacher1.patch(`/api/v1/classes/${teacher2ClassId}`).send({ name: 'Hacked' })).status
    ).toBe(403);

    // Cross-school class is forbidden
    expect((await teacher1.get(`/api/v1/classes/${otherSchoolClassId}`)).status).toBe(403);

    // Enrolled student details succeed; unenrolled same-school student & cross-school student fail
    expect((await teacher1.get(`/api/v1/teacher/students/${student1Id}`)).status).toBe(200);
    expect((await teacher1.get(`/api/v1/teacher/students/${student2Id}`)).status).toBe(403);
    expect((await teacher1.get(`/api/v1/teacher/students/${otherSchoolStudentId}`)).status).toBe(403);

    // Cannot enroll cross-school student into own class
    const crossEnroll = await teacher1
      .post(`/api/v1/classes/${teacher1ClassId}/students`)
      .send({ studentIds: [otherSchoolStudentId] });
    expect(crossEnroll.status).toBe(403);
  });

  it('allows teacher to create a class, browse/filter published catalogue, and manage assignments', async () => {
    const teacher1 = await loginAs('teacher1@oakridge.edu');

    // Teacher creates a new class (automatically includes teacher1 in teacherIds)
    const createCls = await teacher1.post('/api/v1/classes').send({
      name: 'Oakridge Chem Lab Section B',
      subject: 'chemistry',
      gradeLevel: 'Grade 10',
      academicYear: '2026-2027',
    });
    expect(createCls.status).toBe(201);
    const createdClassId = createCls.body.data.classInfo._id as string;

    // Teacher adds student2 from their school to the new class
    const addStudent = await teacher1
      .post(`/api/v1/classes/${createdClassId}/students`)
      .send({ studentIds: [student2Id] });
    expect(addStudent.status).toBe(200);

    // Catalogue returns only published experiments and supports topic/grade/difficulty filters
    const catRes = await teacher1.get(
      '/api/v1/experiments?subject=chemistry&topic=Acids%20%26%20Bases&gradeLevel=Grade%2010&difficulty=intermediate'
    );
    expect(catRes.status).toBe(200);
    expect(catRes.body.data.experiments).toHaveLength(1);
    expect(catRes.body.data.experiments[0]._id).toBe(publishedExpId);

    // Cannot access unpublished draft experiment
    expect((await teacher1.get(`/api/v1/experiments/${draftExpId}`)).status).toBe(403);

    // Assign published experiment to new class; assigning draft or unauthorized class fails
    const assignOk = await teacher1.post('/api/v1/teacher/assignments').send({
      classId: createdClassId,
      experimentId: publishedExpId,
      title: 'Section B Titration Lab',
      instructions: 'Complete 2 trials and record equivalence volume.',
      dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });
    expect(assignOk.status).toBe(201);

    const assignDraft = await teacher1.post('/api/v1/teacher/assignments').send({
      classId: createdClassId,
      experimentId: draftExpId,
      title: 'Draft Assignment',
    });
    expect(assignDraft.status).toBe(400);

    const assignUnauthorizedClass = await teacher1.post('/api/v1/teacher/assignments').send({
      classId: teacher2ClassId,
      experimentId: publishedExpId,
      title: 'Unauthorized Assignment',
    });
    expect(assignUnauthorizedClass.status).toBe(403);

    // Progress tracks not_started + overdue on Section B student2
    const progressRes = await teacher1.get(`/api/v1/teacher/progress?classId=${createdClassId}`);
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.summary.notStarted).toBe(1);
    expect(progressRes.body.data.summary.overdue).toBe(1);
  });

  it('supports dashboard telemetry and submission review with authorization checks', async () => {
    const teacher1 = await loginAs('teacher1@oakridge.edu');

    const dashRes = await teacher1.get('/api/v1/teacher/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totals.pendingSubmissions).toBe(1);

    const listSubs = await teacher1.get('/api/v1/teacher/submissions?status=submitted');
    expect(listSubs.status).toBe(200);
    expect(listSubs.body.data.submissions).toHaveLength(1);

    // Cannot view or review another teacher's submission
    expect((await teacher1.get(`/api/v1/teacher/submissions/${teacher2SubmissionId}`)).status).toBe(403);
    expect(
      (
        await teacher1
          .patch(`/api/v1/teacher/submissions/${teacher2SubmissionId}/review`)
          .send({ teacherFeedback: 'Unauthorized review' })
      ).status
    ).toBe(403);

    // View and mark own class submission as reviewed
    const detailRes = await teacher1.get(`/api/v1/teacher/submissions/${teacher1SubmissionId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.submission.observations).toHaveLength(1);
    expect(detailRes.body.data.submission.answers).toHaveLength(1);

    const reviewRes = await teacher1
      .patch(`/api/v1/teacher/submissions/${teacher1SubmissionId}/review`)
      .send({
        teacherFeedback: 'Great titration accuracy and conclusion.',
        score: 95,
        markAs: 'reviewed',
      });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.submission.status).toBe('reviewed');
    expect(reviewRes.body.data.submission.teacherFeedback).toBe(
      'Great titration accuracy and conclusion.'
    );
  });
});
