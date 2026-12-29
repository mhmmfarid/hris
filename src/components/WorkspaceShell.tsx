import { useState, type ReactNode } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  LayoutDashboard,
  LogIn,
  Mail,
  Menu,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AppScreen, Employee, PortalRole, WorkspaceAccount } from '../types/hr';
import { Avatar } from './Avatar';

interface WorkspaceShellProps {
  currentScreen: AppScreen;
  portalRole: PortalRole;
  workspace: WorkspaceAccount;
  currentUser: Employee;
  pendingLeavesCount: number;
  pendingCorrectionsCount: number;
  breadcrumb: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  onNavigate: (screen: AppScreen) => void;
  onSwitchRole: (role: PortalRole) => void;
  children: ReactNode;
}

export function WorkspaceShell({
  currentScreen,
  portalRole,
  workspace,
  currentUser,
  pendingLeavesCount,
  pendingCorrectionsCount,
  breadcrumb,
  primaryAction,
  onNavigate,
  onSwitchRole,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mainNavItems: {
    screen: AppScreen;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
    hrOnly?: boolean;
  }[] = [
    {
      screen: portalRole === 'hr' ? 'hr-dashboard' : 'employee-dashboard',
      label: portalRole === 'hr' ? 'Beranda HR' : 'Beranda Karyawan',
      icon: LayoutDashboard,
    },
    {
      screen: 'employee-management',
      label: 'Manajemen Karyawan',
      icon: Users,
      hrOnly: true,
    },
    {
      screen: 'leave-requests',
      label: 'Pengajuan Cuti',
      icon: CalendarClock,
      count: portalRole === 'hr' ? pendingLeavesCount : undefined,
    },
    {
      screen: 'attendance-detail',
      label: 'Detail & Koreksi Absensi',
      icon: ClipboardCheck,
      count: portalRole === 'hr' ? pendingCorrectionsCount : undefined,
    },
  ];

  const onboardingLinks: { screen: AppScreen; label: string; icon: typeof Mail }[] = [
    { screen: 'register', label: 'Daftar Ruang Kerja', icon: UserPlus },
    { screen: 'gmail-activation', label: 'Gmail: Aktivasi Akun', icon: Mail },
    { screen: 'account-active', label: 'Status Akun Aktif', icon: CheckCircle2 },
    { screen: 'gmail-credentials', label: 'Gmail: Kredensial Login', icon: KeyRound },
    { screen: 'login', label: 'Masuk Ruang Kerja', icon: LogIn },
  ];

  const handleNavClick = (screen: AppScreen) => {
    onNavigate(screen);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick(portalRole === 'hr' ? 'hr-dashboard' : 'employee-dashboard')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
        >
          LokaHR
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-2 text-slate-500 hover:text-slate-900 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Workspace identity & portal role switcher */}
      <div className="px-4 py-4 border-b border-slate-200 space-y-3">
        <div>
          <p className="text-xs font-medium text-slate-500 truncate">{workspace.companyName}</p>
          <p className="text-xs font-mono text-slate-400 truncate mt-0.5">{workspace.subdomain}.lokahr.id</p>
        </div>

        <div
          role="group"
          aria-label="Pilih portal peran"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => {
              onSwitchRole('hr');
              setMobileMenuOpen(false);
            }}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              portalRole === 'hr'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Admin HR
          </button>
          <button
            type="button"
            onClick={() => {
              onSwitchRole('employee');
              setMobileMenuOpen(false);
            }}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              portalRole === 'employee'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Karyawan
          </button>
        </div>
      </div>

      {/* Primary Workspace Menu */}
      <nav aria-label="Menu utama ruang kerja" className="px-3 py-4 flex-1 overflow-y-auto space-y-6">
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-xs font-medium text-slate-500">Menu Ruang Kerja</p>
          {mainNavItems
            .filter((item) => !item.hrOnly || portalRole === 'hr')
            .map((item) => {
              const Icon = item.icon;
              const isActive =
                currentScreen === item.screen ||
                (item.screen === 'hr-dashboard' && currentScreen === 'hr-dashboard') ||
                (item.screen === 'employee-dashboard' && currentScreen === 'employee-dashboard');
              return (
                <button
                  key={item.screen}
                  type="button"
                  onClick={() => handleNavClick(item.screen)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="text-xs font-mono tabular-nums text-amber-700 font-semibold shrink-0">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Onboarding & Email Prototype Flow */}
        <div className="pt-4 border-t border-slate-200 space-y-1">
          <p className="px-2.5 pb-1 text-xs font-medium text-slate-500">Alur Daftar & Email Gmail</p>
          {onboardingLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => handleNavClick(item.screen)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Signed-in user footer */}
      <div className="p-4 border-t border-slate-200 flex items-center gap-3 shrink-0">
        <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-900 truncate">{currentUser.name}</p>
          <p className="text-xs text-slate-500 truncate">
            {portalRole === 'hr' ? 'Admin HR' : currentUser.roleTitle}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Tutup latar menu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-slate-900/40"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 truncate hidden sm:inline">{workspace.companyName}</span>
              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap tabular-nums">
              Senin, 28 Des 2026
            </span>
            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
