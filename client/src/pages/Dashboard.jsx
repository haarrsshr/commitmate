import { CalendarDays, ChevronDown, ChevronRight, Loader2, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertBanner } from '../components/common/AlertBanner';
import { CommitmentList } from '../components/dashboard/CommitmentList';
import { CommitmentRow } from '../components/dashboard/CommitmentRow';
import { ConfirmationPreview } from '../components/dashboard/ConfirmationPreview';
import { EditCommitmentModal } from '../components/dashboard/EditCommitmentModal';
import { QuickAddCommitment } from '../components/dashboard/QuickAddCommitment';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { getApiErrorMessage } from '../services/api';
import { parseCommitmentText } from '../services/ai';
import { parseCommitmentAudio } from '../services/audio';
import {
  createCommitment,
  deleteCommitment,
  fetchCommitments,
  updateCommitment,
} from '../services/commitments';
import { cancelReminder, fetchReminders } from '../services/reminders';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatFullDate(timezone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  }
}

function formatShortToday(timezone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(new Date());
  } catch {
    return 'Today';
  }
}

function getDateBoundaries() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return { now, startOfToday, endOfToday };
}

export function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';
  const greeting = getGreeting();

  const [activeTab, setActiveTab] = useState('today');
  const [previewState, setPreviewState] = useState(null);
  const [parsingAi, setParsingAi] = useState(false);
  const [commitments, setCommitments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [showCompletedToday, setShowCompletedToday] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCommitment, setEditingCommitment] = useState(null);

  const loadCommitments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [commitmentData, reminderData] = await Promise.all([
        fetchCommitments(),
        fetchReminders(),
      ]);
      setCommitments(commitmentData);
      setReminders(reminderData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load commitments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCommitments();
  }, [loadCommitments]);

  async function handleReviewWithAi(text) {
    if (!text) {
      setPreviewState({ text: '', parsed: null, source: 'manual', aiNotice: '' });
      return;
    }

    setParsingAi(true);
    setError('');
    try {
      const data = await parseCommitmentText(text);
      setPreviewState({
        text,
        parsed: data?.parsed || null,
        source: 'text',
        aiNotice: '',
      });
    } catch (err) {
      setPreviewState({
        text,
        parsed: null,
        source: 'text',
        aiNotice: getApiErrorMessage(
          err,
          'AI parsing unavailable right now—you can review and save manually.'
        ),
      });
    } finally {
      setParsingAi(false);
    }
  }

  async function handleVoiceCapture({ audioBase64, mimeType }) {
    setParsingAi(true);
    setError('');
    try {
      const data = await parseCommitmentAudio({ audioBase64, mimeType });
      const parsed = data?.parsed || null;
      setPreviewState({
        text: parsed?.transcript || '[Voice recording]',
        parsed,
        source: 'voice',
        aiNotice: '',
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not process voice recording.'));
    } finally {
      setParsingAi(false);
    }
  }

  async function handleCancelReminder(reminderId) {
    setError('');
    try {
      const updated = await cancelReminder(reminderId);
      if (updated) {
        setReminders((prev) => prev.map((r) => (r._id === reminderId ? { ...r, status: updated.status } : r)));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to cancel reminder.'));
    }
  }

  async function handleConfirmCreate(payload) {
    const created = await createCommitment(payload);
    if (created) {
      setCommitments((prev) => [created, ...prev]);
      fetchReminders().then(setReminders).catch(() => {});
    }
    setPreviewState(null);
    setActiveTab('today');
  }

  async function handleSaveEdit(id, payload) {
    const updated = await updateCommitment(id, payload);
    if (updated) {
      setCommitments((prev) => prev.map((item) => (item._id === id ? updated : item)));
    }
  }

  async function handleToggleComplete(item) {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    setError('');
    try {
      const updated = await updateCommitment(item._id, { status: nextStatus });
      if (updated) {
        setCommitments((prev) => prev.map((c) => (c._id === item._id ? updated : c)));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update commitment status.'));
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await deleteCommitment(id);
      setCommitments((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete commitment.'));
    }
  }

  const buckets = useMemo(() => {
    const { startOfToday, endOfToday } = getDateBoundaries();
    const overdue = [];
    const today = [];
    const upcoming = [];
    const completed = [];

    for (const item of commitments) {
      if (item.status === 'completed') {
        completed.push(item);
        continue;
      }
      if (item.status === 'cancelled') continue;

      if (!item.startAt) {
        today.push(item);
        continue;
      }

      const d = new Date(item.startAt);
      if (d < startOfToday) {
        overdue.push(item);
      } else if (d <= endOfToday) {
        today.push(item);
      } else {
        upcoming.push(item);
      }
    }

    return { overdue, today, upcoming, completed };
  }, [commitments]);

  const reminderByCommitmentId = useMemo(() => {
    const map = new Map();
    for (const rem of reminders) {
      const cId = typeof rem.commitmentId === 'object' ? rem.commitmentId?._id : rem.commitmentId;
      if (!cId) continue;
      const existing = map.get(cId);
      if (!existing || rem.status === 'scheduled') {
        map.set(cId, rem);
      }
    }
    return map;
  }, [reminders]);

  async function handleRescheduleOverdue() {
    if (buckets.overdue.length === 0) return;
    setRescheduling(true);
    setError('');
    try {
      const now = new Date();
      const targetTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0).toISOString();
      const updates = await Promise.all(
        buckets.overdue.map((item) => updateCommitment(item._id, { startAt: targetTime }))
      );
      const updatedMap = new Map(updates.filter(Boolean).map((u) => [u._id, u]));
      setCommitments((prev) => prev.map((item) => updatedMap.get(item._id) || item));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to reschedule overdue commitments.'));
    } finally {
      setRescheduling(false);
    }
  }

  const filteredAllCommitments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return commitments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const inTitle = item.title?.toLowerCase().includes(q);
        const inDesc = item.description?.toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      return true;
    });
  }, [commitments, statusFilter, typeFilter, searchQuery]);

  const calendarGroups = useMemo(() => {
    const groups = new Map();
    const scheduled = commitments
      .filter((c) => c.status !== 'cancelled' && c.startAt)
      .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

    for (const item of scheduled) {
      const key = new Date(item.startAt).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    return Array.from(groups.entries());
  }, [commitments]);

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setPreviewState(null);
        setActiveTab(tab);
      }}
      counts={{ today: buckets.today.length, upcoming: buckets.upcoming.length }}
    >
      {previewState !== null ? (
        <ConfirmationPreview
          initialText={previewState.text}
          initialParsed={previewState.parsed}
          initialSource={previewState.source}
          aiNotice={previewState.aiNotice}
          userEmail={user?.email}
          onBack={() => setPreviewState(null)}
          onConfirm={handleConfirmCreate}
        />
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Header */}
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[24px] font-semibold tracking-tight text-[#242424]">
                {activeTab === 'today' && `${greeting}, ${firstName}`}
                {activeTab === 'upcoming' && 'Upcoming commitments'}
                {activeTab === 'calendar' && 'Calendar schedule'}
                {activeTab === 'all' && 'All commitments'}
                {activeTab === 'completed' && 'Completed commitments'}
                {activeTab === 'reminders' && 'Email reminders'}
                {activeTab === 'settings' && 'Settings'}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#6B6B6B]">
                {activeTab === 'today'
                  ? `${formatFullDate(user?.timezone)} · ${buckets.today.length} commitment${
                      buckets.today.length === 1 ? '' : 's'
                    } left today`
                  : 'Never forget what matters.'}
              </p>
            </div>

            {activeTab !== 'settings' && (
              <button
                type="button"
                onClick={() => setPreviewState({ text: '', parsed: null, aiNotice: '' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5558C9] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#4649B0]"
              >
                <Plus className="h-4 w-4" />
                <span>New commitment</span>
              </button>
            )}
          </header>

          <AlertBanner variant="error" message={error} />

          {/* Quick-Add Bar (shown on Today / Upcoming) */}
          {(activeTab === 'today' || activeTab === 'upcoming') && (
            <QuickAddCommitment
              parsing={parsingAi}
              onReview={handleReviewWithAi}
              onManual={(text) =>
                setPreviewState({ text, parsed: null, source: 'manual', aiNotice: '' })
              }
              onVoiceCapture={handleVoiceCapture}
              onVoiceError={(msg) => setError(msg)}
            />
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[13.5px] text-[#6B6B6B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5558C9]" />
              <span>Loading your commitments...</span>
            </div>
          ) : (
            <>
              {/* TODAY VIEW */}
              {activeTab === 'today' && (
                <div className="space-y-7">
                  {/* Overdue Section */}
                  {buckets.overdue.length > 0 && (
                    <section aria-label="Overdue commitments" className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h2 className="text-[13px] font-semibold text-[#C94A4A]">Overdue</h2>
                          <span className="font-mono-meta rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#C94A4A]">
                            {buckets.overdue.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={rescheduling}
                          onClick={handleRescheduleOverdue}
                          className="text-[12.5px] font-medium text-[#5558C9] hover:underline disabled:opacity-50"
                        >
                          {rescheduling ? 'Rescheduling...' : 'Reschedule to today'}
                        </button>
                      </div>
                      <div className="space-y-2">
                        {buckets.overdue.map((item) => (
                          <CommitmentRow
                            key={item._id}
                            commitment={item}
                            reminder={reminderByCommitmentId.get(item._id)}
                            timezone={user?.timezone}
                            isOverdue
                            onToggleComplete={handleToggleComplete}
                            onEdit={setEditingCommitment}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Today Section */}
                  <section aria-label="Today commitments" className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-2">
                      <h2 className="text-[13.5px] font-semibold text-[#242424]">
                        Today &middot; {formatShortToday(user?.timezone)}
                      </h2>
                      <span className="font-mono-meta text-[11.5px] text-[#8C8C8C]">
                        Chronological
                      </span>
                    </div>

                    {buckets.today.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAF8] py-10 text-center">
                        <p className="text-[14px] font-medium text-[#242424]">
                          Clear schedule for today
                        </p>
                        <p className="mt-1 text-[13px] text-[#737373]">
                          Type above or click &ldquo;+ New commitment&rdquo; to add one.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {buckets.today.map((item) => (
                          <CommitmentRow
                            key={item._id}
                            commitment={item}
                            reminder={reminderByCommitmentId.get(item._id)}
                            timezone={user?.timezone}
                            onToggleComplete={handleToggleComplete}
                            onEdit={setEditingCommitment}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Upcoming Preview Section */}
                  {buckets.upcoming.length > 0 && (
                    <section aria-label="Upcoming commitments preview" className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-2">
                        <h2 className="text-[13.5px] font-semibold text-[#242424]">Upcoming</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('upcoming')}
                          className="text-[12.5px] font-medium text-[#5558C9] hover:underline"
                        >
                          View all
                        </button>
                      </div>
                      <div className="space-y-2">
                        {buckets.upcoming.slice(0, 3).map((item) => (
                          <CommitmentRow
                            key={item._id}
                            commitment={item}
                            reminder={reminderByCommitmentId.get(item._id)}
                            timezone={user?.timezone}
                            showDate
                            onToggleComplete={handleToggleComplete}
                            onEdit={setEditingCommitment}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Completed Collapsible Section */}
                  {buckets.completed.length > 0 && (
                    <section aria-label="Completed commitments" className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setShowCompletedToday((prev) => !prev)}
                        className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#6B6B6B] hover:text-[#242424]"
                      >
                        {showCompletedToday ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                        <span>Completed ({buckets.completed.length})</span>
                      </button>

                      {showCompletedToday && (
                        <div className="space-y-2">
                          {buckets.completed.map((item) => (
                            <CommitmentRow
                              key={item._id}
                              commitment={item}
                              timezone={user?.timezone}
                              showDate
                              onToggleComplete={handleToggleComplete}
                              onEdit={setEditingCommitment}
                              onDelete={handleDelete}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}

              {/* UPCOMING VIEW */}
              {activeTab === 'upcoming' && (
                <div className="space-y-2">
                  {buckets.upcoming.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAF8] py-12 text-center">
                      <p className="text-[14px] font-medium text-[#242424]">
                        No upcoming commitments scheduled
                      </p>
                    </div>
                  ) : (
                    buckets.upcoming.map((item) => (
                      <CommitmentRow
                        key={item._id}
                        commitment={item}
                        reminder={reminderByCommitmentId.get(item._id)}
                        timezone={user?.timezone}
                        showDate
                        onToggleComplete={handleToggleComplete}
                        onEdit={setEditingCommitment}
                        onDelete={handleDelete}
                      />
                    ))
                  )}
                </div>
              )}

              {/* CALENDAR VIEW */}
              {activeTab === 'calendar' && (
                <div className="space-y-6">
                  {calendarGroups.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAF8] py-12 text-center">
                      <CalendarDays className="mx-auto h-7 w-7 text-[#8C8C8C]" />
                      <p className="mt-2 text-[14px] font-medium text-[#242424]">
                        No dated commitments yet
                      </p>
                      <p className="mt-1 text-[13px] text-[#737373]">
                        Add a date and time to see commitments organized by day.
                      </p>
                    </div>
                  ) : (
                    calendarGroups.map(([dateLabel, items]) => (
                      <div key={dateLabel} className="space-y-2">
                        <h2 className="border-b border-[#EAEAEA] pb-1.5 text-[13px] font-semibold text-[#242424]">
                          {dateLabel}
                        </h2>
                        <div className="space-y-2">
                          {items.map((item) => (
                            <CommitmentRow
                              key={item._id}
                              commitment={item}
                              reminder={reminderByCommitmentId.get(item._id)}
                              timezone={user?.timezone}
                              onToggleComplete={handleToggleComplete}
                              onEdit={setEditingCommitment}
                              onDelete={handleDelete}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ALL COMMITMENTS VIEW */}
              {activeTab === 'all' && (
                <CommitmentList
                  commitments={filteredAllCommitments}
                  loading={loading}
                  timezone={user?.timezone}
                  statusFilter={statusFilter}
                  typeFilter={typeFilter}
                  searchQuery={searchQuery}
                  onStatusFilterChange={setStatusFilter}
                  onTypeFilterChange={setTypeFilter}
                  onSearchChange={setSearchQuery}
                  onToggleComplete={handleToggleComplete}
                  onEdit={setEditingCommitment}
                  onDelete={handleDelete}
                />
              )}

              {/* COMPLETED VIEW */}
              {activeTab === 'completed' && (
                <div className="space-y-2">
                  {buckets.completed.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAF8] py-12 text-center">
                      <p className="text-[14px] font-medium text-[#242424]">
                        No completed commitments yet
                      </p>
                    </div>
                  ) : (
                    buckets.completed.map((item) => (
                      <CommitmentRow
                        key={item._id}
                        commitment={item}
                        timezone={user?.timezone}
                        showDate
                        onToggleComplete={handleToggleComplete}
                        onEdit={setEditingCommitment}
                        onDelete={handleDelete}
                      />
                    ))
                  )}
                </div>
              )}

              {/* REMINDERS VIEW */}
              {activeTab === 'reminders' && (
                <div className="space-y-3">
                  {reminders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAF8] py-12 text-center">
                      <p className="text-[14px] font-medium text-[#242424]">
                        No email reminders scheduled yet
                      </p>
                      <p className="mt-1 text-[13px] text-[#737373]">
                        Schedule a commitment with a date and time to create an email reminder.
                      </p>
                    </div>
                  ) : (
                    reminders.map((rem) => (
                      <div
                        key={rem._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAEAEA] bg-[#FFFFFF] px-4 py-3"
                      >
                        <div>
                          <p className="text-[14px] font-medium text-[#242424]">
                            {rem.commitmentId?.title || 'Commitment'}
                          </p>
                          <p className="font-mono-meta mt-1 text-[12px] text-[#6B6B6B]">
                            Scheduled: {new Date(rem.scheduledAt).toLocaleString()} &middot;{' '}
                            <span className="capitalize">{rem.status}</span>
                          </p>
                          {rem.lastError && (
                            <p className="mt-1 text-[12px] text-[#C94A4A]">{rem.lastError}</p>
                          )}
                        </div>
                        {rem.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => handleCancelReminder(rem._id)}
                            className="rounded-lg border border-[#EAEAEA] px-3 py-1.5 text-[12px] font-medium text-[#6B6B6B] hover:bg-[#FAFAF8] hover:text-[#242424]"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* SETTINGS VIEW */}
              {activeTab === 'settings' && (
                <div className="rounded-xl border border-[#EAEAEA] bg-[#FFFFFF] p-6 space-y-4">
                  <h2 className="text-[16px] font-semibold text-[#242424]">
                    Account &amp; Reminder Preferences
                  </h2>
                  <div className="grid gap-4 text-[13.5px] sm:grid-cols-2">
                    <div className="rounded-lg border border-[#EAEAEA] bg-[#FAFAF8] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                        Name
                      </p>
                      <p className="mt-1 font-medium text-[#242424]">{user?.name}</p>
                    </div>
                    <div className="rounded-lg border border-[#EAEAEA] bg-[#FAFAF8] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                        Reminder Destination Email
                      </p>
                      <p className="mt-1 font-medium text-[#242424]">{user?.email}</p>
                    </div>
                    <div className="rounded-lg border border-[#EAEAEA] bg-[#FAFAF8] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                        Timezone
                      </p>
                      <p className="font-mono-meta mt-1 font-medium text-[#242424]">
                        {user?.timezone || 'Asia/Kolkata'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#EAEAEA] bg-[#FAFAF8] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                        Preferred Language
                      </p>
                      <p className="mt-1 font-medium capitalize text-[#242424]">
                        {user?.preferredLanguage || 'english'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {editingCommitment && (
            <EditCommitmentModal
              commitment={editingCommitment}
              onClose={() => setEditingCommitment(null)}
              onSave={handleSaveEdit}
            />
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
