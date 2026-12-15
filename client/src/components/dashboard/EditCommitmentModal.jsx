import { Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '../../services/api';
import { AlertBanner } from '../common/AlertBanner';

function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function EditCommitmentModal({ commitment, onClose, onSave }) {
  const [title, setTitle] = useState(commitment.title || '');
  const [description, setDescription] = useState(commitment.description || '');
  const [type, setType] = useState(commitment.type || 'task');
  const [status, setStatus] = useState(commitment.status || 'pending');
  const [startAt, setStartAt] = useState(toLocalDateTimeInput(commitment.startAt));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    setSaving(true);
    try {
      await onSave(commitment._id, {
        title: title.trim(),
        description: description.trim(),
        type,
        status,
        startAt: startAt ? new Date(startAt).toISOString() : null,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update commitment.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B16]/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-commitment-title"
        className="w-full max-w-lg rounded-[6px] border border-[var(--line)] bg-[var(--bg)] p-6"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <h3 id="edit-commitment-title" className="font-serif-editorial text-xl font-medium text-[var(--ink)]">
            Edit commitment
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[4px] p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <AlertBanner variant="error" message={error} />

          <div>
            <label htmlFor="edit-title" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              disabled={saving}
              className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-type" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Type
              </label>
              <select
                id="edit-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={saving}
                className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="task">Task</option>
                <option value="meeting">Meeting</option>
                <option value="appointment">Appointment</option>
                <option value="event">Event</option>
              </select>
            </div>

            <div>
              <label htmlFor="edit-status" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
                Status
              </label>
              <select
                id="edit-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={saving}
                className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="edit-start" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
              Date &amp; time
            </label>
            <input
              id="edit-start"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              disabled={saving}
              className="font-mono-time w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="edit-description" className="mb-1.5 block text-[13px] font-medium text-[var(--ink)]">
              Notes
            </label>
            <textarea
              id="edit-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              disabled={saving}
              placeholder="Optional notes..."
              className="w-full rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-[4px] border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-[4px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
