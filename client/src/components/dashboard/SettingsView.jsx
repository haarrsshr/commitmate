export function SettingsView({
  user,
  themePreference,
  onThemePreferenceChange,
  reminders,
  onCancelReminder,
}) {
  return (
    <div className="max-w-3xl space-y-8">
      {/* Account */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Account
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Name
            </p>
            <p className="mt-1 text-[14px] font-medium text-[var(--ink)]">{user?.name}</p>
          </div>
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Email
            </p>
            <p className="mt-1 text-[14px] font-medium text-[var(--ink)]">{user?.email}</p>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Notifications
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Email Reminders
            </p>
            <p className="mt-1 text-[14px] text-[var(--ink)]">
              {user?.preferences?.emailReminders ? 'Enabled' : 'Paused'}
            </p>
          </div>
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Default Reminder Duration
            </p>
            <p className="font-mono-time mt-1 text-[14px] text-[var(--ink)]">
              {user?.preferences?.defaultReminderMinutes ?? 30} minutes before
            </p>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Preferences
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Language
            </p>
            <p className="mt-1 text-[14px] capitalize text-[var(--ink)]">
              {user?.preferredLanguage || 'english'}
            </p>
          </div>
          <div className="border-b border-[var(--line)] pb-3">
            <p className="text-[11.5px] font-medium uppercase tracking-wider text-[var(--muted)]">
              Timezone
            </p>
            <p className="font-mono-time mt-1 text-[14px] text-[var(--ink)]">
              {user?.timezone || 'Asia/Kolkata'}
            </p>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Appearance
        </h2>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Choose how CommitMate looks across your devices.
        </p>
        <div className="mt-3 inline-flex rounded-md border border-[var(--line)] bg-[var(--sidebar-bg)] p-1">
          {[
            { id: 'light', label: 'Light Mode' },
            { id: 'dark', label: 'Dark Mode' },
            { id: 'system', label: 'System' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onThemePreferenceChange(opt.id)}
              className={`rounded px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                themePreference === opt.id
                  ? 'bg-[var(--bg)] text-[var(--accent)] shadow-2xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Scheduled Reminders */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Scheduled Email Reminders
        </h2>
        {reminders.length === 0 ? (
          <p className="py-4 text-[13.5px] text-[var(--muted)]">
            No email reminders scheduled yet.
          </p>
        ) : (
          <div className="mt-2">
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
                    onClick={() => onCancelReminder(rem._id)}
                    className="rounded-md border border-[var(--line-strong)] px-3 py-1 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--danger)]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Privacy */}
      <section className="border-t border-[var(--line)] pt-5">
        <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
          Privacy
        </h2>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Your commitments and reminder logs are scoped exclusively to your account via HTTP-only
          session authentication.
        </p>
      </section>
    </div>
  );
}
