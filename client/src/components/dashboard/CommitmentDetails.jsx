import { Bell, Calendar, Check, Clock, Pencil, Trash2, X } from 'lucide-react';

function formatFullDateTime(isoString, timezone) {
  if (!isoString) return { date: 'Unscheduled', time: '—' };
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return { date: 'Unscheduled', time: '—' };

  try {
    const tz = timezone || 'Asia/Kolkata';
    return {
      date: new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: tz,
      }).format(date),
      time: new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: tz,
      }).format(date),
    };
  } catch {
    return { date: date.toDateString(), time: date.toLocaleTimeString() };
  }
}

export function CommitmentDetails({
  commitment,
  reminder,
  timezone,
  onClose,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  if (!commitment) return null;

  const isCompleted = commitment.status === 'completed';
  const { date, time } = formatFullDateTime(commitment.startAt, timezone);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#171B18]/35">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        className="flex h-full w-full max-w-md flex-col justify-between border-l border-[var(--line)] bg-[var(--bg)] p-6 shadow-sm"
      >
        <div className="space-y-6 overflow-y-auto">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
            <div>
              <span className="inline-block rounded bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] font-medium capitalize text-[var(--muted)]">
                {commitment.type}
              </span>
              <h2
                id="detail-title"
                className={`font-serif-editorial mt-2 text-2xl font-medium text-[var(--ink)] ${
                  isCompleted ? 'line-through text-[var(--subtle)]' : ''
                }`}
              >
                {commitment.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {commitment.description && (
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
                Description
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink)]">
                {commitment.description}
              </p>
            </div>
          )}

          <div className="space-y-4 border-t border-[var(--line)] pt-4 text-[13.5px]">
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-[var(--muted)]" />
              <div>
                <p className="text-[11.5px] text-[var(--muted)]">Date</p>
                <p className="font-medium text-[var(--ink)]">{date}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-[var(--muted)]" />
              <div>
                <p className="text-[11.5px] text-[var(--muted)]">Time</p>
                <p className="font-mono-time font-medium text-[var(--ink)]">{time}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 text-[var(--muted)]" />
              <div>
                <p className="text-[11.5px] text-[var(--muted)]">Reminder Schedule</p>
                <p className="font-medium capitalize text-[var(--ink)]">
                  {reminder && reminder.status !== 'cancelled'
                    ? `${new Date(reminder.scheduledAt).toLocaleString()} (${reminder.status})`
                    : 'No reminder scheduled'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 text-[12.5px]">
            <div>
              <p className="text-[var(--muted)]">Status</p>
              <p className="mt-0.5 font-medium capitalize text-[var(--ink)]">
                {commitment.status}
              </p>
            </div>
            <div>
              <p className="text-[var(--muted)]">Created via</p>
              <p className="mt-0.5 font-medium capitalize text-[var(--ink)]">
                {commitment.source || 'manual'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={() => {
              onDelete(commitment._id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-medium text-[var(--danger)] hover:bg-[var(--surface)]"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(commitment);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] px-3.5 py-2 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleComplete(commitment)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Check className="h-4 w-4" />
              <span>{isCompleted ? 'Mark pending' : 'Mark complete'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
