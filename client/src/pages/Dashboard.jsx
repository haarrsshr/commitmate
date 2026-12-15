import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertBanner } from '../components/common/AlertBanner';
import { CommitmentList } from '../components/dashboard/CommitmentList';
import { CommitmentRow } from '../components/dashboard/CommitmentRow';
import { CompletedEmptyState } from '../components/dashboard/CompletedEmptyState';
import { ConfirmationPreview } from '../components/dashboard/ConfirmationPreview';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { EditCommitmentModal } from '../components/dashboard/EditCommitmentModal';
import { QuickAdd } from '../components/dashboard/QuickAdd';
import { Sidebar } from '../components/dashboard/Sidebar';
import { TodaysCommitments } from '../components/dashboard/TodaysCommitments';
import { UpcomingSection } from '../components/dashboard/UpcomingSection';
import { useAuth } from '../hooks/useAuth';
import { parseCommitmentText } from '../services/ai';
import { getApiErrorMessage } from '../services/api';
import { parseCommitmentAudio } from '../services/audio';
import {
  createCommitment,
  deleteCommitment,
  fetchCommitments,
  updateCommitment,
} from '../services/commitments';
import { cancelReminder, fetchReminders } from '../services/reminders';

function getDateBoundaries() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return { startOfToday, endOfToday };
}

export function Dashboard() {
  const { user, logout } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('commitmate_theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('commitmate_theme', theme);
  }, [theme]);

  const [activeTab, setActiveTab] = useState('today');
  const [previewState, setPreviewState] = useState(null);
  const [parsingAi, setParsingAi] = useState(false);
  const [commitments, setCommitments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCommitment, setEditingCommitment] = useState(null);

  const loadData = useCallback(async () => {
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
    loadData();
  }, [loadData]);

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
      fetchReminders().then(setReminders).catch(() => {});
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

  async function handleCancelReminder(reminderId) {
    setError('');
    try {
      const updated = await cancelReminder(reminderId);
      if (updated) {
        setReminders((prev) =>
          prev.map((r) => (r._id === reminderId ? { ...r, status: updated.status } : r))
        );
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to cancel reminder.'));
    }
  }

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

  const buckets = useMemo(() => {
    const { startOfToday, endOfToday } = getDateBoundaries();
    const todayList = [];
    const upcomingList = [];
    const completedList = [];

    for (const item of commitments) {
      if (item.status === 'completed') {
        completedList.push(item);
        const d = item.startAt ? new Date(item.startAt) : null;
        if (!d || (d >= startOfToday && d <= endOfToday)) {
          todayList.push(item);
        }
        continue;
      }
      if (item.status === 'cancelled') continue;

      if (!item.startAt) {
        todayList.push(item);
        continue;
      }

      const d = new Date(item.startAt);
      if (d <= endOfToday) {
        todayList.push(item);
      } else {
        upcomingList.push(item);
      }
    }

    todayList.sort((a, b) => {
      if (!a.startAt && !b.startAt) return 0;
      if (!a.startAt) return 1;
      if (!b.startAt) return -1;
      return new Date(a.startAt) - new Date(b.startAt);
    });

    upcomingList.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

    return { todayList, upcomingList, completedList };
  }, [commitments]);

  const todayPendingCount = useMemo(
    () => buckets.todayList.filter((item) => item.status === 'pending').length,
    [buckets.todayList]
  );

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
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    return Array.from(groups.entries());
  }, [commitments]);

  const tabTitles = {
    today: null,
    calendar: { title: 'Calendar', subtitle: 'Your scheduled commitments by day.' },
    all: { title: 'All Commitments', subtitle: 'Search and manage everything in one place.' },
    completed: { title: 'Completed', subtitle: 'Everything you have already finished.' },
    settings: { title: 'Settings', subtitle: 'Account details, preferences, and email reminders.' },
  };

  return (
    <div className="paper-grain min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setPreviewState(null);
          setActiveTab(tab);
        }}
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onLogout={logout}
      />

      <main className="min-h-screen px-5 py-8 md:pl-64 lg:px-14 lg:pl-72 lg:py-10">
        <div className="mx-auto max-w-5xl space-y-8">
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
            <>
              <DashboardHeader
                firstName={firstName}
                timezone={user?.timezone}
                titleOverride={tabTitles[activeTab]?.title}
                subtitleOverride={tabTitles[activeTab]?.subtitle}
              />

              <AlertBanner variant="error" message={error} />

              {activeTab === 'today' && (
                <QuickAdd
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
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--muted)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  <span>Loading your diary...</span>
                </div>
              ) : (
                <>
                  {/* TODAY */}
                  {activeTab === 'today' && (
                    <div className="space-y-10">
                      <TodaysCommitments
                        commitments={buckets.todayList}
                        reminderByCommitmentId={reminderByCommitmentId}
                        timezone={user?.timezone}
                        onViewCalendar={() => setActiveTab('calendar')}
                        onToggleComplete={handleToggleComplete}
                        onEdit={setEditingCommitment}
                        onDelete={handleDelete}
                      />

                      <div className="grid gap-10 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                          <UpcomingSection
                            commitments={buckets.upcomingList}
                            timezone={user?.timezone}
                            onViewAll={() => setActiveTab('all')}
                          />
                        </div>
                        <div className="lg:col-span-5">
                          <CompletedEmptyState allDoneToday={todayPendingCount === 0} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CALENDAR */}
                  {activeTab === 'calendar' && (
                    <div className="space-y-8">
                      {calendarGroups.length === 0 ? (
                        <div className="border-t border-b border-[var(--line)] py-10 text-center">
                          <p className="text-[14px] text-[var(--muted)]">
                            No dated commitments yet. Add a date and time to view your calendar.
                          </p>
                        </div>
                      ) : (
                        calendarGroups.map(([dateLabel, items]) => (
                          <section key={dateLabel}>
                            <h2 className="font-serif-editorial border-b border-[var(--line)] pb-2 text-[18px] font-medium text-[var(--ink)]">
                              {dateLabel}
                            </h2>
                            <div>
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
                          </section>
                        ))
                      )}
                    </div>
                  )}

                  {/* ALL COMMITMENTS */}
                  {activeTab === 'all' && (
                    <CommitmentList
                      commitments={filteredAllCommitments}
                      reminderByCommitmentId={reminderByCommitmentId}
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

                  {/* COMPLETED */}
                  {activeTab === 'completed' && (
                    <div>
                      {buckets.completedList.length === 0 ? (
                        <div className="border-t border-b border-[var(--line)] py-10 text-center">
                          <p className="text-[14px] text-[var(--muted)]">
                            No completed commitments yet.
                          </p>
                        </div>
                      ) : (
                        <div className="border-t border-[var(--line)]">
                          {buckets.completedList.map((item) => (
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
                      )}
                    </div>
                  )}

                  {/* SETTINGS + REMINDERS */}
                  {activeTab === 'settings' && (
                    <div className="space-y-8">
                      <section className="grid gap-4 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
                        <div className="border-b border-[var(--line)] pb-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Name
                          </p>
                          <p className="mt-1 text-[14.5px] font-medium text-[var(--ink)]">{user?.name}</p>
                        </div>
                        <div className="border-b border-[var(--line)] pb-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Reminder Destination Email
                          </p>
                          <p className="mt-1 text-[14.5px] font-medium text-[var(--ink)]">{user?.email}</p>
                        </div>
                        <div className="border-b border-[var(--line)] pb-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Timezone
                          </p>
                          <p className="font-mono-time mt-1 text-[14px] text-[var(--ink)]">
                            {user?.timezone || 'Asia/Kolkata'}
                          </p>
                        </div>
                        <div className="border-b border-[var(--line)] pb-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Preferred Language
                          </p>
                          <p className="mt-1 text-[14.5px] capitalize text-[var(--ink)]">
                            {user?.preferredLanguage || 'english'}
                          </p>
                        </div>
                      </section>

                      <section>
                        <h2 className="font-serif-editorial border-b border-[var(--line)] pb-2 text-[19px] font-medium text-[var(--ink)]">
                          Scheduled Email Reminders
                        </h2>
                        {reminders.length === 0 ? (
                          <p className="py-6 text-[13.5px] text-[var(--muted)]">
                            No email reminders scheduled yet.
                          </p>
                        ) : (
                          <div>
                            {reminders.map((rem) => (
                              <div
                                key={rem._id}
                                className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] py-3"
                              >
                                <div>
                                  <p className="text-[14px] font-medium text-[var(--ink)]">
                                    {rem.commitmentId?.title || 'Commitment'}
                                  </p>
                                  <p className="font-mono-time mt-0.5 text-[12px] text-[var(--muted)]">
                                    {new Date(rem.scheduledAt).toLocaleString()} &middot;{' '}
                                    <span className="capitalize">{rem.status}</span>
                                  </p>
                                </div>
                                {rem.status === 'scheduled' && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelReminder(rem._id)}
                                    className="rounded-[4px] border border-[var(--line)] px-3 py-1 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--accent)]"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </>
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
      </main>
    </div>
  );
}
