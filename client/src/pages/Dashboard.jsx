import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertBanner } from '../components/common/AlertBanner';
import { AuthModal } from '../components/common/AuthModal';
import { CalendarView } from '../components/dashboard/CalendarView';
import { CommitmentDetails } from '../components/dashboard/CommitmentDetails';
import { CommitmentList } from '../components/dashboard/CommitmentList';
import { CommitmentRow } from '../components/dashboard/CommitmentRow';
import { CompletedEmptyState } from '../components/dashboard/CompletedEmptyState';
import { ConfirmationPreview } from '../components/dashboard/ConfirmationPreview';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { EditCommitmentModal } from '../components/dashboard/EditCommitmentModal';
import { MobileNavigation } from '../components/dashboard/MobileNavigation';
import { QuickAdd } from '../components/dashboard/QuickAdd';
import { QuickStats } from '../components/dashboard/QuickStats';
import { ReminderPopupModal } from '../components/dashboard/ReminderPopupModal';
import { SettingsView } from '../components/dashboard/SettingsView';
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
  return { now, startOfToday, endOfToday };
}

function resolveEffectiveTheme(preference) {
  if (preference === 'system' && typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return preference === 'dark' ? 'dark' : 'light';
}

function readAckList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const FOLLOWUP_DELAY_MS = 30 * 60 * 1000;
const MAX_POPUP_AGE_MS = 24 * 60 * 60 * 1000;

export function Dashboard() {
  const { user, isAuthenticated, logout } = useAuth();
  const firstName = user?.name?.split(' ')[0] || '';

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('commitmate_sidebar_collapsed') === 'true';
    }
    return false;
  });

  function handleToggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('commitmate_sidebar_collapsed', String(next));
      return next;
    });
  }

  const [themePreference, setThemePreference] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('commitmate_theme') || 'light';
    }
    return 'light';
  });

  const effectiveTheme = resolveEffectiveTheme(themePreference);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    localStorage.setItem('commitmate_theme', themePreference);
  }, [effectiveTheme, themePreference]);

  const [activeTab, setActiveTab] = useState('today');
  const [previewState, setPreviewState] = useState(null);
  const [parsingAi, setParsingAi] = useState(false);
  const [commitments, setCommitments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('soonest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommitment, setSelectedCommitment] = useState(null);
  const [editingCommitment, setEditingCommitment] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [ackSentIds, setAckSentIds] = useState(() =>
    readAckList('commitmate_ack_sent_reminders')
  );
  const [ackFollowupIds, setAckFollowupIds] = useState(() =>
    readAckList('commitmate_ack_followup_reminders')
  );
  const [popupTick, setPopupTick] = useState(() => Date.now());

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setCommitments([]);
      setReminders([]);
      setLoading(false);
      return;
    }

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
  }, [isAuthenticated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll reminders every 10s while visible and tick for 30-min follow-up checks
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const syncReminders = () => {
      if (document.visibilityState !== 'visible') return;
      setPopupTick(Date.now());
      fetchReminders().then(setReminders).catch(() => {});
    };

    const interval = setInterval(syncReminders, 10_000);
    document.addEventListener('visibilitychange', syncReminders);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncReminders);
    };
  }, [isAuthenticated]);

  function markAck(key, id, setter) {
    setter((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev.slice(-100), id];
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    });
  }

  async function handleDismissSentPopup(reminder) {
    markAck('commitmate_ack_sent_reminders', reminder._id, setAckSentIds);
  }

  async function handleFollowupComplete(reminder, commitment) {
    const prevCommitments = commitments;
    setCommitments((prev) =>
      prev.map((c) =>
        c._id === commitment._id ? { ...c, status: 'completed', markedOverdueAt: null } : c
      )
    );
    markAck('commitmate_ack_sent_reminders', reminder._id, setAckSentIds);
    markAck('commitmate_ack_followup_reminders', reminder._id, setAckFollowupIds);

    try {
      const updated = await updateCommitment(commitment._id, { status: 'completed' });
      if (updated) {
        setCommitments((prev) => prev.map((c) => (c._id === commitment._id ? updated : c)));
      }
    } catch (err) {
      setCommitments(prevCommitments);
      setError(getApiErrorMessage(err, 'Failed to update commitment status.'));
    }
  }

  async function handleFollowupOverdue(reminder, commitment) {
    const prevCommitments = commitments;
    const overdueIso = new Date().toISOString();
    setCommitments((prev) =>
      prev.map((c) => (c._id === commitment._id ? { ...c, markedOverdueAt: overdueIso } : c))
    );
    markAck('commitmate_ack_sent_reminders', reminder._id, setAckSentIds);
    markAck('commitmate_ack_followup_reminders', reminder._id, setAckFollowupIds);

    try {
      const updated = await updateCommitment(commitment._id, { markedOverdueAt: overdueIso });
      if (updated) {
        setCommitments((prev) => prev.map((c) => (c._id === commitment._id ? updated : c)));
      }
    } catch (err) {
      setCommitments(prevCommitments);
      setError(getApiErrorMessage(err, 'Failed to mark commitment overdue.'));
    }
  }

  function requireAuthForAction(action) {
    if (isAuthenticated) return true;
    setPendingAction(action);
    setAuthModalOpen(true);
    return false;
  }

  async function handleReviewWithAi(text) {
    if (!requireAuthForAction({ type: 'review', text })) return;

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
    if (!requireAuthForAction({ type: 'voice', audioBase64, mimeType })) return;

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

  function handleOpenManual(text = '', date = '') {
    if (!requireAuthForAction({ type: 'manual', text, date })) return;
    setPreviewState({ text, parsed: null, date, source: 'manual', aiNotice: '' });
  }

  async function handleAuthSuccess() {
    setAuthModalOpen(false);
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;

    if (action.type === 'manual') {
      setPreviewState({
        text: action.text || '',
        parsed: null,
        date: action.date || '',
        source: 'manual',
        aiNotice: '',
      });
      return;
    }

    if (action.type === 'review') {
      if (!action.text) {
        setPreviewState({ text: '', parsed: null, source: 'manual', aiNotice: '' });
        return;
      }
      setParsingAi(true);
      try {
        const data = await parseCommitmentText(action.text);
        setPreviewState({
          text: action.text,
          parsed: data?.parsed || null,
          source: 'text',
          aiNotice: '',
        });
      } catch (err) {
        setPreviewState({
          text: action.text,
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
      return;
    }

    if (action.type === 'voice') {
      setParsingAi(true);
      try {
        const data = await parseCommitmentAudio({
          audioBase64: action.audioBase64,
          mimeType: action.mimeType,
        });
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
      if (selectedCommitment?._id === id) {
        setSelectedCommitment(updated);
      }
      fetchReminders().then(setReminders).catch(() => {});
    }
  }

  async function handleToggleComplete(item) {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    const prevCommitments = commitments;
    const optimistic = {
      ...item,
      status: nextStatus,
      ...(nextStatus === 'completed' ? { markedOverdueAt: null } : {}),
    };

    setError('');
    setCommitments((prev) => prev.map((c) => (c._id === item._id ? optimistic : c)));
    if (selectedCommitment?._id === item._id) {
      setSelectedCommitment(optimistic);
    }

    try {
      const updated = await updateCommitment(item._id, { status: nextStatus });
      if (updated) {
        setCommitments((prev) => prev.map((c) => (c._id === item._id ? updated : c)));
        if (selectedCommitment?._id === item._id) {
          setSelectedCommitment(updated);
        }
      }
    } catch (err) {
      setCommitments(prevCommitments);
      if (selectedCommitment?._id === item._id) {
        setSelectedCommitment(item);
      }
      setError(getApiErrorMessage(err, 'Failed to update commitment status.'));
    }
  }

  async function handleDelete(id) {
    const prevCommitments = commitments;
    const prevSelected = selectedCommitment;
    setError('');
    setCommitments((prev) => prev.filter((item) => item._id !== id));
    if (selectedCommitment?._id === id) {
      setSelectedCommitment(null);
    }

    try {
      await deleteCommitment(id);
    } catch (err) {
      setCommitments(prevCommitments);
      setSelectedCommitment(prevSelected);
      setError(getApiErrorMessage(err, 'Failed to delete commitment.'));
    }
  }

  async function handleCancelReminder(reminderId) {
    const prevReminders = reminders;
    setError('');
    setReminders((prev) =>
      prev.map((r) => (r._id === reminderId ? { ...r, status: 'cancelled' } : r))
    );

    try {
      const updated = await cancelReminder(reminderId);
      if (updated) {
        setReminders((prev) =>
          prev.map((r) => (r._id === reminderId ? { ...r, status: updated.status } : r))
        );
      }
    } catch (err) {
      setReminders(prevReminders);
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
    const { now, startOfToday, endOfToday } = getDateBoundaries();
    const todayList = [];
    const upcomingList = [];
    const completedList = [];
    let overdueCount = 0;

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
      if (Boolean(item.markedOverdueAt) || d < now) {
        overdueCount += 1;
      }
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

    return {
      todayList,
      upcomingList,
      completedList,
      stats: {
        total: commitments.filter((c) => c.status !== 'cancelled').length,
        completed: completedList.length,
        overdue: overdueCount,
      },
    };
  }, [commitments]);

  const todayPendingCount = useMemo(
    () => buckets.todayList.filter((item) => item.status === 'pending').length,
    [buckets.todayList]
  );

  const filteredAllCommitments = useMemo(() => {
    const now = new Date();
    const q = searchQuery.trim().toLowerCase();

    const filtered = commitments.filter((item) => {
      if (statusFilter === 'completed' && item.status !== 'completed') return false;
      if (statusFilter === 'upcoming') {
        if (item.status !== 'pending' || !item.startAt || new Date(item.startAt) < now) {
          return false;
        }
      }
      if (statusFilter === 'overdue') {
        const isItemOverdue =
          item.status === 'pending' &&
          (Boolean(item.markedOverdueAt) ||
            (Boolean(item.startAt) && new Date(item.startAt) < now));
        if (!isItemOverdue) {
          return false;
        }
      }
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const inTitle = item.title?.toLowerCase().includes(q);
        const inDesc = item.description?.toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (!a.startAt && !b.startAt) return 0;
      if (!a.startAt) return 1;
      if (!b.startAt) return -1;
      return new Date(a.startAt) - new Date(b.startAt);
    });
  }, [commitments, statusFilter, typeFilter, sortBy, searchQuery]);

  const activeReminderPopup = useMemo(() => {
    if (!isAuthenticated || commitments.length === 0 || reminders.length === 0) {
      return null;
    }

    const commitmentMap = new Map(commitments.map((c) => [c._id, c]));

    // Priority 1: 30-minute follow-up check-in
    for (const rem of reminders) {
      if (rem.status !== 'sent' || !rem.sentAt) continue;
      const elapsed = popupTick - new Date(rem.sentAt).getTime();
      if (elapsed < FOLLOWUP_DELAY_MS || elapsed > MAX_POPUP_AGE_MS) continue;
      if (ackFollowupIds.includes(rem._id)) continue;

      const cId = typeof rem.commitmentId === 'object' ? rem.commitmentId?._id : rem.commitmentId;
      const commitment = commitmentMap.get(cId);
      if (commitment && commitment.status === 'pending' && !commitment.markedOverdueAt) {
        return { mode: 'followup', reminder: rem, commitment };
      }
    }

    // Priority 2: Email reminder sent notification
    for (const rem of reminders) {
      if (rem.status !== 'sent' || !rem.sentAt) continue;
      const elapsed = popupTick - new Date(rem.sentAt).getTime();
      if (elapsed < 0 || elapsed > MAX_POPUP_AGE_MS) continue;
      if (ackSentIds.includes(rem._id)) continue;

      const cId = typeof rem.commitmentId === 'object' ? rem.commitmentId?._id : rem.commitmentId;
      const commitment = commitmentMap.get(cId);
      if (commitment && commitment.status === 'pending') {
        return { mode: 'sent', reminder: rem, commitment };
      }
    }

    return null;
  }, [isAuthenticated, commitments, reminders, ackSentIds, ackFollowupIds, popupTick]);

  const tabTitles = {
    today: null,
    calendar: { title: 'Calendar', subtitle: 'Plan your month, week, and day.' },
    all: {
      title: 'All Commitments',
      subtitle: 'View and manage all your commitments in one place.',
    },
    completed: { title: 'Completed', subtitle: 'Commitments you have already finished.' },
    settings: {
      title: 'Settings',
      subtitle: 'Account, notifications, preferences, and appearance.',
    },
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--ink)]">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setPreviewState(null);
          setActiveTab(tab);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        user={user}
        theme={effectiveTheme}
        onToggleTheme={() =>
          setThemePreference(effectiveTheme === 'light' ? 'dark' : 'light')
        }
        onSignIn={() => setAuthModalOpen(true)}
        onLogout={logout}
      />

      <MobileNavigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          setPreviewState(null);
          setActiveTab(tab);
        }}
        isAuthenticated={isAuthenticated}
        theme={effectiveTheme}
        onToggleTheme={() =>
          setThemePreference(effectiveTheme === 'light' ? 'dark' : 'light')
        }
        onSignIn={() => setAuthModalOpen(true)}
        onLogout={logout}
      />

      <main
        className={`min-h-screen px-4 py-6 pb-24 transition-[padding-left] duration-200 ease-out sm:px-8 md:py-10 md:pb-12 ${
          sidebarCollapsed ? 'md:pl-[104px] lg:pl-[116px]' : 'md:pl-[288px] lg:pl-[300px]'
        } lg:pr-12`}
      >
        <div className="mx-auto max-w-6xl space-y-7">
          {previewState !== null ? (
            <ConfirmationPreview
              initialText={previewState.text}
              initialParsed={previewState.parsed}
              initialDate={previewState.date || ''}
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
                  onManual={(text) => handleOpenManual(text)}
                  onVoiceCapture={handleVoiceCapture}
                  onVoiceError={(msg) => setError(msg)}
                />
              )}

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--muted)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  <span>Loading your commitments...</span>
                </div>
              ) : (
                <>
                  {/* TODAY */}
                  {activeTab === 'today' && (
                    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                      <div className="space-y-9 lg:col-span-8">
                        <TodaysCommitments
                          commitments={buckets.todayList}
                          reminderByCommitmentId={reminderByCommitmentId}
                          timezone={user?.timezone}
                          onViewCalendar={() => setActiveTab('calendar')}
                          onSelect={setSelectedCommitment}
                          onToggleComplete={handleToggleComplete}
                          onEdit={setEditingCommitment}
                          onDelete={handleDelete}
                        />

                        <UpcomingSection
                          commitments={buckets.upcomingList}
                          timezone={user?.timezone}
                          onViewAll={() => setActiveTab('all')}
                          onSelect={setSelectedCommitment}
                        />
                      </div>

                      <div className="space-y-6 lg:col-span-4">
                        <CompletedEmptyState allDoneToday={todayPendingCount === 0} />
                        <QuickStats
                          total={buckets.stats.total}
                          completed={buckets.stats.completed}
                          overdue={buckets.stats.overdue}
                        />
                      </div>
                    </div>
                  )}

                  {/* CALENDAR */}
                  {activeTab === 'calendar' && (
                    <CalendarView
                      commitments={commitments}
                      reminderByCommitmentId={reminderByCommitmentId}
                      timezone={user?.timezone}
                      onSelect={setSelectedCommitment}
                      onToggleComplete={handleToggleComplete}
                      onEdit={setEditingCommitment}
                      onDelete={handleDelete}
                      onAddForDate={(dateStr) => handleOpenManual('', dateStr)}
                    />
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
                      sortBy={sortBy}
                      searchQuery={searchQuery}
                      onStatusFilterChange={setStatusFilter}
                      onTypeFilterChange={setTypeFilter}
                      onSortChange={setSortBy}
                      onSearchChange={setSearchQuery}
                      onAddNew={() => handleOpenManual('')}
                      onSelect={setSelectedCommitment}
                      onToggleComplete={handleToggleComplete}
                      onEdit={setEditingCommitment}
                      onDelete={handleDelete}
                    />
                  )}

                  {/* COMPLETED */}
                  {activeTab === 'completed' && (
                    <div>
                      {buckets.completedList.length === 0 ? (
                        <div className="border-t border-b border-[var(--line)] py-12 text-center">
                          <p className="text-[14px] text-[var(--muted)]">
                            No completed commitments yet. Finished items will appear here.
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
                              onSelect={setSelectedCommitment}
                              onToggleComplete={handleToggleComplete}
                              onEdit={setEditingCommitment}
                              onDelete={handleDelete}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SETTINGS */}
                  {activeTab === 'settings' && (
                    <SettingsView
                      user={user}
                      themePreference={themePreference}
                      onThemePreferenceChange={setThemePreference}
                      reminders={reminders}
                      onCancelReminder={handleCancelReminder}
                    />
                  )}
                </>
              )}
            </>
          )}

          {selectedCommitment && (
            <CommitmentDetails
              commitment={selectedCommitment}
              reminder={reminderByCommitmentId.get(selectedCommitment._id)}
              timezone={user?.timezone}
              onClose={() => setSelectedCommitment(null)}
              onToggleComplete={handleToggleComplete}
              onEdit={setEditingCommitment}
              onDelete={handleDelete}
            />
          )}

          {editingCommitment && (
            <EditCommitmentModal
              commitment={editingCommitment}
              reminder={reminderByCommitmentId.get(editingCommitment._id)}
              onClose={() => setEditingCommitment(null)}
              onSave={handleSaveEdit}
            />
          )}

          <AuthModal
            isOpen={authModalOpen}
            onClose={() => {
              setAuthModalOpen(false);
              setPendingAction(null);
            }}
            onSuccess={handleAuthSuccess}
          />

          <ReminderPopupModal
            popup={activeReminderPopup}
            userEmail={user?.email}
            timezone={user?.timezone}
            onDismissSent={handleDismissSentPopup}
            onConfirmComplete={handleFollowupComplete}
            onMarkOverdue={handleFollowupOverdue}
          />
        </div>
      </main>
    </div>
  );
}
