import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { validateEnv } from '../src/config/env.js';
import Commitment from '../src/models/Commitment.js';
import Conversation from '../src/models/Conversation.js';
import Reminder from '../src/models/Reminder.js';
import User from '../src/models/User.js';
import { AUTH_COOKIE_NAME } from '../src/utils/jwt.js';
import { loginSchema, registerSchema } from '../src/validators/auth.validator.js';

const TEST_ENV = {
  PORT: 0,
  NODE_ENV: 'test',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/commitmate_test',
  JWT_SECRET: 'test-jwt-secret-key-at-least-32-characters-long',
  JWT_EXPIRES_IN: '1d',
};

describe('Environment validation', () => {
  it('fails with a clear message when required variables are missing', () => {
    assert.throws(
      () => validateEnv({ NODE_ENV: 'development' }),
      /Invalid or missing environment configuration/
    );
  });

  it('parses valid environment configuration with defaults', () => {
    const parsed = validateEnv({
      MONGODB_URI: 'mongodb+srv://example.mongodb.net/commitmate',
      JWT_SECRET: 'super-secret-jwt-key-123456',
    });
    assert.equal(parsed.PORT, 5000);
    assert.equal(parsed.CLIENT_URL, 'http://localhost:5173');
    assert.equal(parsed.JWT_EXPIRES_IN, '1d');
  });
});

describe('Mongoose schemas and indexes', () => {
  it('defines User schema with safe defaults and hidden passwordHash', () => {
    assert.equal(User.schema.path('passwordHash').options.select, false);
    assert.equal(User.schema.path('timezone').options.default, 'Asia/Kolkata');
    assert.deepEqual(User.schema.path('preferredLanguage').enumValues, [
      'english',
      'hindi',
      'hinglish',
    ]);
  });

  it('defines Commitment schema with expected enums and compound indexes', () => {
    assert.deepEqual(Commitment.schema.path('type').enumValues, [
      'task',
      'meeting',
      'appointment',
      'event',
    ]);
    assert.deepEqual(Commitment.schema.path('status').enumValues, [
      'pending',
      'completed',
      'cancelled',
    ]);
    assert.deepEqual(Commitment.schema.path('source').enumValues, [
      'manual',
      'text',
      'voice',
    ]);
    const indexes = Commitment.schema.indexes();
    assert.ok(
      indexes.some(([fields]) => fields.userId === 1 && fields.status === 1 && fields.startAt === 1)
    );
  });

  it('defines Reminder schema with email channel and scheduling status', () => {
    assert.deepEqual(Reminder.schema.path('channel').enumValues, ['email']);
    assert.deepEqual(Reminder.schema.path('status').enumValues, [
      'scheduled',
      'processing',
      'sent',
      'failed',
      'cancelled',
    ]);
  });

  it('defines Conversation schema with TTL index on expiresAt', () => {
    const indexes = Conversation.schema.indexes();
    const ttlIndex = indexes.find(([fields]) => fields.expiresAt === 1);
    assert.ok(ttlIndex, 'Expected TTL index on expiresAt');
    assert.equal(ttlIndex[1].expireAfterSeconds, 0);
  });
});

describe('Auth validators', () => {
  it('normalizes email and accepts valid registration payload', () => {
    const result = registerSchema.safeParse({
      body: {
        name: '  Aarav Sharma  ',
        email: '  Aarav.Sharma@Example.COM ',
        password: 'StrongPassword123',
      },
    });
    assert.equal(result.success, true);
    assert.equal(result.data.body.name, 'Aarav Sharma');
    assert.equal(result.data.body.email, 'aarav.sharma@example.com');
  });

  it('rejects passwords exceeding bcrypt 72-byte limit', () => {
    const longPassword = 'a'.repeat(73);
    const result = registerSchema.safeParse({
      body: {
        name: 'Test User',
        email: 'test@example.com',
        password: longPassword,
      },
    });
    assert.equal(result.success, false);
  });

  it('rejects invalid login email format', () => {
    const result = loginSchema.safeParse({
      body: {
        email: 'not-an-email',
        password: 'password123',
      },
    });
    assert.equal(result.success, false);
  });
});

describe('HTTP API endpoints (unit / no live DB required)', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp(TEST_ENV);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns success', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(body, {
      status: 'success',
      message: 'CommitMate API is running',
    });
  });

  it('GET /api/auth/me rejects unauthenticated requests', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.status, 'error');
  });

  it('POST /api/auth/register rejects invalid payload with 400', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', password: '123' }),
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.status, 'error');
  });

  it('rejects state-changing requests from untrusted Origin', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ email: 'user@example.com', password: 'Password123' }),
    });
    assert.equal(res.status, 403);
  });

  it('POST /api/auth/logout clears the authentication cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173' },
    });
    const body = await res.json();
    const setCookie = res.headers.get('set-cookie') || '';
    assert.equal(res.status, 200);
    assert.equal(body.status, 'success');
    assert.ok(setCookie.includes(`${AUTH_COOKIE_NAME}=;`));
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.status, 'error');
  });
});

const hasLiveMongo = Boolean(process.env.MONGODB_URI);

describe('Live MongoDB Auth Integration', { skip: !hasLiveMongo }, () => {
  let server;
  let baseUrl;
  const testEmail = `commitmate.test.${Date.now()}@example.com`;
  const testPassword = 'SecureTestPassword123!';
  let sessionCookie = '';

  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    const app = createApp(TEST_ENV);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await User.deleteOne({ email: testEmail });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('registers a user, hashes password, and sets HTTP-only cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        name: 'Integration Test User',
        email: testEmail,
        password: testPassword,
      }),
    });
    const body = await res.json();
    const setCookie = res.headers.get('set-cookie') || '';

    assert.equal(res.status, 201);
    assert.equal(body.status, 'success');
    assert.equal(body.data.user.email, testEmail);
    assert.equal(body.data.user.passwordHash, undefined);
    assert.ok(setCookie.includes(`${AUTH_COOKIE_NAME}=`));
    assert.ok(setCookie.toLowerCase().includes('httponly'));

    const storedUser = await User.findOne({ email: testEmail }).select('+passwordHash');
    assert.ok(storedUser);
    assert.notEqual(storedUser.passwordHash, testPassword);
    assert.equal(await bcrypt.compare(testPassword, storedUser.passwordHash), true);
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: testEmail,
        password: testPassword,
      }),
    });
    assert.equal(res.status, 409);
  });

  it('rejects login with incorrect credentials', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword123',
      }),
    });
    assert.equal(res.status, 401);
  });

  it('logs in with correct credentials and restores session via /api/auth/me', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    sessionCookie = setCookie.split(';')[0];

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: sessionCookie },
    });
    const meBody = await meRes.json();
    assert.equal(meRes.status, 200);
    assert.equal(meBody.data.user.email, testEmail);
    assert.equal(meBody.data.user.passwordHash, undefined);
  });
});
