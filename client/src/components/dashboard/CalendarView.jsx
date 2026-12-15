import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CommitmentRow } from './CommitmentRow';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      cells.push({
        day,
        key: toDateKey(dateObj),
        dateObj,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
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
      {/* Month Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif-editorial text-[22px] font-medium text-[var(--ink)]">
          {monthLabel}
        </h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="rounded-[4px] border border-[var(--line)] p-1.5 text-[var(--ink)] transition-colors hover:bg-[var(--surface)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCursorDate(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelectedKey(todayKey);
            }}
            className="rounded-[4px] border border-[var(--line)] px-3 py-1 text-[12.5px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface)]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="rounded-[4px] border border-[var(--line)] p-1.5 text-[var(--ink)] transition-colors hover:bg-[var(--surface)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Ruled Monthly Grid */}
      <div className="overflow-hidden rounded-[5px] border border-[var(--line)]">
        <div className="grid grid-cols-7 border-b border-[var(--line)] bg-[var(--surface)]/70">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2 text-center text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[68px] border-b border-r border-[var(--line)] bg-[var(--surface)]/20 sm:min-h-[92px]"
                />
              );
            }

            const dayItems = commitmentsByDay.get(cell.key) || [];
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedKey;

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedKey(cell.key)}
                className={`flex min-h-[68px] flex-col items-start border-b border-r border-[var(--line)] p-1.5 text-left transition-colors sm:min-h-[92px] sm:p-2 ${
                  isSelected
                    ? 'bg-[var(--surface)]/80'
                    : 'bg-transparent hover:bg-[var(--surface)]/35'
                }`}
              >
                <span
                  className={`font-mono-time inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                    isToday
                      ? 'bg-[var(--accent)] font-medium text-white'
                      : isSelected
                      ? 'font-semibold text-[var(--accent)]'
                      : 'text-[var(--ink)]'
                  }`}
                >
                  {cell.day}
                </span>

                {/* Desktop item previews */}
                <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                  {dayItems.slice(0, 2).map((item) => (
                    <p
                      key={item._id}
                      className={`truncate rounded-[2px] px-1 py-0.5 text-[10.5px] ${
                        item.status === 'completed'
                          ? 'text-[var(--muted)] line-through'
                          : 'bg-[var(--surface)] text-[var(--ink)]'
                      }`}
                    >
                      {item.title}
                    </p>
                  ))}
                  {dayItems.length > 2 && (
                    <p className="px-1 text-[10px] font-medium text-[var(--accent)]">
                      +{dayItems.length - 2} more
                    </p>
                  )}
                </div>

                {/* Mobile dot indicator */}
                {dayItems.length > 0 && (
                  <div className="mt-auto flex gap-0.5 sm:hidden">
                    {dayItems.slice(0, 3).map((item) => (
                      <span
                        key={item._id}
                        className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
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
