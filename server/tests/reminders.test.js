import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import Commitment from '../src/models/Commitment.js';
import Reminder from '../src/models/Reminder.js';
import User from '../src/models/User.js';
import {
  cancelRemindersForCommitment,
  processDueReminders,
  scheduleReminderForCommitment,
} from '../src/services/reminders/scheduler.service.js';

const TEST_ENV = {
  PORT: 0,
  NODE_ENV: 'test',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/commitmate_test',
  JWT_SECRET: 'test-jwt-secret-key-at-least-32-characters-long',
  JWT_EXPIRES_IN: '1d',
  GMAIL_CLIENT_ID: 'fake-client-id',
  GMAIL_CLIENT_SECRET: 'fake-client-secret',
  GMAIL_REFRESH_TOKEN: 'fake-refresh-token',
  GMAIL_SENDER_EMAIL: 'commitmate@example.com',
};

describe('Reminder endpoint auth guard', () => {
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

  it('rejects unauthenticated GET /api/reminders with 401', async () => {
    const res = await fetch(`${baseUrl}/api/reminders`);
    assert.equal(res.status, 401);
  });
});

const hasLiveMongo = Boolean(process.env.MONGODB_URI);

describe('Live MongoDB Reminder Scheduling & Gmail Worker', { skip: !hasLiveMongo }, () => {
  const email = `commitmate.rem.${Date.now()}@example.com`;
  let user = null;
  let commitment = null;

  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
    user = await User.create({
      name: 'Reminder User',
      email,
      passwordHash: 'hashed-placeholder',
    });
    commitment = await Commitment.create({
      userId: user._id,
      title: 'Team standup',
      type: 'meeting',
      status: 'pending',
      startAt: new Date(Date.now() - 60_000), // already due for worker test
    });
  });

  after(async () => {
    if (user) {
      await Reminder.deleteMany({ userId: user._id });
      await Commitment.deleteMany({ userId: user._id });
      await User.deleteOne({ _id: user._id });
    }
    await disconnectDatabase();
  });

  it('schedules, sends via mocked Gmail API, and marks reminder sent', async () => {
    const reminder = await scheduleReminderForCommitment({
      user,
      commitment,
      reminderMinutes: 0,
    });
    assert.ok(reminder);
    assert.equal(reminder.status, 'scheduled');

    const mockFetch = async (url) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return {
          ok: true,
          json: async () => ({ access_token: 'mock-access-token' }),
        };
      }
      return {
        ok: true,
        json: async () => ({ id: 'gmail-msg-123' }),
      };
    };

    const result = await processDueReminders({ env: TEST_ENV, fetchImpl: mockFetch });
    assert.ok(result.sent >= 1);

    const updated = await Reminder.findById(reminder._id);
    assert.equal(updated.status, 'sent');
    assert.ok(updated.sentAt);
  });

  it('cancels scheduled reminders when commitment is completed/cancelled', async () => {
    const futureCommitment = await Commitment.create({
      userId: user._id,
      title: 'Future appointment',
      type: 'appointment',
      status: 'pending',
      startAt: new Date(Date.now() + 3_600_000),
    });

    const reminder = await scheduleReminderForCommitment({
      user,
      commitment: futureCommitment,
      reminderMinutes: 30,
    });
    assert.equal(reminder.status, 'scheduled');

    await cancelRemindersForCommitment({
      userId: user._id,
      commitmentId: futureCommitment._id,
    });

    const cancelled = await Reminder.findById(reminder._id);
    assert.equal(cancelled.status, 'cancelled');
  });
});
