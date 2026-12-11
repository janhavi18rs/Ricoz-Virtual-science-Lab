import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_school_admin_test';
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

describe('School Administrator APIs & Multi-Tenant Isolation', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 200 }),
  });

  let mongoServer: MongoMemoryServer;
  let schoolAId: string;
  let teacherAId: string;
  let studentAId: string;
  let teacherBId: string;
  let studentBId: string;
  let classBId: string;
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const schoolA = await School.create({
      name: 'Oakridge High',
      code: 'oakridge-test',
      contactEmail: 'admin@oakridge.edu',
      status: 'active',
    });

    const schoolB = await School.create({
      name: 'Riverdale Prep',
      code: 'riverdale-test',
      contactEmail: 'admin@riverdale.edu',
      status: 'active',
    });

    schoolAId = schoolA._id.toString();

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

    await User.create({
      email: 'admin.a@oakridge.edu',
      firstName: 'Alice',
      lastName: 'Oak',
      role: 'school_admin',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });

    const teacherA = await User.create({
      email: 'teacher.a@oakridge.edu',
      firstName: 'Marcus',
      lastName: 'Oak',
      role: 'teacher',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });
    teacherAId = teacherA._id.toString();

    const studentA = await User.create({
      email: 'student.a@oakridge.edu',
      firstName: 'Maya',
      lastName: 'Oak',
      role: 'student',
      schoolId: schoolA._id,
      status: 'active',
      passwordHash,
    });
    studentAId = studentA._id.toString();

    await User.create({
      email: 'admin.b@riverdale.edu',
      firstName: 'Bob',
      lastName: 'River',
      role: 'school_admin',
      schoolId: schoolB._id,
      status: 'active',
      passwordHash,
    });

    const teacherB = await User.create({
      email: 'teacher.b@riverdale.edu',
      firstName: 'Elena',
      lastName: 'River',
      role: 'teacher',
      schoolId: schoolB._id,
      status: 'active',
      passwordHash,
    });
    teacherBId = teacherB._id.toString();

    const studentB = await User.create({
      email: 'student.b@riverdale.edu',
      firstName: 'Liam',
      lastName: 'River',
      role: 'student',
      schoolId: schoolB._id,
      status: 'active',
      passwordHash,
    });
    studentBId = studentB._id.toString();

    const exp = await Experiment.create({
      title: 'Pendulum Lab',
      slug: 'pendulum-lab-school-test',
      subject: 'physics',
      simulationKey: 'pendulum-gravity',
      summary: 'Explore pendulum period.',
      description: 'Measure period across varying string lengths.',
      status: 'published',
      reviewStatus: 'approved',
      createdBy: platformAdmin._id,
    });

    const classA = await ClassModel.create({
      schoolId: schoolA._id,
      name: 'Oakridge Physics 10A',
      code: 'PHY-10A',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      teacherIds: [teacherA._id],
      studentIds: [studentA._id],
    });

    const classB = await ClassModel.create({
      schoolId: schoolB._id,
      name: 'Riverdale Biology 9B',
      code: 'BIO-9B',
      subject: 'biology',
      gradeLevel: 'Grade 9',
      teacherIds: [teacherB._id],
      studentIds: [studentB._id],
    });
    classBId = classB._id.toString();

    await Assignment.create([
      {
        schoolId: schoolA._id,
        classId: classA._id,
        experimentId: exp._id,
        teacherId: teacherA._id,
        title: 'Oakridge Pendulum Assignment',
      },
      {
        schoolId: schoolB._id,
        classId: classB._id,
        experimentId: exp._id,
        teacherId: teacherB._id,
        title: 'Riverdale Secret Assignment',
      },
    ]);

    await Submission.create([
      {
        schoolId: schoolA._id,
        classId: classA._id,
        studentId: studentA._id,
        experimentId: exp._id,
        subject: 'physics',
        status: 'completed',
        durationMinutes: 20,
        score: 90,
        completedAt: new Date(),
      },
      {
        schoolId: schoolB._id,
        classId: classB._id,
        studentId: studentB._id,
        experimentId: exp._id,
        subject: 'biology',
        status: 'completed',
        durationMinutes: 30,
        score: 80,
        completedAt: new Date(),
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

  it('blocks non-school_admin roles from /api/v1/school-admin routes', async () => {
    for (const email of ['student.a@oakridge.edu', 'teacher.a@oakridge.edu', 'platform@vslab.io']) {
      const agent = await loginAs(email);
      expect((await agent.get('/api/v1/school-admin/dashboard')).status).toBe(403);
      expect((await agent.get('/api/v1/school-admin/reports')).status).toBe(403);
      expect((await agent.get('/api/v1/school-admin/settings')).status).toBe(403);
    }
  });

  it('scopes dashboard and reports strictly to the authenticated school_admin schoolId', async () => {
    const adminA = await loginAs('admin.a@oakridge.edu');

    const dashRes = await adminA.get('/api/v1/school-admin/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.school._id).toBe(schoolAId);
    expect(dashRes.body.data.totals.students).toBe(1);
    expect(dashRes.body.data.totals.teachers).toBe(1);
    expect(dashRes.body.data.totals.classes).toBe(1);
    expect(dashRes.body.data.totals.assignedExperiments).toBe(1);
    expect(dashRes.body.data.totals.totalSubmissions).toBe(1);
    expect(dashRes.body.data.recentAssignments[0].title).toBe('Oakridge Pendulum Assignment');

    const reportsRes = await adminA.get('/api/v1/school-admin/reports');
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.data.studentParticipation).toHaveLength(1);
    expect(reportsRes.body.data.studentParticipation[0].email).toBe('student.a@oakridge.edu');
    expect(reportsRes.body.data.classActivity).toHaveLength(1);
    expect(reportsRes.body.data.classActivity[0].name).toBe('Oakridge Physics 10A');
  });

  it('allows full class management within own school and blocks all cross-school class/roster IDOR', async () => {
    const adminA = await loginAs('admin.a@oakridge.edu');

    // List only sees Oakridge classes
    const listRes = await adminA.get('/api/v1/classes');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.classes).toHaveLength(1);

    // Create a new class in Oakridge
    const createRes = await adminA.post('/api/v1/classes').send({
      name: 'Oakridge Chemistry 11B',
      code: 'CHM-11B',
      subject: 'chemistry',
      gradeLevel: 'Grade 11',
      academicYear: '2026-2027',
    });
    expect(createRes.status).toBe(201);
    const newClassId = createRes.body.data.classInfo._id as string;

    // Assign own teacher and add own student
    const assignTeacher = await adminA
      .put(`/api/v1/classes/${newClassId}/teachers`)
      .send({ teacherIds: [teacherAId] });
    expect(assignTeacher.status).toBe(200);
    expect(assignTeacher.body.data.classInfo.teacherIds).toEqual([teacherAId]);

    const addStudent = await adminA
      .post(`/api/v1/classes/${newClassId}/students`)
      .send({ studentIds: [studentAId] });
    expect(addStudent.status).toBe(200);
    expect(addStudent.body.data.classInfo.studentIds).toEqual([studentAId]);

    // Remove student
    const removeStudent = await adminA.delete(
      `/api/v1/classes/${newClassId}/students/${studentAId}`
    );
    expect(removeStudent.status).toBe(200);
    expect(removeStudent.body.data.classInfo.studentIds).toEqual([]);

    // User-centric class assignment endpoint works for Oakridge student
    const setClasses = await adminA
      .put(`/api/v1/school-admin/users/${studentAId}/classes`)
      .send({ classIds: [newClassId] });
    expect(setClasses.status).toBe(200);
    expect(setClasses.body.data.classIds).toEqual([newClassId]);

    // Cross-school IDOR attempts MUST fail with 403
    expect((await adminA.get(`/api/v1/classes/${classBId}`)).status).toBe(403);
    expect(
      (await adminA.patch(`/api/v1/classes/${classBId}`).send({ name: 'Hijacked' })).status
    ).toBe(403);
    expect(
      (await adminA.put(`/api/v1/classes/${classBId}/teachers`).send({ teacherIds: [teacherAId] })).status
    ).toBe(403);
    expect(
      (await adminA.post(`/api/v1/classes/${newClassId}/students`).send({ studentIds: [studentBId] })).status
    ).toBe(403);
    expect(
      (await adminA.put(`/api/v1/classes/${newClassId}/teachers`).send({ teacherIds: [teacherBId] })).status
    ).toBe(403);
    expect(
      (await adminA.put(`/api/v1/school-admin/users/${studentBId}/classes`).send({ classIds: [newClassId] })).status
    ).toBe(403);
    expect(
      (await adminA.put(`/api/v1/school-admin/users/${studentAId}/classes`).send({ classIds: [classBId] })).status
    ).toBe(403);
  });

  it('allows updating permitted school settings and rejects restricted platform fields', async () => {
    const adminA = await loginAs('admin.a@oakridge.edu');

    const getRes = await adminA.get('/api/v1/school-admin/settings');
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.school._id).toBe(schoolAId);

    const validPatch = await adminA.patch('/api/v1/school-admin/settings').send({
      phone: '+1-555-0199',
      description: 'STEM Magnet Secondary School',
      settings: {
        allowStudentSelfExploration: false,
        defaultAcademicYear: '2026-2027',
        enabledSubjects: ['physics', 'chemistry'],
      },
    });
    expect(validPatch.status).toBe(200);
    expect(validPatch.body.data.school.phone).toBe('+1-555-0199');
    expect(validPatch.body.data.school.settings.allowStudentSelfExploration).toBe(false);

    // Reject mass-assignment of platform-controlled fields
    const forbiddenField = await adminA.patch('/api/v1/school-admin/settings').send({
      name: 'Oakridge High',
      subscriptionTier: 'enterprise',
    });
    expect(forbiddenField.status).toBe(400);
    expect(forbiddenField.body.error.code).toBe('VALIDATION_ERROR');
  });
});
