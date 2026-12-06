import {
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../hooks/useAuth';

export function DashboardLayout({
  activeTab,
  onTabChange,
  counts = { today: 0, upcoming: 0 },
  children,
}) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = [
    { id: 'today', label: 'Today', icon: Sun, count: counts.today },
    { id: 'upcoming', label: 'Upcoming', icon: Clock, count: counts.upcoming },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'all', label: 'All commitments', icon: Layers },
    { id: 'completed', label: 'Completed', icon: CheckCircle2 },
    { id: 'reminders', label: 'Reminders', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeLabel = navItems.find((item) => item.id === activeTab)?.label || 'Today';

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  function renderSidebarContent(isCollapsed = false) {
    return (
      <div className="flex h-full flex-col justify-between bg-[#FAFAF8]">
        <div>
          {/* Top Brand + Collapse Toggle */}
          <div
            className={`flex items-center py-4 ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            {isCollapsed ? (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5558C9] text-white transition-colors hover:bg-[#4649B0]"
              >
                <Check className="h-4 w-4" strokeWidth={2.5} />
              </button>
            ) : (
              <>
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                  className="hidden rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#EAEAEA]/60 hover:text-[#242424] lg:inline-flex"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {isCollapsed && (
            <div className="mb-2 flex justify-center">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#EAEAEA]/60 hover:text-[#242424]"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          <nav className="mt-1 space-y-0.5 px-2.5" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative flex w-full items-center rounded-lg py-2 text-[13.5px] font-medium transition-colors ${
                    isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } ${
                    isActive
                      ? 'bg-[#EEF0FA] text-[#5558C9]'
                      : 'text-[#4B4B4B] hover:bg-[#F1F1EE] hover:text-[#242424]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#5558C9]' : 'text-[#737373]'}`}
                      strokeWidth={1.9}
                    />
                    {!isCollapsed && <span>{item.label}</span>}
                  </span>

                  {!isCollapsed && typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono-meta rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                        isActive ? 'bg-white/80 text-[#5558C9]' : 'text-[#737373]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}

                  {isCollapsed && typeof item.count === 'number' && item.count > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#5558C9]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div className="border-t border-[#EAEAEA] p-3">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-2">
              <span
                title={`${user?.name} (${user?.email})`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF0FA] text-xs font-semibold text-[#5558C9]"
              >
                {initials}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#EAEAEA]/60 hover:text-[#242424] disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF0FA] text-xs font-semibold text-[#5558C9]">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-[#242424]">{user?.name}</p>
                  <p className="truncate text-[11px] text-[#737373]">{user?.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Sign out"
                aria-label="Sign out"
                className="shrink-0 rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#EAEAEA]/60 hover:text-[#242424] disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] lg:flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden transition-all duration-200 lg:fixed lg:inset-y-0 lg:flex lg:flex-col lg:border-r lg:border-[#EAEAEA] lg:bg-[#FAFAF8] ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-60'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#242424]/25 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-68 max-w-[82vw] flex-col border-r border-[#EAEAEA] bg-[#FAFAF8] shadow-lg">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#737373] hover:bg-[#EAEAEA]/60 hover:text-[#242424]"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex min-h-screen flex-1 flex-col bg-[#FFFFFF] transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-60'
        }`}
      >
        {/* Mobile Top App Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAEAEA] bg-[#FFFFFF]/95 px-4 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-[#4B4B4B] hover:bg-[#FAFAF8]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5558C9] text-white">
                <Calendar className="h-3.5 w-3.5" />
              </span>
              <span className="text-[15px] font-semibold text-[#242424]">{activeLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('calendar')}
            aria-label="Open calendar view"
            className={`rounded-md p-1.5 transition-colors ${
              activeTab === 'calendar'
                ? 'bg-[#EEF0FA] text-[#5558C9]'
                : 'text-[#6B6B6B] hover:bg-[#FAFAF8]'
            }`}
          >
            <CalendarDays className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-8 sm:py-8 lg:pb-10">{children}</main>
      </div>
    </div>
  );
}
