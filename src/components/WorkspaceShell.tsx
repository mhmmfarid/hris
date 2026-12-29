import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { AppNotification, AppScreen, Employee, Tenant, UserRole } from '../types/hr';
import { Avatar } from './Avatar';
import { BrandLogo } from './BrandLogo';

interface WorkspaceShellProps {
  currentScreen: AppScreen;
  activeRole: UserRole;
  tenants: Tenant[];
  activeTenant: Tenant;
  currentUser: Employee | null;
  notifications: AppNotification[];
  pendingApprovalsCount: number;
  pageTitle: string;
  onNavigate: (screen: AppScreen) => void;
  onSwitchTenant: (tenantId: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onMarkNotificationRead: (id: string) => void;
  onLogout: () => void;
  children: ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  tenant_admin: 'Tenant Admin',
  hr: 'HR',
  manager: 'Manager',
  employee: 'Employee',
  platform_admin: 'Platform Admin',
};

export function WorkspaceShell({
  currentScreen,
  activeRole,
  tenants,
  activeTenant,
  currentUser,
  notifications,
  pendingApprovalsCount,
  pageTitle,
  onNavigate,
  onSwitchTenant,
  onSwitchRole,
  onMarkNotificationRead,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const isPlatform = activeRole === 'platform_admin';

  const allNavItems: {
    screen: AppScreen;
    label: string;
    icon: typeof LayoutDashboard;
    roles: UserRole[];
    badge?: number;
  }[] = [
    {
      screen: 'dashboard',
      label: 'Beranda',
      icon: LayoutDashboard,
      roles: ['tenant_admin', 'hr', 'manager', 'employee'],
    },
    {
      screen: 'employees',
      label:
        activeRole === 'manager'
          ? 'Tim Saya'
          : activeRole === 'employee'
          ? 'Profil Saya'
          : 'Karyawan (PIM)',
      icon: Users,
      roles: ['tenant_admin', 'hr', 'manager', 'employee'],
    },
    {
      screen: 'organization',
      label: 'Organisasi',
      icon: Building2,
      roles: ['tenant_admin', 'hr'],
    },
    {
      screen: 'attendance',
      label: 'Kehadiran',
      icon: Clock,
      roles: ['tenant_admin', 'hr', 'manager', 'employee'],
    },
    {
      screen: 'leave',
      label: 'Cuti',
      icon: CalendarClock,
      roles: ['tenant_admin', 'hr', 'manager', 'employee'],
    },
    {
      screen: 'approvals',
      label: 'Persetujuan',
      icon: CheckSquare,
      roles: ['tenant_admin', 'hr', 'manager'],
      badge: pendingApprovalsCount,
    },
    {
      screen: 'reports',
      label: 'Laporan',
      icon: BarChart3,
      roles: ['tenant_admin', 'hr', 'manager'],
    },
    {
      screen: 'settings',
      label: 'Pengaturan & Audit',
      icon: Settings,
      roles: ['tenant_admin', 'hr'],
    },
    {
      screen: 'platform-admin',
      label: 'Platform Tenant',
      icon: Shield,
      roles: ['platform_admin'],
    },
  ];

  const visibleNav = allNavItems.filter(
    (item) =>
      item.roles.includes(activeRole) &&
      (!menuSearch.trim() || item.label.toLowerCase().includes(menuSearch.trim().toLowerCase()))
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNav = (screen: AppScreen) => {
    onNavigate(screen);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white shadow-[2px_0_18px_rgba(30,27,36,0.06)] relative border-r border-[#EFE4EC]">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#EFE4EC] shrink-0">
        <button
          type="button"
          onClick={() => handleNav(isPlatform ? 'platform-admin' : 'dashboard')}
          className="cursor-pointer flex items-center"
        >
          <BrandLogo compact={collapsed} size="md" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 rounded-lg text-[#625B6E] hover:bg-[#F7F2F6]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Signature circular collapse button */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
        className="hidden lg:flex items-center justify-center w-7 h-7 rounded-full bg-[#E60F6B] text-white shadow-md absolute -right-3.5 top-[52px] z-30 hover:bg-[#C40B5B] transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Sidebar Search */}
      {!collapsed && (
        <div className="px-4 pt-4 pb-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A8296] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search"
              aria-label="Cari menu"
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F2F6] border border-transparent focus:border-[#E60F6B] focus:bg-white rounded-full outline-none transition-colors"
            />
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto py-3 pr-3 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.screen;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => handleNav(item.screen)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between gap-2.5 pl-5 pr-4 py-2.5 rounded-r-full text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'oxd-pill-active'
                  : 'text-[#625B6E] hover:bg-[#FDEBF3] hover:text-[#C40B5B]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[#FDEBF3] text-[#E60F6B]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Tenant Context Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-[#EFE4EC] bg-[#FAF7FA] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#625B6E]">
              {isPlatform ? 'Mode Operator SaaS' : 'Tenant Aktif'}
            </span>
            {!isPlatform && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FDEBF3] text-[#C40B5B]">
                {activeTenant.plan}
              </span>
            )}
          </div>
          {!isPlatform ? (
            <select
              aria-label="Ganti tenant aktif"
              value={activeTenant.id}
              onChange={(e) => onSwitchTenant(e.target.value)}
              className="w-full text-xs font-semibold text-[#1E1B24] bg-white border border-[#EFE4EC] rounded-lg px-2.5 py-1.5 outline-none focus:border-[#E60F6B]"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.companyName}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-[#625B6E]">
              Isolasi ketat: Platform Admin tidak dapat membaca data HR tenant.
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7FA] text-[#1E1B24]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen z-20 transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Tutup latar menu"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-slate-900/40"
          />
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Signature Dragon-Fruit Pink Gradient Topbar */}
        <header className="sticky top-0 z-20 oxd-topbar-gradient text-white h-16 px-4 sm:px-6 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">{pageTitle}</h1>
              {!isPlatform && (
                <p className="text-[11px] text-white/85 truncate hidden sm:block">
                  {activeTenant.companyName} • {activeTenant.timezone}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Role Switcher Pill */}
            <select
              aria-label="Ganti peran demo RBAC"
              value={activeRole}
              onChange={(e) => onSwitchRole(e.target.value as UserRole)}
              className="text-xs font-bold bg-white/20 hover:bg-white/25 text-white border border-white/30 rounded-full px-3 py-1.5 outline-none cursor-pointer [&>option]:text-[#1E1B24]"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  Role: {ROLE_LABELS[r]}
                </option>
              ))}
            </select>

            {/* Notifications Bell */}
            {!isPlatform && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Buka notifikasi"
                  className="relative p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#D99022] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-[#1E1B24] rounded-2xl shadow-xl border border-[#EFE4EC] z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#EFE4EC] flex items-center justify-between">
                      <span className="text-xs font-bold">Notifikasi ({unreadCount} baru)</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#8A8296] hover:text-[#1E1B24] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EFE4EC]">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-[#625B6E] text-center">Belum ada notifikasi.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => onMarkNotificationRead(n.id)}
                            className={`w-full text-left p-3.5 hover:bg-[#FAF7FA] transition-colors cursor-pointer ${
                              !n.read ? 'bg-[#FDEBF3]/60' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#1E1B24]">{n.title}</span>
                              {!n.read && <span className="w-2 h-2 rounded-full bg-[#E60F6B]" />}
                            </div>
                            <p className="text-xs text-[#625B6E] mt-0.5 leading-relaxed">{n.message}</p>
                            <p className="text-[10px] text-[#8A8296] mt-1">{n.createdAt}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Pill + Logout */}
            <div className="flex items-center gap-2 bg-white/15 rounded-full pl-1.5 pr-3 py-1">
              <Avatar
                name={isPlatform ? 'Dimas Operator' : currentUser?.name ?? activeTenant.adminName}
                src={currentUser?.avatarUrl}
                size="sm"
              />
              <span className="text-xs font-bold hidden md:inline max-w-[120px] truncate">
                {isPlatform ? 'Dimas (SaaS)' : currentUser?.name ?? activeTenant.adminName}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Keluar ke halaman Login"
                aria-label="Keluar"
                className="p-1 rounded-full hover:bg-white/20 cursor-pointer ml-0.5"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
