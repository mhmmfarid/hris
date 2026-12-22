import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CheckSquare,
  Clock,
  FileSpreadsheet,
  Home,
  Menu,
  Settings,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { HrisStore } from '../../state/useHrisStore';
import type { NavSection } from '../../types/hris';

interface NavItem {
  id: NavSection;
  label: string;
  mobileLabel: string;
  Icon: LucideIcon;
  badgeCount?: number;
}

export function AppShell({
  store,
  children,
}: {
  store: HrisStore;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pending approvals scoped by role (PRD 2.1 + BR-06 no self-approval)
  const pendingApprovalCount = useMemo(() => {
    if (!store.isHr && !store.isManager) return 0;
    const empById = new Map(store.allTenantEmployees.map((e) => [e.id, e]));

    const pendingLeaves = store.leaveRequests.filter((lr) => {
      if (lr.status !== 'menunggu') return false;
      if (lr.employeeId === store.activeUser.employeeId) return false;
      if (store.isHr) return true;
      return empById.get(lr.employeeId)?.managerId === store.activeUser.employeeId;
    }).length;

    const pendingCorrections = store.attendanceCorrections.filter((c) => {
      if (c.status !== 'menunggu') return false;
      if (c.employeeId === store.activeUser.employeeId) return false;
      if (store.isHr) return true;
      return empById.get(c.employeeId)?.managerId === store.activeUser.employeeId;
    }).length;

    return pendingLeaves + pendingCorrections;
  }, [store.isHr, store.isManager, store.allTenantEmployees, store.leaveRequests, store.attendanceCorrections, store.activeUser.employeeId]);

  // Navigation matrix strictly per PRD 7.1 (NO Payroll, Recruitment, Performance per SRS FR-016!)
  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      { id: 'beranda', label: 'Beranda', mobileLabel: 'Beranda', Icon: Home },
      {
        id: 'karyawan',
        label: store.isHr ? 'Karyawan' : store.isManager ? 'Tim saya' : 'Profil saya',
        mobileLabel: store.isHr ? 'Karyawan' : store.isManager ? 'Tim' : 'Profil',
        Icon: Users,
      },
    ];

    if (store.isHr) {
      items.push({ id: 'organisasi', label: 'Organisasi', mobileLabel: 'Organisasi', Icon: Building2 });
    }

    items.push(
      { id: 'kehadiran', label: 'Kehadiran', mobileLabel: 'Hadir', Icon: Clock },
      { id: 'cuti', label: 'Cuti', mobileLabel: 'Cuti', Icon: CalendarDays }
    );

    if (store.isHr || store.isManager) {
      items.push({
        id: 'persetujuan',
        label: 'Persetujuan',
        mobileLabel: 'Setujui',
        Icon: CheckSquare,
        badgeCount: pendingApprovalCount,
      });
      items.push({
        id: 'laporan',
        label: store.isHr ? 'Laporan' : 'Laporan tim',
        mobileLabel: 'Laporan',
        Icon: FileSpreadsheet,
      });
    }

    if (store.isHr) {
      items.push({ id: 'pengaturan', label: 'Pengaturan', mobileLabel: 'Atur', Icon: Settings });
    }

    return items;
  }, [store.isHr, store.isManager, pendingApprovalCount]);

  const handleSelectNav = (id: NavSection) => {
    store.setActiveSection(id);
    if (id !== 'karyawan') store.setSelectedEmployeeId(null);
    setMobileMenuOpen(false);
  };

  // Bottom bar keeps max 4 direct tabs + Menu drawer trigger (DESIGN.md 7.2)
  const mobileBottomItems = useMemo(() => {
    if (!store.isHr && !store.isManager) {
      return navItems.slice(0, 4); // Beranda, Profil, Hadir, Cuti
    }
    return [
      navItems.find((i) => i.id === 'beranda')!,
      navItems.find((i) => i.id === 'kehadiran')!,
      navItems.find((i) => i.id === 'persetujuan') ?? navItems.find((i) => i.id === 'cuti')!,
      navItems.find((i) => i.id === 'karyawan')!,
    ].filter(Boolean);
  }, [navItems, store.isHr, store.isManager]);

  const roleBadgeLabel = store.isAdmin
    ? 'Tenant Admin'
    : store.isHr
      ? 'HR'
      : store.isManager
        ? 'Manager'
        : 'Karyawan';

  const workspaceSwitcher = (
    <div className="border-t border-[var(--border)] px-3 py-3 space-y-2.5">
      <div>
        <label
          htmlFor="switcher-tenant"
          className="block type-caption text-[var(--muted-foreground)] mb-1"
        >
          Perusahaan
        </label>
        <select
          id="switcher-tenant"
          value={store.activeTenant.id}
          onChange={(e) => store.switchTenant(e.target.value)}
          className="w-full min-h-[36px] rounded-[6px] border border-[var(--border)] bg-[var(--background)] px-2.5 text-[14px] text-[var(--foreground)] cursor-pointer"
        >
          {store.tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="switcher-user"
          className="block type-caption text-[var(--muted-foreground)] mb-1"
        >
          Akun aktif ({roleBadgeLabel})
        </label>
        <select
          id="switcher-user"
          value={store.activeUser.id}
          onChange={(e) => store.switchUser(e.target.value)}
          className="w-full min-h-[36px] rounded-[6px] border border-[var(--border)] bg-[var(--background)] px-2.5 text-[14px] text-[var(--foreground)] cursor-pointer"
        >
          {store.tenantUsers
            .filter((u) => u.active)
            .map((u) => {
              const role = u.roles.includes('tenant_admin')
                ? 'Admin/HR'
                : u.roles.includes('hr')
                  ? 'HR'
                  : u.roles.includes('manager')
                    ? 'Manager'
                    : 'Karyawan';
              return (
                <option key={u.id} value={u.id}>
                  {u.name} ({role})
                </option>
              );
            })}
        </select>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col md:flex-row">
      {/* Desktop Sidebar: 232px fixed, Lembar surface, active menu --accent (DESIGN.md 7.1) */}
      <aside
        aria-label="Navigasi utama"
        className="hidden md:flex md:w-[232px] md:shrink-0 md:flex-col border-r border-[var(--border)] bg-[var(--card)] sticky top-0 h-screen"
      >
        <div className="px-4 py-4 border-b border-[var(--border)]">
          <div className="text-[16px] leading-[22px] font-semibold text-[var(--foreground)] truncate">
            {store.activeTenant.name}
          </div>
          <div className="type-caption text-[var(--muted-foreground)] mt-0.5">
            KerjaRapi HRIS
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {navItems.map((item) => {
            const active = store.activeSection === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[36px] flex items-center justify-between gap-2.5 rounded-[6px] px-3 py-2 text-[14px] leading-[20px] transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--primary)] font-semibold'
                    : 'text-[var(--foreground)] hover:bg-[var(--background)] font-normal'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={17} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span className="tabular-nums text-[13px] font-semibold text-[var(--primary)]">
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {workspaceSwitcher}
      </aside>

      {/* Mobile Top Bar (< 768px): compact 48px */}
      <header className="md:hidden sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-4">
        <span className="text-[15px] font-semibold text-[var(--foreground)] truncate max-w-[230px]">
          {store.activeTenant.name}
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Buka menu navigasi"
          className="flex h-11 w-11 -mr-2 items-center justify-center rounded-[6px] text-[var(--foreground)] hover:bg-[var(--background)] cursor-pointer"
        >
          <Menu size={20} strokeWidth={1.75} />
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex bg-black/35"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="flex h-full w-[272px] max-w-[85vw] flex-col bg-[var(--card)] border-r border-[var(--border)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-[var(--foreground)] truncate">
                  {store.activeTenant.name}
                </div>
                <div className="type-caption text-[var(--muted-foreground)]">KerjaRapi HRIS</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--muted-foreground)] cursor-pointer"
              >
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
              {navItems.map((item) => {
                const active = store.activeSection === item.id;
                const Icon = item.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-[6px] px-3 text-[15px] cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--primary)] font-semibold'
                        : 'text-[var(--foreground)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span className="tabular-nums text-[14px] font-semibold text-[var(--primary)]">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {workspaceSwitcher}
          </div>
        </div>
      )}

      {/* Main Content Area: max 1200px, left-aligned (DESIGN.md 7.1) */}
      <main className="flex-1 min-w-0 pb-20 md:pb-8">
        <div className="max-w-[1200px] px-4 py-5 md:px-8 md:py-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation (< 768px): 56px height, touch targets >= 44px */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 flex h-14 items-center border-t border-[var(--border)] bg-[var(--card)]"
      >
        {mobileBottomItems.map((item) => {
          const active = store.activeSection === item.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[12px] cursor-pointer ${
                active ? 'text-[var(--primary)] font-semibold' : 'text-[var(--muted-foreground)]'
              }`}
            >
              <span className="relative">
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="leading-none">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
