import Commitment from '../../models/Commitment.js';
import Reminder from '../../models/Reminder.js';
import User from '../../models/User.js';
import { isGmailConfigured, sendReminderEmail } from '../gmail/gmail.service.js';

const MAX_ATTEMPTS = 3;

export async function cancelRemindersForCommitment({ userId, commitmentId }) {
  await Reminder.updateMany(
    { userId, commitmentId, status: 'scheduled' },
    { $set: { status: 'cancelled' } }
  );
}

export async function scheduleReminderForCommitment({
  user,
  commitment,
  reminderMinutes,
}) {
  await cancelRemindersForCommitment({
    userId: user._id,
    commitmentId: commitment._id,
  });

  if (
    reminderMinutes === null ||
    !commitment.startAt ||
    commitment.status !== 'pending' ||
    user.preferences?.emailReminders === false
  ) {
    return null;
  }

  const leadMinutes =
    typeof reminderMinutes === 'number'
      ? reminderMinutes
      : user.preferences?.defaultReminderMinutes ?? 30;

  const scheduledAt = new Date(commitment.startAt.getTime() - leadMinutes * 60 * 1000);

  return Reminder.create({
    userId: user._id,
    commitmentId: commitment._id,
    scheduledAt,
    channel: 'email',
    status: 'scheduled',
  });
}

export async function processDueReminders({
  env,
  fetchImpl = fetch,
  maxBatch = 10,
} = {}) {
  const results = { processed: 0, sent: 0, failed: 0, skipped: 0 };

  if (!isGmailConfigured(env)) {
    return results;
  }

  for (let i = 0; i < maxBatch; i += 1) {
    const now = new Date();
    const reminder = await Reminder.findOneAndUpdate(
      { status: 'scheduled', scheduledAt: { $lte: now } },
      { $set: { status: 'processing', lockedAt: now }, $inc: { attempts: 1 } },
      { sort: { scheduledAt: 1 }, new: true }
    );

    if (!reminder) {
      break;
    }

    results.processed += 1;

    try {
      const [user, commitment] = await Promise.all([
        User.findById(reminder.userId),
        Commitment.findById(reminder.commitmentId),
      ]);

      if (
        !user ||
        !user.isActive ||
        !commitment ||
        commitment.status !== 'pending' ||
        user.preferences?.emailReminders === false
      ) {
        reminder.status = 'cancelled';
        reminder.lockedAt = null;
        await reminder.save();
        results.skipped += 1;
        continue;
      }

      await sendReminderEmail({
        to: user.email,
        commitment,
        user,
        env,
        fetchImpl,
      });

      reminder.status = 'sent';
      reminder.sentAt = new Date();
      reminder.lockedAt = null;
      reminder.lastError = null;
      await reminder.save();
      results.sent += 1;
    } catch (error) {
      reminder.status = reminder.attempts >= MAX_ATTEMPTS ? 'failed' : 'scheduled';
      reminder.lockedAt = null;
      reminder.lastError = error.message || 'Reminder delivery failed';
      await reminder.save();
      results.failed += 1;
    }
  }

  return results;
}

export function startReminderWorker({ env, intervalMs = 60_000 }) {
  let running = false;

  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await processDueReminders({ env });
    } catch (error) {
      console.error('Reminder worker tick error:', error.message);
    } finally {
      running = false;
    }
  }, intervalMs);

  return () => clearInterval(timer);
}
