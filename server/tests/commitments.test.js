import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import Commitment from '../src/models/Commitment.js';
import User from '../src/models/User.js';
import {
  commitmentIdParamSchema,
  createCommitmentSchema,
  updateCommitmentSchema,
} from '../src/validators/commitment.validator.js';

const TEST_ENV = {
  PORT: 0,
  NODE_ENV: 'test',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/commitmate_test',
  JWT_SECRET: 'test-jwt-secret-key-at-least-32-characters-long',
  JWT_EXPIRES_IN: '1d',
};

describe('Commitment validators', () => {
  it('accepts valid commitment creation payload', () => {
    const result = createCommitmentSchema.safeParse({
      body: {
        title: 'Dentist appointment',
        type: 'appointment',
        startAt: '2026-12-20T10:00:00.000Z',
      },
    });
    assert.equal(result.success, true);
    assert.equal(result.data.body.type, 'appointment');
    assert.ok(result.data.body.startAt instanceof Date);
  });

  it('rejects endAt earlier than startAt', () => {
    const result = createCommitmentSchema.safeParse({
      body: {
        title: 'Invalid range',
        startAt: '2026-12-20T12:00:00.000Z',
        endAt: '2026-12-20T10:00:00.000Z',
      },
    });
    assert.equal(result.success, false);
  });

  it('rejects empty update payload and invalid ObjectId', () => {
    assert.equal(
      updateCommitmentSchema.safeParse({
        params: { id: '507f1f77bcf86cd799439011' },
        body: {},
      }).success,
      false
    );
    assert.equal(
      commitmentIdParamSchema.safeParse({
        params: { id: 'not-an-object-id' },
      }).success,
      false
    );
  });
});

describe('Commitment API auth guard (no live DB)', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp(TEST_ENV);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('rejects unauthenticated requests to /api/commitments', async () => {
    const listRes = await fetch(`${baseUrl}/api/commitments`);
    assert.equal(listRes.status, 401);

    const createRes = await fetch(`${baseUrl}/api/commitments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({ title: 'Unauthorized task' }),
    });
    assert.equal(createRes.status, 401);
  });
});

const hasLiveMongo = Boolean(process.env.MONGODB_URI);

describe('Live MongoDB Commitment CRUD & Ownership', { skip: !hasLiveMongo }, () => {
  let server;
  let baseUrl;
  const emailA = `commitmate.ownerA.${Date.now()}@example.com`;
  const emailB = `commitmate.ownerB.${Date.now()}@example.com`;
  let cookieA = '';
  let cookieB = '';
  let createdId = '';

  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    const app = createApp(TEST_ENV);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });

    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ name: 'User A', email: emailA, password: 'Password123!' }),
    });
    cookieA = (regA.headers.get('set-cookie') || '').split(';')[0];

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ name: 'User B', email: emailB, password: 'Password123!' }),
    });
    cookieB = (regB.headers.get('set-cookie') || '').split(';')[0];
  });

  after(async () => {
    const users = await User.find({ email: { $in: [emailA, emailB] } }).select('_id');
    const userIds = users.map((u) => u._id);
    if (userIds.length > 0) {
      await Commitment.deleteMany({ userId: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDatabase();
  });

  it('creates a commitment for User A', async () => {
    const res = await fetch(`${baseUrl}/api/commitments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
        Cookie: cookieA,
      },
      body: JSON.stringify({
        title: 'Project architecture review',
        type: 'meeting',
        description: 'Review Stage 2 endpoints',
        startAt: '2026-12-20T10:30:00.000Z',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.data.commitment.title, 'Project architecture review');
    assert.equal(body.data.commitment.type, 'meeting');
    createdId = body.data.commitment._id;
  });

  it('lists only User A commitments and blocks User B access', async () => {
    const listA = await fetch(`${baseUrl}/api/commitments`, {
      headers: { Cookie: cookieA },
    });
    const bodyA = await listA.json();
    assert.equal(listA.status, 200);
    assert.equal(bodyA.data.commitments.length, 1);

    const getB = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      headers: { Cookie: cookieB },
    });
    assert.equal(getB.status, 404);

    const patchB = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
        Cookie: cookieB,
      },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(patchB.status, 404);

    const delB = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      method: 'DELETE',
      headers: {
        Origin: 'http://localhost:5173',
        Cookie: cookieB,
      },
    });
    assert.equal(delB.status, 404);
  });

  it('updates and deletes User A commitment', async () => {
    const patchRes = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
        Cookie: cookieA,
      },
      body: JSON.stringify({ status: 'completed' }),
    });
    const patchBody = await patchRes.json();
    assert.equal(patchRes.status, 200);
    assert.equal(patchBody.data.commitment.status, 'completed');

    const delRes = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      method: 'DELETE',
      headers: {
        Origin: 'http://localhost:5173',
        Cookie: cookieA,
      },
    });
    assert.equal(delRes.status, 200);

    const afterDel = await fetch(`${baseUrl}/api/commitments/${createdId}`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(afterDel.status, 404);
  });
});
