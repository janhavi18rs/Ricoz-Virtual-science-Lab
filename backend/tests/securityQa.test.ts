import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_qa_sec_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-chars';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter';
import { School } from '../src/models/school.model';
import { User } from '../src/models/user.model';
import { hashPassword } from '../src/services/auth.service';
import { maskMongoUri } from '../src/utils/logger';

describe('QA Security, Error Handling & API Boundary Suite', () => {
  const app = createApp({
    authRateLimiter: createAuthRateLimiter({ windowMs: 60_000, max: 100 }),
  });

  let mongoServer: MongoMemoryServer;
  const password = 'Password123!';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    const passwordHash = await hashPassword(password);
    const school = await School.create({
      name: 'QA Security School',
      code: 'qa-sec-school',
      contactEmail: 'admin@qasec.edu',
      status: 'active',
    });

    await User.create([
      {
        email: 'qa.student@qasec.edu',
        passwordHash,
        firstName: 'QA',
        lastName: 'Student',
        role: 'student',
        status: 'active',
        schoolId: school._id,
      },
      {
        email: 'qa.teacher@qasec.edu',
        passwordHash,
        firstName: 'QA',
        lastName: 'Teacher',
        role: 'teacher',
        status: 'active',
        schoolId: school._id,
      },
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    await mongoServer.stop();
  });

  it('masks MongoDB credentials in URI telemetry logs', () => {
    const masked = maskMongoUri(
      'mongodb+srv://produser:SuperSecret123@cluster0.mongodb.net/vsl_prod'
    );
    expect(masked).toBe('mongodb+srv://***:***@cluster0.mongodb.net/vsl_prod');
    expect(masked).not.toContain('SuperSecret123');
    expect(masked).not.toContain('produser');
  });

  it('attaches X-Request-Id trace headers and preserves caller correlation ID', async () => {
    const autoRes = await request(app).get('/api/v1/health');
    expect(autoRes.status).toBe(200);
    expect(typeof autoRes.headers['x-request-id']).toBe('string');
    expect(autoRes.headers['x-request-id'].length).toBeGreaterThan(10);

    const customRes = await request(app)
      .get('/api/v1/health')
      .set('X-Request-Id', 'qa-trace-001');
    expect(customRes.headers['x-request-id']).toBe('qa-trace-001');
  });

  it('strips NoSQL operator injection keys ($ne, $gt) and rejects malformed payloads cleanly', async () => {
    // Attempt NoSQL operator injection in login body
    const nosqlRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: '' }, password: { $gt: '' } });
    expect(nosqlRes.status).toBe(400);
    expect(nosqlRes.body.success).toBe(false);
    expect(nosqlRes.body.error.code).toBe('VALIDATION_ERROR');

    // Malformed JSON syntax returns 400 INVALID_JSON
    const badJsonRes = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects unauthenticated access across every protected role & resource endpoint', async () => {
    const protectedEndpoints = [
      '/api/v1/auth/me',
      '/api/v1/student/dashboard',
      '/api/v1/student/reports',
      '/api/v1/teacher/dashboard',
      '/api/v1/teacher/reports',
      '/api/v1/school-admin/dashboard',
      '/api/v1/school-admin/reports',
      '/api/v1/platform/analytics/overview',
      '/api/v1/platform/analytics/usage',
      '/api/v1/platform/settings',
      '/api/v1/experiments',
      '/api/v1/classes',
      '/api/v1/users',
      '/api/v1/schools',
    ];

    for (const url of protectedEndpoints) {
      const res = await request(app).get(url);
      expect(res.status, `Expected 401 for unauthenticated ${url}`).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  it('rejects malformed ObjectId path parameters with 400 and never leaks sensitive hash fields', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'qa.teacher@qasec.edu',
      password,
    });
    expect(loginRes.status).toBe(200);

    // Ensure sensitive user fields never appear in login or /me payloads
    const serialized = JSON.stringify(loginRes.body.data.user);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('refreshTokenHash');
    expect(serialized).not.toContain('inviteTokenHash');

    const badIdRes = await agent.get('/api/v1/experiments/not-an-object-id');
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');

    // Unknown route triggers structured 404
    const unknownRes = await agent.get('/api/v1/non-existent-qa-route');
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.success).toBe(false);
  });

  it('blocks disallowed CORS origins while allowing configured origins', async () => {
    const allowedRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:3000');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const blockedRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://malicious.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.success).toBe(false);
    expect(blockedRes.body.error.code).toBe('CORS_ORIGIN_FORBIDDEN');
  });
});
