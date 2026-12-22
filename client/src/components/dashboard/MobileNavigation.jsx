import {
  Calendar,
  CheckCircle2,
  Home,
  ListTodo,
  LogIn,
  LogOut,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

const MOBILE_TABS = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'all', label: 'All', icon: ListTodo },
  { id: 'completed', label: 'Done', icon: CheckCircle2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function MobileNavigation({
  activeTab,
  onTabChange,
  isAuthenticated,
  theme,
  onToggleTheme,
  onSignIn,
  onLogout,
}) {
  const isDark = theme === 'dark';

  return (
    <>
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--bg)]/95 px-4 backdrop-blur-sm md:hidden">
        <BrandLogo size="sm" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="rounded-md p-2 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              className="rounded-md p-2 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="ml-1 rounded-md bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--line)] bg-[var(--sidebar-bg)]/95 backdrop-blur-sm md:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={isActive ? 2.2 : 1.75} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
