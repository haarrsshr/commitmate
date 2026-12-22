import { Bell, Check, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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
  if (reminder.status === 'sent') return 'Sent';
  if (reminder.status === 'failed') return 'Failed';

  if (startAt && reminder.scheduledAt) {
    const diffMin = Math.round((new Date(startAt) - new Date(reminder.scheduledAt)) / 60000);
    if (diffMin <= 0) return 'At time';
    if (diffMin === 60) return '1 hr before';
    if (diffMin > 60 && diffMin % 60 === 0) return `${diffMin / 60} hr before`;
    return `${diffMin} min before`;
  }

  return 'Scheduled';
}

export function CommitmentRow({
  commitment,
  reminder = null,
  timezone,
  showDate = false,
  onSelect,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
    return undefined;
  }, [menuOpen]);

  const isCompleted = commitment.status === 'completed';
  const isOverdue =
    !isCompleted &&
    commitment.status === 'pending' &&
    (Boolean(commitment.markedOverdueAt) ||
      (Boolean(commitment.startAt) && new Date(commitment.startAt) < new Date()));

  const timeLabel = formatTime(commitment.startAt, timezone, showDate);
  const reminderLabel = !isCompleted ? getReminderText(reminder, commitment.startAt) : null;

  async function handleToggle(e) {
    e.stopPropagation();
    setBusy(true);
    try {
      await onToggleComplete(commitment);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setMenuOpen(false);
    setBusy(true);
    try {
      await onDelete(commitment._id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`animate-row-in group flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] py-3.5 transition-colors duration-150 hover:bg-[var(--surface)]/55 sm:flex-nowrap ${
        isOverdue ? 'border-l-2 border-l-[var(--danger)] pl-3' : ''
      }`}
    >
      {/* Left: Time + Checkbox + Title */}
      <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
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
              : 'border-[var(--line-strong)] bg-transparent hover:border-[var(--accent)]'
          }`}
        >
          {isCompleted && <Check className="h-3 w-3" strokeWidth={2.6} />}
        </button>

        <button
          type="button"
          onClick={() => onSelect?.(commitment)}
          className={`min-w-0 flex-1 truncate text-left text-[14px] transition-colors duration-150 hover:text-[var(--accent)] ${
            isCompleted
              ? 'text-[var(--subtle)] line-through decoration-[var(--subtle)]'
              : isOverdue
              ? 'font-medium text-[var(--danger)]'
              : 'text-[var(--ink)]'
          }`}
        >
          {commitment.title}
        </button>
      </div>

      {/* Right: Category + Reminder + More Actions */}
      <div className="flex shrink-0 items-center gap-3 pl-24 sm:gap-4 sm:pl-0">
        <span className="rounded bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] font-medium capitalize text-[var(--muted)]">
          {commitment.type}
        </span>

        <div className="flex w-28 items-center justify-end text-right">
          {isOverdue ? (
            <span className="text-[12.5px] font-medium text-[var(--danger)]">Overdue</span>
          ) : reminderLabel ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--muted)]">
              <Bell className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>{reminderLabel}</span>
            </span>
          ) : (
            <span className="text-[12.5px] text-[var(--subtle)]">&mdash;&nbsp;&mdash;</span>
          )}
        </div>

        {/* More Actions Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`More actions for ${commitment.title}`}
            className="rounded p-1 text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-1 w-40 rounded-md border border-[var(--line-strong)] bg-[var(--bg)] p-1 shadow-sm">
              {onSelect && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSelect(commitment);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface)]"
                >
                  <span>View details</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(commitment);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface)]"
              >
                <Pencil className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleComplete(commitment);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[12.5px] text-[var(--ink)] hover:bg-[var(--surface)]"
              >
                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                <span>{isCompleted ? 'Mark pending' : 'Complete'}</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[12.5px] text-[var(--danger)] hover:bg-[var(--surface)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
