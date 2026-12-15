import { Bell, Check, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

function formatTime(isoString, timezone, includeDate = false) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  try {
    const tz = timezone || 'Asia/Kolkata';
    if (includeDate) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: tz,
      }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

function getReminderText(reminder, startAt) {
  if (!reminder || reminder.status === 'cancelled') return null;
  if (reminder.status === 'sent') return { type: 'sent', label: 'Sent' };
  if (reminder.status === 'failed') return { type: 'overdue', label: 'Failed' };

  if (startAt && reminder.scheduledAt) {
    const diffMin = Math.round((new Date(startAt) - new Date(reminder.scheduledAt)) / 60000);
    if (diffMin <= 0) return { type: 'reminder', label: 'At time' };
    if (diffMin === 60) return { type: 'reminder', label: '1 hr before' };
    if (diffMin > 60 && diffMin % 60 === 0) {
      return { type: 'reminder', label: `${diffMin / 60} hr before` };
    }
    return { type: 'reminder', label: `${diffMin} min before` };
  }

  return { type: 'reminder', label: 'Scheduled' };
}

export function CommitmentRow({
  commitment,
  reminder = null,
  timezone,
  showDate = false,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  const [busy, setBusy] = useState(false);
  const isCompleted = commitment.status === 'completed';

  const now = new Date();
  const isOverdue =
    !isCompleted &&
    commitment.status === 'pending' &&
    Boolean(commitment.startAt) &&
    new Date(commitment.startAt) < now;

  const timeLabel = formatTime(commitment.startAt, timezone, showDate);
  const reminderInfo = !isCompleted ? getReminderText(reminder, commitment.startAt) : null;

  async function handleToggle() {
    setBusy(true);
    try {
      await onToggleComplete(commitment);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await onDelete(commitment._id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-row-in group flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] py-3.5 transition-colors duration-150 hover:bg-[var(--surface)]/30 sm:flex-nowrap">
      {/* Left: Time + Checkbox + Title */}
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="font-mono-time w-20 shrink-0 text-[12.5px] text-[var(--muted)] sm:w-24">
          {timeLabel}
        </span>

        <button
          type="button"
          disabled={busy}
          onClick={handleToggle}
          aria-label={isCompleted ? 'Mark as pending' : 'Mark as completed'}
          className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all duration-150 disabled:opacity-50 ${
            isCompleted
              ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
              : 'border-[#BFB4A1] bg-transparent hover:border-[var(--accent)]'
          }`}
        >
          {isCompleted && <Check className="h-3 w-3" strokeWidth={2.6} />}
        </button>

        <span
          className={`truncate text-[14.5px] transition-all duration-200 ${
            isCompleted
              ? 'text-[var(--muted)] line-through decoration-[var(--muted)]/70'
              : 'text-[var(--ink)]'
          }`}
        >
          {commitment.title}
        </span>
      </div>

      {/* Right: Category + Status/Reminder + Hover Actions */}
      <div className="flex shrink-0 items-center gap-4 pl-24 sm:pl-0">
        <span className="rounded-[3px] bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] capitalize text-[var(--muted)]">
          {commitment.type}
        </span>

        <div className="flex w-28 items-center justify-end text-right">
          {isOverdue ? (
            <span className="border-l-2 border-[var(--accent)] pl-2 text-[12.5px] font-medium text-[var(--accent)]">
              Overdue
            </span>
          ) : reminderInfo ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)]">
              <Bell className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>{reminderInfo.label}</span>
            </span>
          ) : (
            <span className="text-[12.5px] text-[var(--muted)]/60">&mdash;</span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(commitment)}
            aria-label={`Edit ${commitment.title}`}
            className="rounded-[3px] p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            aria-label={`Delete ${commitment.title}`}
            className="rounded-[3px] p-1 text-[var(--muted)] hover:text-[var(--accent)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
