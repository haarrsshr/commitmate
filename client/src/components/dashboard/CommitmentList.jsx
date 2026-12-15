import { Loader2, Plus, Search } from 'lucide-react';
import { CommitmentRow } from './CommitmentRow';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
];

export function CommitmentList({
  commitments,
  reminderByCommitmentId,
  loading,
  timezone,
  statusFilter,
  typeFilter,
  sortBy,
  searchQuery,
  onStatusFilterChange,
  onTypeFilterChange,
  onSortChange,
  onSearchChange,
  onAddNew,
  onSelect,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  return (
    <section aria-label="All commitments" className="space-y-5">
      {/* Filter Tabs + Add Commitment */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--sidebar-bg)] p-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`rounded px-3 py-1 text-[12.5px] font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[var(--bg)] text-[var(--accent)] shadow-2xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Commitment</span>
        </button>
      </div>

      {/* Search + Category + Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="relative min-w-[200px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--subtle)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search commitments..."
            aria-label="Search commitments"
            className="w-full rounded-md border border-[var(--line-strong)] bg-[var(--input-bg)] py-1.5 pl-9 pr-3 text-[13.5px] text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            aria-label="Filter by category"
            className="rounded-md border border-[var(--line-strong)] bg-[var(--input-bg)] px-3 py-1.5 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All categories</option>
            <option value="task">Task</option>
            <option value="meeting">Meeting</option>
            <option value="appointment">Appointment</option>
            <option value="event">Event</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort commitments"
            className="rounded-md border border-[var(--line-strong)] bg-[var(--input-bg)] px-3 py-1.5 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="soonest">Sort: Soonest</option>
            <option value="newest">Sort: Recently added</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
          <span>Loading commitments...</span>
        </div>
      ) : commitments.length === 0 ? (
        <div className="border-b border-[var(--line)] py-12 text-center">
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
              onSelect={onSelect}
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
