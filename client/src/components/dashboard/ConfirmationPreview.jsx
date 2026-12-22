import { ArrowLeft, Check, Loader2, Mail } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '../../services/api';
import { AlertBanner } from '../common/AlertBanner';

function splitIsoDateAndTime(isoString) {
  if (!isoString) return { date: '', time: '' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function getLocalTodayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ConfirmationPreview({
  initialText = '',
  initialParsed = null,
  initialDate = '',
  initialSource = 'text',
  aiNotice = '',
  userEmail,
  onBack,
  onConfirm,
}) {
  const todayStr = getLocalTodayString();
  const parsedDateTime = splitIsoDateAndTime(initialParsed?.startAt);

  const [sourceText, setSourceText] = useState(initialText);
  const [editingSource, setEditingSource] = useState(false);

  const [title, setTitle] = useState(initialParsed?.title || initialText);
  const [date, setDate] = useState(parsedDateTime.date || initialDate || todayStr);
  const [time, setTime] = useState(parsedDateTime.time || '11:00');
  const [type, setType] = useState(initialParsed?.type || 'task');
  const [reminderLead, setReminderLead] = useState(
    initialParsed?.reminderMinutes !== undefined && initialParsed?.reminderMinutes !== null
      ? String(initialParsed.reminderMinutes)
      : '30'
  );
  const [notes, setNotes] = useState(initialParsed?.description || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submitCommitment(withReminder) {
    setError('');
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    let startAt = null;
    if (date) {
      const timePart = time || '09:00';
      const parsed = new Date(`${date}T${timePart}:00`);
      if (!Number.isNaN(parsed.getTime())) {
        startAt = parsed.toISOString();
      }
    }

    const resolvedReminderMinutes =
      !withReminder || reminderLead === 'none' ? null : Number(reminderLead);

    setSaving(true);
    try {
      await onConfirm({
        title: title.trim(),
        description: notes.trim(),
        type,
        startAt,
        source: initialText ? initialSource : 'manual',
        originalLanguage: initialParsed?.originalLanguage || 'unknown',
        reminderMinutes: Number.isNaN(resolvedReminderMinutes) ? null : resolvedReminderMinutes,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save commitment.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Today</span>
        </button>
        <span className="font-mono-time text-[12px] text-[var(--muted)]">
          Step 2 of 2 &middot; Review &amp; confirm
        </span>
      </div>

      {/* Source Prompt */}
      {sourceText && (
        <div className="rounded-[5px] border border-[var(--line)] bg-[var(--surface)]/60 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                You entered
              </span>
              {initialParsed?.originalLanguage && initialParsed.originalLanguage !== 'unknown' && (
                <span className="rounded-[3px] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium capitalize text-[var(--ink)]">
                  {initialParsed.originalLanguage}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditingSource((prev) => !prev)}
              className="text-[12px] font-medium text-[var(--accent)] hover:underline"
            >
              {editingSource ? 'Done' : 'Edit text'}
            </button>
          </div>
          {editingSource ? (
            <input
              type="text"
              value={sourceText}
              onChange={(e) => {
                setSourceText(e.target.value);
                setTitle(e.target.value);
              }}
              className="mt-2 w-full rounded-[4px] border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          ) : (
            <p className="mt-1.5 text-[14px] text-[var(--ink)]">&ldquo;{sourceText}&rdquo;</p>
          )}
          {initialParsed?.assistantReply && (
            <p className="mt-2 text-[12.5px] text-[var(--muted)]">{initialParsed.assistantReply}</p>
          )}
        </div>
      )}

      {aiNotice && <AlertBanner variant="info" message={aiNotice} />}

      {/* Structured Review Form */}
      <div className="rounded-[6px] border border-[var(--line)] bg-[var(--surface)]/30 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h1 className="font-serif-editorial text-[22px] font-medium text-[var(--ink)]">
              Review commitment details
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              Verify the title, schedule, and category before saving.
            </p>
          </div>
          <span className="rounded-[3px] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-medium capitalize text-[var(--muted)]">
            {type}
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <AlertBanner variant="error" message={error} />

          <div>
            <label htmlFor="confirm-title" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
              Title
            </label>
            <input
              id="confirm-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              disabled={saving}
              placeholder="What do you need to do?"
              className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="confirm-date" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Date
              </label>
              <input
                id="confirm-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={saving}
                className="font-mono-time w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[13.5px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="confirm-time" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Time
              </label>
              <input
                id="confirm-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                disabled={saving}
                className="font-mono-time w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[13.5px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="confirm-category" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Category
              </label>
              <select
                id="confirm-category"
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={saving}
                className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="task">Task</option>
                <option value="meeting">Meeting</option>
                <option value="appointment">Appointment</option>
                <option value="event">Event</option>
              </select>
            </div>

            <div>
              <label htmlFor="confirm-reminder" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Email reminder
              </label>
              <select
                id="confirm-reminder"
                value={reminderLead}
                onChange={(e) => setReminderLead(e.target.value)}
                disabled={saving}
                className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
                <option value="0">At time of commitment</option>
                <option value="none">No reminder</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-notes" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
              Notes (optional)
            </label>
            <textarea
              id="confirm-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              disabled={saving}
              placeholder="Location, agenda, or context..."
              className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* Delivery Notice */}
          <div className="flex items-center gap-2.5 rounded-[5px] border border-[var(--line)] bg-[var(--surface)]/60 px-3.5 py-2.5 text-[12.5px] text-[var(--muted)]">
            <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span>
              Reminder will be sent from CommitMate to{' '}
              <strong className="font-medium text-[var(--ink)]">{userEmail}</strong>
              {reminderLead === 'none' ? ' (disabled for this item).' : '.'}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
          <button
            type="button"
            onClick={onBack}
            disabled={saving}
            className="text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Discard
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => submitCommitment(false)}
              disabled={saving}
              className="rounded-[4px] border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface)] disabled:opacity-60"
            >
              Save without reminder
            </button>
            <button
              type="button"
              onClick={() => submitCommitment(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>Confirm &amp; schedule</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
