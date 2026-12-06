import { Bell, Check, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

const CATEGORY_STYLES = {
  meeting: 'bg-[#EEF0FA] text-[#5558C9]',
  task: 'bg-[#F3F3F1] text-[#5C5C5C]',
  appointment: 'bg-[#F3F3F1] text-[#5C5C5C]',
  event: 'bg-[#F3F3F1] text-[#5C5C5C]',
};

function formatTimeOrDate(isoString, timezone, showDate = false) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;

  try {
    if (showDate) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: timezone || 'Asia/Kolkata',
      }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}

function getReminderBadge(reminder, startAt, isOverdue, timezone) {
  if (!reminder || reminder.status === 'cancelled') return null;

  if (reminder.status === 'sent') {
    return {
      label: 'Email sent',
      className: 'bg-[#F1F7F2] text-[#3B7A57]',
    };
  }

  if (reminder.status === 'failed') {
    return {
      label: 'Email failed',
      className: 'bg-[#FEF2F2] text-[#C94A4A]',
    };
  }

  if (isOverdue) {
    return {
      label: 'Reminder pending',
      className: 'bg-[#FDF3E7] text-[#B4691E]',
    };
  }

  if (startAt && reminder.scheduledAt) {
    const diffMin = Math.round((new Date(startAt) - new Date(reminder.scheduledAt)) / 60000);
    if (diffMin <= 0) {
      const exactTime = formatTimeOrDate(reminder.scheduledAt, timezone, false);
      return {
        label: exactTime ? `Email at ${exactTime}` : 'Email at time',
        className: 'border border-[#EAEAEA] bg-[#FAFAF8] text-[#6B6B6B]',
      };
    }
    if (diffMin >= 60 && diffMin % 60 === 0) {
      return {
        label: `Email ${diffMin / 60}h before`,
        className: 'border border-[#EAEAEA] bg-[#FAFAF8] text-[#6B6B6B]',
      };
    }
    return {
      label: `Email ${diffMin}m before`,
      className: 'border border-[#EAEAEA] bg-[#FAFAF8] text-[#6B6B6B]',
    };
  }

  return {
    label: 'Email scheduled',
    className: 'border border-[#EAEAEA] bg-[#FAFAF8] text-[#6B6B6B]',
  };
}

export function CommitmentRow({
  commitment,
  reminder = null,
  timezone,
  isOverdue = false,
  showDate = false,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  const [busy, setBusy] = useState(false);
  const isCompleted = commitment.status === 'completed';
  const formattedTime = formatTimeOrDate(commitment.startAt, timezone, showDate || isOverdue);
  const reminderBadge = !isCompleted
    ? getReminderBadge(reminder, commitment.startAt, isOverdue, timezone)
    : null;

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
    <div
      className={`group flex items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-colors ${
        isCompleted
          ? 'border-[#D9EAD7] bg-[#F1F7F2]'
          : 'border-[#EAEAEA] bg-[#FFFFFF] hover:border-[#D8D8D4]'
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={handleToggle}
          aria-label={isCompleted ? 'Mark as pending' : 'Mark as completed'}
          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
            isCompleted
              ? 'border-[#3B7A57] bg-[#3B7A57] text-white'
              : 'border-[#C9C9C5] bg-white hover:border-[#5558C9]'
          }`}
        >
          {isCompleted && <Check className="h-3 w-3" strokeWidth={2.5} />}
        </button>

        <div className="min-w-0">
          <p
            className={`truncate text-[14px] font-medium ${
              isCompleted ? 'text-[#4B6B56] line-through' : 'text-[#242424]'
            }`}
          >
            {commitment.title}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]">
            {formattedTime && (
              <>
                <span
                  className={`font-mono-meta font-medium ${
                    isOverdue && !isCompleted ? 'text-[#C94A4A]' : 'text-[#6B6B6B]'
                  }`}
                >
                  {formattedTime}
                </span>
                <span className="text-[#CCCCCC]">&middot;</span>
              </>
            )}

            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium capitalize ${
                CATEGORY_STYLES[commitment.type] || CATEGORY_STYLES.task
              }`}
            >
              {commitment.type}
            </span>

            {commitment.description && (
              <>
                <span className="text-[#CCCCCC]">&middot;</span>
                <span className="truncate max-w-[240px] text-[#737373]">
                  {commitment.description}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {reminderBadge && (
          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium sm:inline-flex ${reminderBadge.className}`}
          >
            <Bell className="h-3 w-3" />
            <span>{reminderBadge.label}</span>
          </span>
        )}

        <div className="flex items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(commitment)}
            aria-label={`Edit ${commitment.title}`}
            className="rounded-md p-1.5 text-[#737373] hover:bg-[#FAFAF8] hover:text-[#242424]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            aria-label={`Delete ${commitment.title}`}
            className="rounded-md p-1.5 text-[#737373] hover:bg-[#FEF2F2] hover:text-[#C94A4A]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
