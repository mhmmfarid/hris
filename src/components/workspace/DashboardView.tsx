import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileWarning,
  Info,
  LogIn,
  LogOut,
  Users,
} from 'lucide-react';
import type {
  AppScreen,
  AttendanceCorrection,
  AttendanceRecord,
  Employee,
  LeaveBalance,
  LeaveRequest,
  OrganizationDepartment,
  Tenant,
  UserRole,
} from '../../types/hr';
import {
  calculateAvailableLeave,
  checkTenantQuota,
  formatMinutes,
  getExpiringContracts,
} from '../../utils/hrLogic';
import { Avatar } from '../Avatar';
import { StatusBadge } from '../StatusBadge';

interface DashboardViewProps {
  activeRole: UserRole;
  activeTenant: Tenant;
  currentUser: Employee | null;
  employees: Employee[];
  departments: OrganizationDepartment[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  corrections: AttendanceCorrection[];
  balances: LeaveBalance[];
  onCheckIn: () => void;
  onCheckOut: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function DashboardView({
  activeRole,
  activeTenant,
  currentUser,
  employees,
  departments,
  attendance,
  leaves,
  corrections,
  balances,
  onCheckIn,
  onCheckOut,
  onNavigate,
}: DashboardViewProps) {
  const isHrOrAdmin = activeRole === 'tenant_admin' || activeRole === 'hr';
  const isManager = activeRole === 'manager';

  const activeEmployees = employees.filter((e) => e.employmentStatus !== 'offboarded');
  const todayStr = '2026-12-29';
  const todayRecord = currentUser
    ? attendance.find((a) => a.employeeId === currentUser.id && a.workDate === todayStr)
    : undefined;

  const myAnnualBalance = currentUser
    ? balances.find((b) => b.employeeId === currentUser.id)
    : undefined;
  const availableLeave = myAnnualBalance ? calculateAvailableLeave(myAnnualBalance) : 0;

  const scopedLeaves = isManager && currentUser
    ? leaves.filter((l) => {
        const emp = employees.find((e) => e.id === l.employeeId);
        return emp?.managerId === currentUser.id;
      })
    : leaves;

  const scopedCorrections = isManager && currentUser
    ? corrections.filter((c) => {
        const emp = employees.find((e) => e.id === c.employeeId);
        return emp?.managerId === currentUser.id;
      })
    : corrections;

  const pendingLeaves = scopedLeaves.filter((l) => l.status === 'Menunggu');
  const pendingCorrections = scopedCorrections.filter((c) => c.status === 'Menunggu');
  const expiringContracts = getExpiringContracts(employees, todayStr, 30);
  const quota = checkTenantQuota(activeTenant, employees);
  const onLeaveToday = leaves.filter(
    (l) => l.status === 'Disetujui' && l.startDate <= todayStr && l.endDate >= todayStr
  );
  const anomaliesToday = attendance.filter(
    (a) => a.workDate === todayStr && (a.status === 'late' || a.status === 'incomplete')
  );

  // Department distribution using cohesive brand + semantic palette
  const deptDistribution = departments
    .map((d) => ({
      name: d.name,
      count: activeEmployees.filter((e) => e.departmentId === d.id).length,
    }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  const deptColors = ['#E60F6B', '#16845B', '#3975B7', '#D99022', '#9E0649', '#D64545'];

  // Onboarding Setup Checklist (US-02)
  const checklistItems = [
    { label: 'Profil perusahaan & zona waktu', done: Boolean(activeTenant.companyName) },
    { label: 'Struktur departemen & lokasi kerja', done: departments.length > 0 },
    { label: 'Data karyawan aktif terdaftar', done: activeEmployees.length >= 2 },
    { label: 'Jadwal shift & jenis cuti dikonfigurasi', done: true },
  ];
  const completedChecklist = checklistItems.filter((c) => c.done).length;

  const kpiCards = [
    {
      label: 'Karyawan Aktif',
      value: activeEmployees.length,
      sub: `Kuota ${quota.used}/${quota.limit}`,
      icon: Users,
      accentBar: 'bg-[#16845B]',
      iconBg: 'bg-[#E8F5F0]',
      iconColor: 'text-[#16845B]',
      valueColor: 'text-[#16845B]',
    },
    {
      label: 'Menunggu Approval',
      value: pendingLeaves.length + pendingCorrections.length,
      sub: `${pendingLeaves.length} cuti • ${pendingCorrections.length} koreksi`,
      icon: ClipboardCheck,
      accentBar: 'bg-[#D99022]',
      iconBg: 'bg-[#FDF4E6]',
      iconColor: 'text-[#D99022]',
      valueColor: 'text-[#D99022]',
    },
    {
      label: 'Perlu Perhatian',
      value: expiringContracts.length + anomaliesToday.length,
      sub: `${expiringContracts.length} kontrak • ${anomaliesToday.length} anomali`,
      icon: AlertTriangle,
      accentBar: 'bg-[#D64545]',
      iconBg: 'bg-[#FCECEC]',
      iconColor: 'text-[#D64545]',
      valueColor: 'text-[#D64545]',
    },
    {
      label: 'Cuti / Informasi',
      value: onLeaveToday.length,
      sub: `Sisa cuti Anda: ${availableLeave} hari`,
      icon: Info,
      accentBar: 'bg-[#3975B7]',
      iconBg: 'bg-[#EBF2FA]',
      iconColor: 'text-[#3975B7]',
      valueColor: 'text-[#3975B7]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Semantic KPI Summary Strip */}
      <section aria-label="Ringkasan metrik operasional" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="oxd-card p-4 relative overflow-hidden flex items-center justify-between gap-3">
              <span aria-hidden="true" className={`absolute left-0 top-0 bottom-0 w-1 ${card.accentBar}`} />
              <div className="pl-2 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#625B6E] truncate">
                  {card.label}
                </p>
                <p className={`text-2xl font-extrabold font-mono tabular-nums mt-0.5 ${card.valueColor}`}>
                  {card.value}
                </p>
                <p className="text-[11px] text-[#625B6E] mt-0.5 truncate">{card.sub}</p>
              </div>
              <span className={`w-11 h-11 rounded-2xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5" />
              </span>
            </div>
          );
        })}
      </section>

      {/* Top Row: 3-Column Modular Widget Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Widget 1: Time at Work */}
        <section className="oxd-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 pb-3.5 border-b border-[#EFE4EC]">
              <span className="w-8 h-8 rounded-full bg-[#FDEBF3] text-[#E60F6B] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              <h2 className="text-sm font-bold text-[#1E1B24]">Presensi Hari Ini (Time at Work)</h2>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Avatar name={currentUser?.name ?? activeTenant.adminName} src={currentUser?.avatarUrl} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1E1B24] truncate">
                  {currentUser?.name ?? activeTenant.adminName}
                </p>
                <p className="text-xs text-[#625B6E]">
                  {todayRecord?.checkIn
                    ? todayRecord.checkOut
                      ? `Selesai kerja • Pulang ${todayRecord.checkOut}`
                      : `Punched In pukul ${todayRecord.checkIn} WIB`
                    : 'Belum Check-In hari ini'}
                </p>
              </div>
            </div>

            <div className="mt-4 p-3.5 rounded-2xl bg-[#FAF7FA] border border-[#EFE4EC] flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#625B6E]">Shift Berlaku</p>
                <p className="text-xs font-bold text-[#1E1B24] mt-0.5">
                  {currentUser?.shiftName ?? 'Reguler (09:00 – 18:00)'}
                </p>
                {todayRecord?.workedMinutes ? (
                  <p className="text-xs font-mono font-bold text-[#16845B] mt-1">
                    Durasi: {formatMinutes(todayRecord.workedMinutes)}
                  </p>
                ) : null}
              </div>

              {!todayRecord?.checkIn ? (
                <button
                  type="button"
                  onClick={onCheckIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] shadow-sm transition-colors cursor-pointer min-h-[44px]"
                >
                  <LogIn className="w-4 h-4" />
                  Check-In
                </button>
              ) : !todayRecord.checkOut ? (
                <button
                  type="button"
                  onClick={onCheckOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-white bg-[#16845B] hover:bg-[#116A49] shadow-sm transition-colors cursor-pointer min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" />
                  Check-Out
                </button>
              ) : (
                <StatusBadge status={todayRecord.status} />
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#EFE4EC] flex items-center justify-between text-xs">
            <span className="text-[#625B6E]">Sisa Cuti Tahunan Anda</span>
            <span className="font-mono font-bold text-[#E60F6B]">{availableLeave} hari</span>
          </div>
        </section>

        {/* Widget 2: My Actions */}
        <section className="oxd-card p-5 flex flex-col">
          <div className="flex items-center gap-2.5 pb-3.5 border-b border-[#EFE4EC]">
            <span className="w-8 h-8 rounded-full bg-[#FDEBF3] text-[#E60F6B] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-[#1E1B24]">Tindakan Tertunda (My Actions)</h2>
          </div>

          <div className="mt-4 space-y-2.5 flex-1">
            {(isHrOrAdmin || isManager) && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('approvals')}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] hover:bg-[#FDF4E6] border border-transparent hover:border-[#F4D9AC] transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5 text-xs font-semibold text-[#1E1B24]">
                    <span className="w-7 h-7 rounded-lg bg-[#FDF4E6] border border-[#F4D9AC] text-[#D99022] flex items-center justify-center font-bold tabular-nums">
                      {pendingLeaves.length}
                    </span>
                    Permohonan Cuti Menunggu Approval
                  </span>
                  <span className="text-[11px] font-bold text-[#E60F6B]">Tinjau →</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('approvals')}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] hover:bg-[#FDF4E6] border border-transparent hover:border-[#F4D9AC] transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5 text-xs font-semibold text-[#1E1B24]">
                    <span className="w-7 h-7 rounded-lg bg-[#FDF4E6] border border-[#F4D9AC] text-[#D99022] flex items-center justify-center font-bold tabular-nums">
                      {pendingCorrections.length}
                    </span>
                    Koreksi Absensi Menunggu Approval
                  </span>
                  <span className="text-[11px] font-bold text-[#E60F6B]">Tinjau →</span>
                </button>
              </>
            )}

            {isHrOrAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('employees')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] hover:bg-[#FCECEC] border border-transparent hover:border-[#F4BDBD] transition-colors cursor-pointer text-left"
              >
                <span className="flex items-center gap-2.5 text-xs font-semibold text-[#1E1B24]">
                  <span className="w-7 h-7 rounded-lg bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] flex items-center justify-center font-bold tabular-nums">
                    {expiringContracts.length}
                  </span>
                  Kontrak Berakhir ≤ 30 Hari
                </span>
                <span className="text-[11px] font-bold text-[#E60F6B]">Lihat →</span>
              </button>
            )}

            {!isHrOrAdmin && !isManager && (
              <div className="p-4 rounded-xl bg-[#EBF2FA] border border-[#BFD6EE] text-center space-y-1.5">
                <p className="text-xs font-bold text-[#3975B7]">
                  Semua tugas self-service Anda terkini!
                </p>
                <p className="text-[11px] text-[#625B6E]">
                  Gunakan Quick Launch di samping untuk mengajukan cuti atau koreksi kehadiran.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Widget 3: Quick Launch */}
        <section className="oxd-card p-5 flex flex-col">
          <div className="flex items-center gap-2.5 pb-3.5 border-b border-[#EFE4EC]">
            <span className="w-8 h-8 rounded-full bg-[#FDEBF3] text-[#E60F6B] flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-[#1E1B24]">Akses Cepat (Quick Launch)</h2>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 flex-1 content-start">
            {[
              { label: 'Ajukan Cuti', icon: CalendarClock, screen: 'leave' as AppScreen, show: true },
              { label: 'Log Absensi', icon: Clock, screen: 'attendance' as AppScreen, show: true },
              { label: activeRole === 'employee' ? 'Profil Saya' : 'Karyawan', icon: Users, screen: 'employees' as AppScreen, show: true },
              { label: 'Persetujuan', icon: ClipboardCheck, screen: 'approvals' as AppScreen, show: isHrOrAdmin || isManager },
              { label: 'Organisasi', icon: Building2, screen: 'organization' as AppScreen, show: isHrOrAdmin },
              { label: 'Laporan CSV', icon: BarChart3, screen: 'reports' as AppScreen, show: isHrOrAdmin || isManager },
            ]
              .filter((q) => q.show)
              .map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate(item.screen)}
                    className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-[#FAF7FA] hover:bg-[#FDEBF3] hover:-translate-y-0.5 group transition-all cursor-pointer border border-transparent hover:border-[#F8C5DC]"
                  >
                    <span className="w-10 h-10 rounded-full bg-white shadow-xs flex items-center justify-center text-[#625B6E] group-hover:text-[#E60F6B] transition-colors">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-bold text-[#1E1B24] text-center leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      </div>

      {/* Bottom Row: Analytics & Operational Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Widget 4: Employee Distribution by Department */}
        <section className="oxd-card p-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#EFE4EC]">
            <h2 className="text-sm font-bold text-[#1E1B24]">Distribusi Karyawan per Departemen</h2>
            <span className="text-xs font-mono font-bold text-[#E60F6B]">
              {quota.used}/{quota.limit}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {deptDistribution.map((item, idx) => {
              const pct = Math.round((item.count / Math.max(1, activeEmployees.length)) * 100);
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1E1B24]">{item.name}</span>
                    <span className="font-mono text-[#625B6E]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F7F2F6] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: deptColors[idx % deptColors.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Widget 5: Expiring Contracts & On Leave Today */}
        <section className="oxd-card p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#EFE4EC]">
            <FileWarning className="w-4 h-4 text-[#D99022]" />
            <h2 className="text-sm font-bold text-[#1E1B24]">Kontrak Berakhir & Cuti Hari Ini</h2>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#625B6E]">
              Kontrak Berakhir ≤ 30 Hari (US-07)
            </p>
            {expiringContracts.length === 0 ? (
              <p className="text-xs text-[#625B6E]">Tidak ada kontrak berakhir dalam 30 hari.</p>
            ) : (
              expiringContracts.map((item) => (
                <div
                  key={item.employee.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF4E6] border border-[#F4D9AC] text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1E1B24]">{item.employee.name}</p>
                    <p className="text-[11px] text-[#625B6E]">
                      {item.contractType} • Berakhir {item.endDate}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D99022] text-white font-bold text-[11px] tabular-nums">
                    H-{item.daysRemaining}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-[#EFE4EC] space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#625B6E]">
              Karyawan Sedang Cuti Hari Ini
            </p>
            {onLeaveToday.length === 0 ? (
              <p className="text-xs text-[#625B6E]">Semua karyawan terjadwal masuk hari ini.</p>
            ) : (
              onLeaveToday.map((l) => (
                <div key={l.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#EBF2FA] border border-[#BFD6EE]/70">
                  <span className="font-semibold text-[#1E1B24]">{l.employeeName}</span>
                  <span className="text-[#3975B7] font-semibold">{l.leaveTypeName}</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Widget 6: Setup Checklist (US-02) & Attendance Anomalies */}
        <section className="oxd-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE4EC]">
            <h2 className="text-sm font-bold text-[#1E1B24]">
              {activeRole === 'tenant_admin' ? 'Checklist Setup Tenant' : 'Anomali Kehadiran Hari Ini'}
            </h2>
            {activeRole === 'tenant_admin' && (
              <span className="text-xs font-bold text-[#16845B]">
                {completedChecklist}/{checklistItems.length}
              </span>
            )}
          </div>

          {activeRole === 'tenant_admin' ? (
            <div className="space-y-2.5">
              {checklistItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] text-xs"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${item.done ? 'text-[#16845B]' : 'text-[#8A8296]'}`}
                  />
                  <span className={item.done ? 'text-[#1E1B24] font-semibold' : 'text-[#625B6E]'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          <div className={activeRole === 'tenant_admin' ? 'pt-2 border-t border-[#EFE4EC] space-y-2' : 'space-y-2'}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#625B6E] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-[#D99022]" />
              Anomali Kehadiran ({anomaliesToday.length})
            </p>
            {anomaliesToday.length === 0 ? (
              <p className="text-xs text-[#625B6E]">Tidak ada anomali keterlambatan atau absensi tidak lengkap.</p>
            ) : (
              anomaliesToday.slice(0, 3).map((rec) => (
                <div key={rec.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] text-xs">
                  <div>
                    <p className="font-semibold text-[#1E1B24]">{rec.employeeName}</p>
                    <p className="text-[11px] text-[#625B6E]">Masuk: {rec.checkIn ?? '—'}</p>
                  </div>
                  <StatusBadge status={rec.status} />
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
