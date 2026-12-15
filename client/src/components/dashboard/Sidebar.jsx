import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  FileText,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '../common/BrandLogo';

const NAV_ITEMS = [
  { id: 'today', label: 'Today', icon: Calendar },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'all', label: 'All Commitments', icon: FileText },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onTabChange,
  user,
  theme,
  onToggleTheme,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  async function handleLogoutClick() {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  }

  const SidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface)] select-none">
      <div>
        <div className="px-5 py-6">
          <BrandLogo size="sm" />
        </div>

        <nav className="mt-1 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 border-l-[3px] px-5 py-2.5 text-[13.5px] font-medium transition-colors duration-150 ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--surface-hover)]/75 text-[var(--accent)]'
                    : 'border-transparent text-[var(--ink)]/85 hover:bg-[var(--surface-hover)]/45 hover:text-[var(--ink)]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                  }`}
                  strokeWidth={1.75}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls */}
      <div className="border-t border-[var(--line)]">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center gap-2.5 px-5 py-3 text-[13px] font-medium text-[var(--ink)]/85 transition-colors hover:bg-[var(--surface-hover)]/50"
        >
          {theme === 'dark' ? (
            <Moon className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
          ) : (
            <Sun className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
          )}
          <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        <div className="relative border-t border-[var(--line)] px-4 py-3" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 text-left transition-opacity hover:opacity-90"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A89F91] text-xs font-semibold text-white">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-[var(--ink)]">{user?.name}</p>
                <p className="truncate text-[11px] text-[var(--muted)]">{user?.email}</p>
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
          </button>

          {profileMenuOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 rounded-[5px] border border-[var(--line)] bg-[var(--bg)] p-1.5 shadow-sm">
              <button
                type="button"
                onClick={handleLogoutClick}
                disabled={loggingOut}
                className="flex w-full items-center gap-2 rounded-[4px] px-3 py-2 text-[13px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--surface)] disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet Fixed Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-52 lg:w-56 md:flex-col md:border-r md:border-[var(--line)]">
        {SidebarBody}
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-4 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-[4px] p-1.5 text-[var(--ink)] hover:bg-[var(--surface-hover)]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={() => onTabChange('calendar')}
          aria-label="View calendar"
          className="rounded-[4px] p-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <CalendarDays className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-[#1F1B16]/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-64 max-w-[82vw] flex-col border-r border-[var(--line)] bg-[var(--surface)]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-[4px] p-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
