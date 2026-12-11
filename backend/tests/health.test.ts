import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/virtual_science_lab_test';
process.env.CORS_ORIGIN = 'http://localhost:3000';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';

describe('Health API & Validation Middleware', () => {
  const app = createApp();
  let mongoServer: MongoMemoryServer | null = null;
  let mongoAvailable = false;

  beforeAll(async () => {
    try {
      mongoServer = await MongoMemoryServer.create();
      await connectDatabase(mongoServer.getUri());
      mongoAvailable = true;
    } catch (error) {
      console.warn('Skipping live MongoDB assertions in test environment:', error);
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('returns 200 OK with database connected when MongoDB is up, or 503 when disconnected', async () => {
    const res = await request(app).get('/api/v1/health');
    if (mongoAvailable) {
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.database.connected).toBe(true);
    } else {
      expect(res.status).toBe(503);
      expect(res.body.data.database.connected).toBe(false);
    }
  });

  it('supports Mongoose write probe when MongoDB is connected', async () => {
    if (!mongoAvailable) return;

    const res = await request(app).get('/api/v1/health?probe=write');
    expect(res.status).toBe(200);
    expect(res.body.data.database.writeProbeOk).toBe(true);
  });

  it('validates query parameters and returns 400 on invalid probe value', async () => {
    const res = await request(app).get('/api/v1/health?probe=invalid');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('validates POST body with Zod and returns 200 on valid payload and 400 on invalid payload', async () => {
    const validRes = await request(app)
      .post('/api/v1/health/validate')
      .send({ clientName: 'Next.js Web Client', subject: 'physics' });

    expect(validRes.status).toBe(200);
    expect(validRes.body.success).toBe(true);
    expect(validRes.body.data.received.clientName).toBe('Next.js Web Client');

    const invalidRes = await request(app)
      .post('/api/v1/health/validate')
      .send({ clientName: 'A', subject: 'history' });

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.success).toBe(false);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(invalidRes.body.error.details)).toBe(true);
  });

  it('returns 404 JSON error for unknown routes', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
