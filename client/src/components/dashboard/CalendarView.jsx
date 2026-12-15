import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CommitmentRow } from './CommitmentRow';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DOT_COLORS = {
  task: '#C8442B',
  meeting: '#D99B26',
  appointment: '#3F6B4F',
  event: '#4A89B8',
};

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendarView({
  commitments,
  reminderByCommitmentId,
  timezone,
  onToggleComplete,
  onEdit,
  onDelete,
  onAddForDate,
}) {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [cursorDate, setCursorDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const monthLabel = cursorDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const commitmentsByDay = useMemo(() => {
    const map = new Map();
    for (const item of commitments) {
      if (item.status === 'cancelled' || !item.startAt) continue;
      const d = new Date(item.startAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = toDateKey(d);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    for (const items of map.values()) {
      items.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
    }
    return map;
  }, [commitments]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    const cells = [];

    // Leading days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
      const dayNum = prevMonthLastDay - i;
      const dateObj = new Date(year, month - 1, dayNum);
      cells.push({
        day: dayNum,
        key: toDateKey(dateObj),
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      cells.push({
        day,
        key: toDateKey(dateObj),
        inCurrentMonth: true,
      });
    }

    // Trailing days from next month
    let nextDay = 1;
    while (cells.length % 7 !== 0) {
      const dateObj = new Date(year, month + 1, nextDay);
      cells.push({
        day: nextDay,
        key: toDateKey(dateObj),
        inCurrentMonth: false,
      });
      nextDay += 1;
    }

    return cells;
  }, [year, month]);

  const selectedCommitments = commitmentsByDay.get(selectedKey) || [];
  const selectedLabel = new Date(`${selectedKey}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-8">
      {/* Month Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif-editorial text-[26px] font-medium tracking-tight text-[var(--ink)]">
          {monthLabel}
        </h2>

        <div className="flex items-center gap-3 text-[13.5px] font-medium text-[var(--ink)]">
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="rounded-[4px] p-1 text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCursorDate(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelectedKey(todayKey);
            }}
            className="rounded-[4px] px-2 py-0.5 transition-colors hover:bg-[var(--surface)]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="rounded-[4px] p-1 text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Spaced Rounded Card Grid */}
      <div>
        <div className="mb-2 grid grid-cols-7 gap-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center text-[12px] font-medium text-[var(--muted)]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {calendarCells.map((cell) => {
            const dayItems = commitmentsByDay.get(cell.key) || [];
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedKey;

            if (!cell.inCurrentMonth) {
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedKey(cell.key)}
                  className="flex min-h-[64px] flex-col items-start rounded-[8px] bg-[var(--surface)]/80 p-2 text-left transition-opacity hover:opacity-85 sm:min-h-[104px]"
                >
                  <span className="font-mono-time text-[12px] text-[var(--muted)]/65">
                    {cell.day}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedKey(cell.key)}
                className={`flex min-h-[64px] flex-col items-start rounded-[8px] border p-1.5 text-left transition-colors sm:min-h-[104px] sm:p-2 ${
                  isSelected
                    ? 'border-[1.5px] border-[var(--ink)]/55 bg-[#FBF8F2] dark:bg-[var(--surface)]/50'
                    : 'border-[var(--line)] bg-[#FBF8F2]/85 hover:border-[var(--muted)]/60 dark:bg-[var(--bg)]'
                }`}
              >
                <span
                  className={`font-mono-time inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[12px] ${
                    isToday
                      ? 'bg-[var(--accent)] font-medium text-white'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {cell.day}
                </span>

                {/* Desktop item pills with colored dots */}
                <div className="mt-1.5 hidden w-full space-y-1 sm:block">
                  {dayItems.slice(0, 2).map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center gap-1.5 rounded-[5px] bg-[var(--surface)] px-2 py-1"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: DOT_COLORS[item.type] || DOT_COLORS.task }}
                      />
                      <span
                        className={`truncate text-[11px] font-medium ${
                          item.status === 'completed'
                            ? 'text-[var(--muted)] line-through'
                            : 'text-[var(--ink)]'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                  ))}
                  {dayItems.length > 2 && (
                    <p className="px-1 text-[10.5px] font-medium text-[var(--accent)]">
                      +{dayItems.length - 2} more
                    </p>
                  )}
                </div>

                {/* Mobile dot indicators */}
                {dayItems.length > 0 && (
                  <div className="mt-auto flex gap-0.5 sm:hidden">
                    {dayItems.slice(0, 3).map((item) => (
                      <span
                        key={item._id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: DOT_COLORS[item.type] || DOT_COLORS.task }}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Commitments */}
      <section aria-label={`Commitments for ${selectedLabel}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
          <h3 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
            {selectedLabel}
          </h3>
          <button
            type="button"
            onClick={() => onAddForDate?.(selectedKey)}
            className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--accent)] px-3 py-1 text-[12.5px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add for this day</span>
          </button>
        </div>

        {selectedCommitments.length === 0 ? (
          <p className="py-6 text-[13.5px] text-[var(--muted)]">
            Nothing scheduled for this day.
          </p>
        ) : (
          <div>
            {selectedCommitments.map((item) => (
              <CommitmentRow
                key={item._id}
                commitment={item}
                reminder={reminderByCommitmentId?.get(item._id)}
                timezone={timezone}
                onToggleComplete={onToggleComplete}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
