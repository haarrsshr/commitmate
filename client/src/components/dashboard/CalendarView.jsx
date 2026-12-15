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

function formatShortTime(isoString, timezone) {
  if (!isoString) return 'Anytime';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function CalendarView({
  commitments,
  reminderByCommitmentId,
  timezone,
  onSelect,
  onToggleComplete,
  onEdit,
  onDelete,
  onAddForDate,
}) {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'day'
  const [cursorDate, setCursorDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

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

    for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
      const dayNum = prevMonthLastDay - i;
      const dateObj = new Date(year, month - 1, dayNum);
      cells.push({ day: dayNum, key: toDateKey(dateObj), inCurrentMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      cells.push({ day, key: toDateKey(dateObj), inCurrentMonth: true });
    }
    let nextDay = 1;
    while (cells.length % 7 !== 0) {
      const dateObj = new Date(year, month + 1, nextDay);
      cells.push({ day: nextDay, key: toDateKey(dateObj), inCurrentMonth: false });
      nextDay += 1;
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const selected = new Date(`${selectedKey}T12:00:00`);
    const dayOfWeek = selected.getDay();
    const startOfWeek = new Date(selected);
    startOfWeek.setDate(selected.getDate() - dayOfWeek);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return {
        key: toDateKey(d),
        weekday: WEEKDAYS[d.getDay()],
        day: d.getDate(),
        monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, [selectedKey]);

  function handlePrev() {
    if (viewMode === 'month') {
      setCursorDate(new Date(year, month - 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(`${selectedKey}T12:00:00`);
      d.setDate(d.getDate() - 7);
      setSelectedKey(toDateKey(d));
      setCursorDate(d);
    } else {
      const d = new Date(`${selectedKey}T12:00:00`);
      d.setDate(d.getDate() - 1);
      setSelectedKey(toDateKey(d));
      setCursorDate(d);
    }
  }

  function handleNext() {
    if (viewMode === 'month') {
      setCursorDate(new Date(year, month + 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(`${selectedKey}T12:00:00`);
      d.setDate(d.getDate() + 7);
      setSelectedKey(toDateKey(d));
      setCursorDate(d);
    } else {
      const d = new Date(`${selectedKey}T12:00:00`);
      d.setDate(d.getDate() + 1);
      setSelectedKey(toDateKey(d));
      setCursorDate(d);
    }
  }

  function handleToday() {
    setCursorDate(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
    setSelectedKey(todayKey);
  }

  const headerTitle = useMemo(() => {
    if (viewMode === 'day') {
      return new Date(`${selectedKey}T12:00:00`).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
    }
    if (viewMode === 'week') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.monthShort} ${first.day} – ${last.monthShort} ${last.day}`;
    }
    return cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [viewMode, selectedKey, weekDays, cursorDate]);

  const selectedCommitments = commitmentsByDay.get(selectedKey) || [];
  const selectedLabel = new Date(`${selectedKey}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Toolbar: Title + View Switcher + Prev/Today/Next */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif-editorial text-[24px] font-medium tracking-tight text-[var(--ink)]">
          {headerTitle}
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month / Week / Day switcher */}
          <div
            role="tablist"
            aria-label="Calendar view mode"
            className="inline-flex rounded-md border border-[var(--line)] bg-[var(--sidebar-bg)] p-0.5"
          >
            {['month', 'week', 'day'].map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`rounded px-3 py-1 text-[12.5px] font-medium capitalize transition-colors ${
                  viewMode === mode
                    ? 'bg-[var(--bg)] text-[var(--accent)] shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous"
              className="rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="rounded px-2.5 py-1 text-[12.5px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next"
              className="rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MONTH VIEW */}
      {viewMode === 'month' && (
        <div className="space-y-6">
          <div>
            <div className="mb-2 grid grid-cols-7 gap-2">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]"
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
                      className="flex min-h-[60px] flex-col items-start rounded-md bg-[var(--sidebar-bg)] p-2 text-left transition-opacity hover:opacity-85 sm:min-h-[92px]"
                    >
                      <span className="font-mono-time text-[12px] text-[var(--subtle)]">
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
                    className={`flex min-h-[60px] flex-col items-start rounded-md border p-1.5 text-left transition-colors sm:min-h-[92px] sm:p-2 ${
                      isSelected
                        ? 'border-[1.5px] border-[var(--accent)] bg-[var(--accent-soft)]/35'
                        : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface)]/40'
                    }`}
                  >
                    <span
                      className={`font-mono-time inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[12px] ${
                        isToday
                          ? 'bg-[var(--accent)] font-medium text-white'
                          : isSelected
                          ? 'font-semibold text-[var(--accent)]'
                          : 'text-[var(--ink)]'
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="mt-1.5 hidden w-full space-y-1 sm:block">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center gap-1.5 rounded bg-[var(--surface)] px-1.5 py-0.5"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                          <span
                            className={`truncate text-[11px] ${
                              item.status === 'completed'
                                ? 'text-[var(--subtle)] line-through'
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

          <section aria-label={`Commitments for ${selectedLabel}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
              <h3 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
                {selectedLabel}
              </h3>
              <button
                type="button"
                onClick={() => onAddForDate?.(selectedKey)}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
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
                    onSelect={onSelect}
                    onToggleComplete={onToggleComplete}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === 'week' && (
        <div className="grid gap-3 sm:grid-cols-7">
          {weekDays.map((day) => {
            const items = commitmentsByDay.get(day.key) || [];
            const isToday = day.key === todayKey;
            const isSelected = day.key === selectedKey;
            return (
              <div
                key={day.key}
                className={`flex min-h-[220px] flex-col rounded-md border p-2.5 ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/25'
                    : 'border-[var(--line)] bg-[var(--bg)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedKey(day.key)}
                  className="mb-2 flex items-center justify-between border-b border-[var(--line)] pb-2 text-left"
                >
                  <span className="text-[11.5px] font-medium uppercase text-[var(--muted)]">
                    {day.weekday}
                  </span>
                  <span
                    className={`font-mono-time inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                      isToday ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink)]'
                    }`}
                  >
                    {day.day}
                  </span>
                </button>

                <div className="flex-1 space-y-1.5">
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-[var(--subtle)]">Free</p>
                  ) : (
                    items.map((item) => (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => onSelect?.(item)}
                        className="w-full rounded border border-[var(--line)] bg-[var(--surface)] px-2 py-1.5 text-left transition-colors hover:border-[var(--accent)]"
                      >
                        <p className="font-mono-time text-[10.5px] text-[var(--muted)]">
                          {formatShortTime(item.startAt, timezone)}
                        </p>
                        <p
                          className={`truncate text-[12px] font-medium ${
                            item.status === 'completed'
                              ? 'text-[var(--subtle)] line-through'
                              : 'text-[var(--ink)]'
                          }`}
                        >
                          {item.title}
                        </p>
                      </button>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAddForDate?.(day.key)}
                  className="mt-2 flex items-center justify-center gap-1 rounded py-1 text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--accent)]"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* DAY VIEW */}
      {viewMode === 'day' && (
        <section>
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <span className="text-[13px] text-[var(--muted)]">
              {selectedCommitments.length} commitment{selectedCommitments.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => onAddForDate?.(selectedKey)}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add for this day</span>
            </button>
          </div>

          {selectedCommitments.length === 0 ? (
            <div className="border-b border-[var(--line)] py-10 text-center">
              <p className="text-[14px] text-[var(--muted)]">Nothing scheduled for this day.</p>
            </div>
          ) : (
            <div>
              {selectedCommitments.map((item) => (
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
      )}
    </div>
  );
}
