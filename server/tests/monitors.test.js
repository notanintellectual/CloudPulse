import { describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import CheckLog from '../src/models/CheckLog.js';
import Incident from '../src/models/Incident.js';

async function registerUser(email) {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test User',
    email,
    password: 'StrongPassword123!',
  });
  return { token: res.body.data.token, user: res.body.data.user };
}

describe('Monitors CRUD & Isolation API', () => {
  it('validates URL protocol and threshold bounds', async () => {
    const { token } = await registerUser('val@cloudpulse.dev');
    const res = await request(app)
      .post('/api/monitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Bad Monitor', url: 'ftp://example.com', failureThreshold: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('isolates monitors across users and returns 404 on cross-user access', async () => {
    const userA = await registerUser('a@cloudpulse.dev');
    const userB = await registerUser('b@cloudpulse.dev');

    const created = await request(app)
      .post('/api/monitors')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ name: 'User A Service', url: 'http://localhost:5000/api/simulator/target' });

    expect(created.status).toBe(201);
    const monitorId = created.body.data._id;

    const listB = await request(app)
      .get('/api/monitors')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data).toHaveLength(0);

    const readB = await request(app)
      .get(`/api/monitors/${monitorId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(readB.status).toBe(404);

    const patchB = await request(app)
      .patch(`/api/monitors/${monitorId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ name: 'Hijacked' });
    expect(patchB.status).toBe(404);

    const deleteB = await request(app)
      .delete(`/api/monitors/${monitorId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(deleteB.status).toBe(404);
  });

  it('returns 400 on malformed ObjectId', async () => {
    const { token } = await registerUser('id@cloudpulse.dev');
    const res = await request(app)
      .get('/api/monitors/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  it('cascade-deletes CheckLogs and Incidents when deleting a monitor', async () => {
    const { token, user } = await registerUser('cascade@cloudpulse.dev');
    const created = await request(app)
      .post('/api/monitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Cascade Service', url: 'http://localhost:5000/api/simulator/target' });

    const monitorId = created.body.data._id;
    await CheckLog.create({
      monitorId,
      statusCode: 500,
      latencyMs: 120,
      isSuccess: false,
      errorMessage: 'Expected HTTP 200, got 500',
    });
    await Incident.create({
      monitorId,
      userId: user.id,
      status: 'OPEN',
      triggerError: 'Expected HTTP 200, got 500',
    });

    const del = await request(app)
      .delete(`/api/monitors/${monitorId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(del.status).toBe(200);
    expect(await CheckLog.countDocuments({ monitorId })).toBe(0);
    expect(await Incident.countDocuments({ monitorId })).toBe(0);
  });
});
