import { Loader2, Search } from 'lucide-react';
import { CommitmentRow } from './CommitmentRow';

export function CommitmentList({
  commitments,
  reminderByCommitmentId,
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
  return (
    <section aria-label="All commitments">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search commitments..."
            aria-label="Search commitments"
            className="w-full rounded-[4px] border border-[var(--line)] bg-[var(--bg)] py-1.5 pl-9 pr-3 text-[13.5px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by status"
            className="rounded-[4px] border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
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
            className="rounded-[4px] border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All categories</option>
            <option value="task">Task</option>
            <option value="meeting">Meeting</option>
            <option value="appointment">Appointment</option>
            <option value="event">Event</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
          <span>Loading commitments...</span>
        </div>
      ) : commitments.length === 0 ? (
        <div className="border-b border-[var(--line)] py-10 text-center">
          <p className="text-[14px] text-[var(--muted)]">No matching commitments found.</p>
        </div>
      ) : (
        <div>
          {commitments.map((item) => (
            <CommitmentRow
              key={item._id}
              commitment={item}
              reminder={reminderByCommitmentId?.get(item._id)}
              timezone={timezone}
              showDate
              onToggleComplete={onToggleComplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
