import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { createAiController } from '../src/controllers/ai.controller.js';
import Conversation from '../src/models/Conversation.js';
import User from '../src/models/User.js';
import { parseCommitmentWithGemini } from '../src/services/ai/gemini.service.js';
import { parseTextSchema } from '../src/validators/ai.validator.js';

const TEST_ENV = {
  PORT: 0,
  NODE_ENV: 'test',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/commitmate_test',
  JWT_SECRET: 'test-jwt-secret-key-at-least-32-characters-long',
  JWT_EXPIRES_IN: '1d',
  GEMINI_API_KEY: '',
  GEMINI_MODEL: 'gemini-2.5-flash',
};

describe('AI parser validator & service', () => {
  it('validates natural-language text input', () => {
    assert.equal(
      parseTextSchema.safeParse({
        body: { text: 'Kal shaam 6 baje bijli ka bill bharna hai' },
      }).success,
      true
    );
    assert.equal(parseTextSchema.safeParse({ body: { text: 'a' } }).success, false);
  });

  it('throws 503 when GEMINI_API_KEY is missing', async () => {
    await assert.rejects(
      () =>
        parseCommitmentWithGemini({
          text: 'Meeting tomorrow at 11 AM',
          env: { ...TEST_ENV, GEMINI_API_KEY: '' },
        }),
      (err) => err.statusCode === 503
    );
  });

  it('parses structured Hinglish commitment from mocked Gemini response', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: 'Pay electricity bill',
                    description: '',
                    type: 'task',
                    startAt: '2026-12-15T18:00:00+05:30',
                    endAt: null,
                    originalLanguage: 'hinglish',
                    reminderMinutes: 30,
                    assistantReply: 'Got it—electricity bill tomorrow at 6:00 PM.',
                    needsClarification: false,
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const parsed = await parseCommitmentWithGemini({
      text: 'Kal shaam 6 baje bijli ka bill bharna hai',
      timezone: 'Asia/Kolkata',
      env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
      fetchImpl: mockFetch,
    });

    assert.equal(parsed.title, 'Pay electricity bill');
    assert.equal(parsed.originalLanguage, 'hinglish');
    assert.equal(parsed.type, 'task');
  });

  it('rejects malformed JSON from Gemini with 502', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{not-valid-json' }] } }],
      }),
    });

    await assert.rejects(
      () =>
        parseCommitmentWithGemini({
          text: 'Call doctor tomorrow',
          env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
          fetchImpl: mockFetch,
        }),
      (err) => err.statusCode === 502 && /invalid JSON/i.test(err.message)
    );
  });

  it('rejects Gemini output that violates Zod commitment schema', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: '',
                    type: 'invalid_category',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    await assert.rejects(
      () =>
        parseCommitmentWithGemini({
          text: 'Invalid output test',
          env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
          fetchImpl: mockFetch,
        }),
      (err) => err.statusCode === 502 && /schema/i.test(err.message)
    );
  });

  it('passes reference timestamp and user timezone for relative date resolution', async () => {
    let capturedBody = null;
    const mockFetch = async (_url, options) => {
      capturedBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      title: 'Team sync',
                      description: '',
                      type: 'meeting',
                      startAt: '2026-12-18T15:00:00+05:30',
                      endAt: null,
                      originalLanguage: 'english',
                      reminderMinutes: 30,
                      assistantReply: 'Scheduled Team sync for next Friday at 3:00 PM.',
                      needsClarification: false,
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    };

    const refNow = new Date('2026-12-15T07:00:00.000Z');
    const parsed = await parseCommitmentWithGemini({
      text: 'Team sync next Friday at 3pm',
      timezone: 'Asia/Kolkata',
      now: refNow,
      env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
      fetchImpl: mockFetch,
    });

    const systemPrompt = capturedBody.systemInstruction.parts[0].text;
    assert.ok(systemPrompt.includes('2026-12-15T07:00:00.000Z'));
    assert.ok(systemPrompt.includes('Asia/Kolkata'));
    assert.equal(parsed.startAt, '2026-12-18T15:00:00+05:30');
  });
});

describe('AI endpoint auth guard', () => {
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

  it('rejects unauthenticated POST /api/ai/parse with 401', async () => {
    const res = await fetch(`${baseUrl}/api/ai/parse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({ text: 'Call mom at 5pm' }),
    });
    assert.equal(res.status, 401);
  });
});

const hasLiveMongo = Boolean(process.env.MONGODB_URI);

describe('Live MongoDB Conversation persistence on AI parse', { skip: !hasLiveMongo }, () => {
  const email = `commitmate.ai.${Date.now()}@example.com`;
  let user = null;

  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    user = await User.create({
      name: 'AI Test User',
      email,
      passwordHash: 'hashed-placeholder',
    });
  });

  after(async () => {
    if (user) {
      await Conversation.deleteMany({ userId: user._id });
      await User.deleteOne({ _id: user._id });
    }
    await disconnectDatabase();
  });

  it('persists conversation history and pendingCommitment in MongoDB', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: 'Meeting with Rahul',
                    description: '',
                    type: 'meeting',
                    startAt: '2026-12-15T11:00:00+05:30',
                    endAt: null,
                    originalLanguage: 'english',
                    reminderMinutes: 60,
                    assistantReply: 'Scheduled meeting with Rahul for tomorrow at 11:00 AM.',
                    needsClarification: false,
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const controller = createAiController(
      { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
      { fetchImpl: mockFetch }
    );

    let statusCode = null;
    let jsonPayload = null;
    const req = {
      user,
      body: { text: 'Meeting with Rahul tomorrow at 11 AM' },
    };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonPayload = data;
        return this;
      },
    };

    await controller.parseText(req, res, (err) => {
      throw err;
    });

    assert.equal(statusCode, 200);
    assert.equal(jsonPayload.data.parsed.title, 'Meeting with Rahul');

    const saved = await Conversation.findById(jsonPayload.data.conversationId);
    assert.ok(saved);
    assert.equal(saved.messages.length, 2);
    assert.equal(saved.pendingCommitment.type, 'meeting');
  });
});
