import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';

const TYPE_STYLES = {
  task: 'bg-indigo-50 text-indigo-700',
  meeting: 'bg-amber-50 text-amber-700',
  appointment: 'bg-emerald-50 text-emerald-700',
  event: 'bg-violet-50 text-violet-700',
};

const STATUS_STYLES = {
  pending: 'bg-slate-100 text-slate-700',
  completed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-700',
};

function formatDateTime(isoString, timezone) {
  if (!isoString) return null;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(new Date(isoString));
  } catch {
    return new Date(isoString).toLocaleString();
  }
}

export function CommitmentList({
  commitments,
  loading,
  timezone,
  statusFilter,
  typeFilter,
  searchQuery,
  onStatusFilterChange,
  onTypeFilterChange,
  onSearchChange,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  const [busyId, setBusyId] = useState(null);

  async function handleToggle(item) {
    setBusyId(item._id);
    try {
      await onToggleComplete(item);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item) {
    setBusyId(item._id);
    try {
      await onDelete(item._id);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      aria-label="Your commitments"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Your commitments</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage tasks, meetings, appointments, and events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              aria-label="Search commitments"
              className="w-44 rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            aria-label="Filter by type"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All types</option>
            <option value="task">Tasks</option>
            <option value="meeting">Meetings</option>
            <option value="appointment">Appointments</option>
            <option value="event">Events</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
          <span>Loading your commitments...</span>
        </div>
      ) : commitments.length === 0 ? (
        <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <CalendarClock className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No commitments found
          </h3>
          <p className="mt-1.5 text-sm text-slate-500">
            {statusFilter !== 'all' || typeFilter !== 'all' || searchQuery
              ? 'Try clearing your filters or search query.'
              : 'Use the quick-add bar above to create your first task, meeting, appointment, or event.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {commitments.map((item) => {
            const isCompleted = item.status === 'completed';
            const isBusy = busyId === item._id;
            const formattedTime = formatDateTime(item.startAt, timezone);

            return (
              <li
                key={item._id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggle(item)}
                    aria-label={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                    className="mt-0.5 text-slate-400 transition-colors hover:text-indigo-600 disabled:opacity-50"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          TYPE_STYLES[item.type] || TYPE_STYLES.task
                        }`}
                      >
                        {item.type}
                      </span>
                      {item.status === 'cancelled' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES.cancelled}`}
                        >
                          cancelled
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                    )}

                    {formattedTime && (
                      <p className="mt-1 text-xs font-medium text-indigo-600">
                        {formattedTime}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(item)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
