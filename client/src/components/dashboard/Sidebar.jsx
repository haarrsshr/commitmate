import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Home,
  ListTodo,
  LogIn,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '../common/BrandLogo';

const NAV_ITEMS = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'all', label: 'All Commitments', icon: ListTodo },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  user,
  theme,
  onToggleTheme,
  onSignIn,
  onLogout,
}) {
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
  const isDark = theme === 'dark';

  async function handleLogoutClick() {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <aside
      aria-label="Sidebar navigation"
      className={`hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:justify-between md:border-r md:border-[var(--line)] md:bg-[var(--sidebar-bg)] transition-[width] duration-200 ease-out ${
        collapsed ? 'md:w-[72px]' : 'md:w-[256px]'
      }`}
    >
      {/* Top: Brand + Collapse Toggle + Navigation */}
      <div>
        <div
          className={`flex items-center py-5 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <BrandLogo size="sm" showTagline={!collapsed} compact={collapsed} />
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="mb-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="rounded-md p-1.5 text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="mt-2 space-y-1 px-2.5" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex w-full items-center rounded-md py-2.5 text-[13.5px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink)]/85 hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                }`}
              >
                {/* Narrow sage active indicator */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                  }`}
                  strokeWidth={1.8}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}

                {/* Accessible hover tooltip in collapsed mode */}
                {collapsed && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-md border border-[var(--line-strong)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
                  >
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Theme Toggle + User Profile */}
      <div className="border-t border-[var(--line)]">
        {/* Theme Switch */}
        <div className={`px-3 py-3 ${collapsed ? 'flex justify-center' : ''}`}>
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="group relative flex h-9 w-9 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
            >
              {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-md border border-[var(--line-strong)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
              >
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleTheme}
              role="switch"
              aria-checked={isDark}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium text-[var(--ink)]/85 transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
                ) : (
                  <Sun className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
                )}
                <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  isDark ? 'bg-[var(--accent)]' : 'bg-[var(--line-strong)]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-200 ${
                    isDark ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </span>
            </button>
          )}
        </div>

        {/* User Profile Row or Guest Sign In */}
        <div
          className={`relative border-t border-[var(--line)] py-3 ${
            collapsed ? 'flex justify-center px-2' : 'px-4'
          }`}
          ref={profileRef}
        >
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                title={collapsed ? `${user?.name} (${user?.email})` : undefined}
                aria-label="Account menu"
                className={`flex items-center text-left transition-opacity hover:opacity-90 ${
                  collapsed ? 'justify-center' : 'w-full justify-between gap-2'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white">
                    {initial}
                  </span>
                  {!collapsed && (
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[var(--ink)]">
                        {user?.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--muted)]">{user?.email}</p>
                    </div>
                  )}
                </div>
                {!collapsed && <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />}
              </button>

              {profileMenuOpen && (
                <div
                  className={`absolute bottom-full z-50 mb-2 rounded-md border border-[var(--line-strong)] bg-[var(--bg)] p-1.5 shadow-sm ${
                    collapsed ? 'left-3 w-44' : 'left-3 right-3'
                  }`}
                >
                  {collapsed && (
                    <div className="border-b border-[var(--line)] px-2.5 py-1.5">
                      <p className="truncate text-xs font-medium text-[var(--ink)]">{user?.name}</p>
                      <p className="truncate text-[11px] text-[var(--muted)]">{user?.email}</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-[13px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--surface)] disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              title={collapsed ? 'Sign in' : undefined}
              aria-label="Sign in"
              className={`flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] ${
                collapsed ? 'h-9 w-9' : 'w-full px-3 py-2'
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign in</span>}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
