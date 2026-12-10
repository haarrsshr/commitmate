import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { parseAudioWithGemini } from '../src/services/audio/speech.service.js';
import { parseAudioSchema } from '../src/validators/audio.validator.js';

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

describe('Audio validator & Gemini speech service', () => {
  it('validates audio payload', () => {
    assert.equal(
      parseAudioSchema.safeParse({
        body: {
          audioBase64: 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////',
          mimeType: 'audio/webm',
        },
      }).success,
      true
    );
    assert.equal(
      parseAudioSchema.safeParse({
        body: { audioBase64: 'short', mimeType: 'audio/webm' },
      }).success,
      false
    );
  });

  it('throws 503 when GEMINI_API_KEY is missing', async () => {
    await assert.rejects(
      () =>
        parseAudioWithGemini({
          audioBase64: 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////',
          mimeType: 'audio/webm',
          env: { ...TEST_ENV, GEMINI_API_KEY: '' },
        }),
      (err) => err.statusCode === 503
    );
  });

  it('rejects unsupported MIME types with 400', async () => {
    await assert.rejects(
      () =>
        parseAudioWithGemini({
          audioBase64: 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////',
          mimeType: 'video/avi',
          env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
        }),
      (err) => err.statusCode === 400
    );
  });

  it('transcribes and extracts commitment from mocked Gemini audio response', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    transcript: 'Kal subah 9 baje doctor appointment hai',
                    title: 'Doctor appointment',
                    description: '',
                    type: 'appointment',
                    startAt: '2026-12-15T09:00:00+05:30',
                    endAt: null,
                    originalLanguage: 'hinglish',
                    reminderMinutes: 30,
                    assistantReply: 'Doctor appointment scheduled for tomorrow at 9:00 AM.',
                    needsClarification: false,
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const parsed = await parseAudioWithGemini({
      audioBase64: 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////',
      mimeType: 'audio/webm;codecs=opus',
      env: { ...TEST_ENV, GEMINI_API_KEY: 'fake-key' },
      fetchImpl: mockFetch,
    });

    assert.equal(parsed.transcript, 'Kal subah 9 baje doctor appointment hai');
    assert.equal(parsed.type, 'appointment');
    assert.equal(parsed.originalLanguage, 'hinglish');
  });
});

describe('Audio endpoint auth guard', () => {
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

  it('rejects unauthenticated POST /api/audio/parse with 401', async () => {
    const res = await fetch(`${baseUrl}/api/audio/parse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        audioBase64: 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////',
        mimeType: 'audio/webm',
      }),
    });
    assert.equal(res.status, 401);
  });
});
