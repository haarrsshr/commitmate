import { ArrowRight } from 'lucide-react';

function formatUpcomingStamp(isoString, timezone) {
  if (!isoString) return 'Unscheduled';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unscheduled';

  try {
    const tz = timezone || 'Asia/Kolkata';
    const dayStr = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: tz,
    }).format(date);
    const timeStr = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    }).format(date);
    return `${dayStr} · ${timeStr}`;
  } catch {
    return date.toLocaleDateString();
  }
}

export function UpcomingSection({ commitments, timezone, onViewAll, onSelect }) {
  const topThree = commitments.slice(0, 3);

  return (
    <section aria-label="Upcoming commitments">
      <div className="flex items-baseline justify-between pb-3">
        <h2 className="font-serif-editorial text-[21px] font-medium text-[var(--ink)]">
          Upcoming
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {topThree.length === 0 ? (
        <div className="border-t border-b border-[var(--line)] py-7">
          <p className="text-[13.5px] text-[var(--muted)]">
            Nothing scheduled for the coming days.
          </p>
        </div>
      ) : (
        <div className="border-t border-[var(--line)]">
          {topThree.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => onSelect?.(item)}
              className="flex w-full items-center justify-between gap-3 border-b border-[var(--line)] py-3.5 text-left transition-colors duration-150 hover:bg-[var(--surface)]/55"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="font-mono-time shrink-0 text-[12px] text-[var(--muted)]">
                  {formatUpcomingStamp(item.startAt, timezone)}
                </span>
                <span className="truncate text-[13.5px] text-[var(--ink)]">{item.title}</span>
              </div>
              <span className="shrink-0 rounded bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] font-medium capitalize text-[var(--muted)]">
                {item.type}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
