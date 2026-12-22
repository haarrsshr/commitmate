import { Check, Clock, Loader2, Mail, X } from 'lucide-react';
import { useState } from 'react';

function formatWhen(isoString, timezone) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function ReminderPopupModal({
  popup,
  userEmail,
  timezone,
  onDismissSent,
  onConfirmComplete,
  onMarkOverdue,
}) {
  const [busy, setBusy] = useState(false);

  if (!popup || !popup.commitment) return null;

  const { mode, reminder, commitment } = popup;
  const whenStr = formatWhen(commitment.startAt, timezone);

  async function handleAction(fn) {
    setBusy(true);
    try {
      await fn(reminder, commitment);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B18]/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-popup-title"
        className="w-full max-w-md rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              {mode === 'sent' ? <Mail className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            </div>
            <div>
              <h2
                id="reminder-popup-title"
                className="font-serif-editorial text-lg font-medium text-[var(--ink)]"
              >
                {mode === 'sent'
                  ? 'Email reminder sent'
                  : 'Did you complete this commitment?'}
              </h2>
              <p className="text-[12.5px] text-[var(--muted)]">
                {mode === 'sent'
                  ? `Reminder delivered to ${userEmail}`
                  : 'Your reminder was sent 30 minutes ago.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              mode === 'sent'
                ? handleAction(onDismissSent)
                : handleAction(onMarkOverdue)
            }
            aria-label="Close reminder popup"
            className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-md border border-[var(--line)] bg-[var(--sidebar-bg)] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-medium text-[var(--ink)]">{commitment.title}</p>
            <span className="shrink-0 rounded bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium capitalize text-[var(--muted)]">
              {commitment.type}
            </span>
          </div>
          {whenStr && (
            <p className="font-mono-time mt-1 text-[12px] text-[var(--muted)]">{whenStr}</p>
          )}
          {commitment.description && (
            <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">{commitment.description}</p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          {mode === 'sent' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(onDismissSent)}
              className="rounded-md bg-[var(--accent)] px-5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              Got it
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction(onMarkOverdue)}
                className="rounded-md border border-[var(--danger)]/40 px-4 py-2 text-[13px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/10 disabled:opacity-60"
              >
                No, mark overdue
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction(onConfirmComplete)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Yes, completed</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
