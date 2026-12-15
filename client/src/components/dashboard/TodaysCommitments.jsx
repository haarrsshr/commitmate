import { ArrowRight } from 'lucide-react';
import { CommitmentRow } from './CommitmentRow';

export function TodaysCommitments({
  commitments,
  reminderByCommitmentId,
  timezone,
  onViewCalendar,
  onSelect,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  return (
    <section aria-label="Today's Commitments">
      <div className="flex items-baseline justify-between pb-3">
        <h2 className="font-serif-editorial text-[21px] font-medium text-[var(--ink)]">
          Today&apos;s Commitments
        </h2>
        <button
          type="button"
          onClick={onViewCalendar}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        >
          <span>View Calendar</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {commitments.length === 0 ? (
        <div className="border-t border-b border-[var(--line)] py-8 text-center">
          <p className="text-[14px] text-[var(--muted)]">
            No commitments scheduled for today. Type above to add one.
          </p>
        </div>
      ) : (
        <div className="border-t border-[var(--line)]">
          {commitments.map((item) => (
            <CommitmentRow
              key={item._id}
              commitment={item}
              reminder={reminderByCommitmentId?.get(item._id)}
              timezone={timezone}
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
