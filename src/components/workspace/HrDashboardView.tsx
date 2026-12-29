import { useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import type {
  AppScreen,
  AttendanceCorrection,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  WeeklyAttendanceStat,
} from '../../types/hr';
import { computeHrMetrics } from '../../utils/hrLogic';
import { Avatar } from '../Avatar';

interface HrDashboardViewProps {
  adminName: string;
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  corrections: AttendanceCorrection[];
  weeklyStats: WeeklyAttendanceStat[];
  onApproveLeave: (leaveId: string) => void;
  onRejectLeave: (leaveId: string) => void;
  onApproveCorrection: (correctionId: string) => void;
  onRejectCorrection: (correctionId: string) => void;
  onInspectAttendance: (attendanceId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const ATTENDANCE_STATUS_STYLE: Record<AttendanceRecord['status'], string> = {
  'Tepat Waktu': 'text-emerald-700 font-medium',
  Terkoreksi: 'text-blue-700 font-medium',
  Terlambat: 'text-amber-700 font-medium',
  'Perlu Koreksi': 'text-amber-700 font-medium',
  'Tidak Lengkap': 'text-red-700 font-medium',
};

export function HrDashboardView({
  adminName,
  employees,
  attendance,
  leaves,
  corrections,
  weeklyStats,
  onApproveLeave,
  onRejectLeave,
  onApproveCorrection,
  onRejectCorrection,
  onInspectAttendance,
  onNavigate,
}: HrDashboardViewProps) {
  const [selectedDay, setSelectedDay] = useState<string>(weeklyStats[weeklyStats.length - 1]?.day || 'Jum');

  const metrics = computeHrMetrics(employees, attendance, leaves, corrections);
  const pendingLeaves = leaves.filter((l) => l.status === 'Menunggu');
  const pendingCorrections = corrections.filter((c) => c.status === 'Menunggu');
  const todayLogs = attendance.filter((r) => r.date === '2026-12-28');
  const employeeMap = new Map(employees.map((e) => [e.id, e]));

  const maxWeeklyTotal = Math.max(
    1,
    ...weeklyStats.map((w) => w.present + w.late + w.leave)
  );
  const activeDayStat = weeklyStats.find((w) => w.day === selectedDay) || weeklyStats[0];

  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Selamat pagi, {adminName}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ringkasan kehadiran tim, antrean persetujuan cuti, dan koreksi absensi hari ini.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={() => onNavigate('employee-management')}
            className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
          >
            Direktori Karyawan
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={() => onNavigate('attendance-detail')}
            className="text-blue-700 hover:text-blue-800 font-medium cursor-pointer whitespace-nowrap"
          >
            Buka Log Absensi
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip (single elevation, hairline divided) */}
      <section
        aria-label="Ringkasan metrik HR"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Karyawan Aktif</p>
          <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {metrics.activeEmployees}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Dari {metrics.totalEmployees} total terdaftar
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</p>
          <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {metrics.attendanceRate}%
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-1.5 tabular-nums">
            {metrics.presentToday} karyawan tercatat masuk
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Menunggu Persetujuan Cuti</p>
          <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {metrics.pendingLeaves}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('leave-requests')}
            className="text-xs text-blue-700 hover:text-blue-800 font-medium mt-1.5 cursor-pointer"
          >
            Tinjau antrean cuti
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Koreksi Absensi Pending</p>
          <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {metrics.pendingCorrections}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('attendance-detail')}
            className="text-xs text-blue-700 hover:text-blue-800 font-medium mt-1.5 cursor-pointer"
          >
            Periksa koreksi jam
          </button>
        </div>
      </section>

      {/* Middle 2-Column Analytical & Approvals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly Attendance Bar Summary */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">Tren Kehadiran Mingguan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribusi hadir tepat waktu, terlambat, dan cuti (22–28 Des 2026)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" />
                Tepat Waktu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                Terlambat
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
                Cuti
              </span>
            </div>
          </div>

          <div className="py-6 grid grid-cols-5 gap-3 sm:gap-5 items-end h-56">
            {weeklyStats.map((item) => {
              const presentPct = (item.present / maxWeeklyTotal) * 100;
              const latePct = (item.late / maxWeeklyTotal) * 100;
              const leavePct = (item.leave / maxWeeklyTotal) * 100;
              const isSelected = item.day === selectedDay;
              return (
                <button
                  key={item.day}
                  type="button"
                  onClick={() => setSelectedDay(item.day)}
                  aria-label={`Detail kehadiran ${item.day} ${item.dateLabel}`}
                  className={`flex flex-col items-center gap-2 h-full justify-end p-2 rounded-lg transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-full max-w-[44px] h-36 flex flex-col justify-end gap-0.5">
                    {item.leave > 0 && (
                      <div
                        style={{ height: `${Math.max(leavePct, 10)}%` }}
                        className="w-full bg-slate-300 rounded-t-xs"
                      />
                    )}
                    {item.late > 0 && (
                      <div
                        style={{ height: `${Math.max(latePct, 10)}%` }}
                        className="w-full bg-amber-500 rounded-t-xs"
                      />
                    )}
                    <div
                      style={{ height: `${Math.max(presentPct, 16)}%` }}
                      className="w-full bg-blue-700 rounded-t-xs"
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {item.day}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">{item.dateLabel}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeDayStat && (
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span className="font-medium text-slate-900">
                Rincian {activeDayStat.day}, {activeDayStat.dateLabel} 2026
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-blue-700 font-semibold">{activeDayStat.present} Hadir</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-amber-700 font-semibold">{activeDayStat.late} Terlambat</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-slate-600">{activeDayStat.leave} Cuti</span>
              </div>
            </div>
          )}
        </section>

        {/* Actionable Quick Approvals Queue */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">Persetujuan Cepat</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cuti & koreksi absensi yang membutuhkan keputusan HR
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leave-requests')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
            >
              Lihat Semua
            </button>
          </div>

          <div className="divide-y divide-slate-200 flex-1">
            {pendingLeaves.length === 0 && pendingCorrections.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-slate-900">Semua antrean sudah diproses</p>
                <p className="text-xs text-slate-500 mt-1">
                  Tidak ada pengajuan cuti atau koreksi absensi yang menunggu saat ini.
                </p>
              </div>
            ) : (
              <>
                {pendingLeaves.slice(0, 2).map((leave) => (
                  <div key={leave.id} className="py-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {leave.employeeName}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {leave.type} · {leave.days} hari ({leave.startDate})
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-1">{leave.reason}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onApproveLeave(leave.id)}
                        aria-label={`Setujui cuti ${leave.employeeName}`}
                        className="p-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectLeave(leave.id)}
                        aria-label={`Tolak cuti ${leave.employeeName}`}
                        className="p-2 text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {pendingCorrections.slice(0, 2).map((cor) => (
                  <div key={cor.id} className="py-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {cor.employeeName}
                      </p>
                      <p className="text-xs text-amber-700 font-medium mt-0.5 font-mono tabular-nums">
                        Koreksi Absensi · {cor.requestedCheckIn} – {cor.requestedCheckOut}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-1">{cor.reason}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onApproveCorrection(cor.id)}
                        aria-label={`Setujui koreksi absensi ${cor.employeeName}`}
                        className="p-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectCorrection(cor.id)}
                        aria-label={`Tolak koreksi absensi ${cor.employeeName}`}
                        className="p-2 text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Today's Attendance Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Aktivitas Presensi Hari Ini</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris karyawan untuk meninjau detail log atau memproses koreksi jam kerja.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance-detail')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
          >
            Kelola Detail & Koreksi
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Karyawan</th>
                <th className="py-3 px-4">Departemen</th>
                <th className="py-3 px-4">Lokasi</th>
                <th className="py-3 px-4 text-right">Jam Masuk</th>
                <th className="py-3 px-4 text-right">Jam Pulang</th>
                <th className="py-3 px-4 text-right">Durasi</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {todayLogs.map((record) => {
                const emp = employeeMap.get(record.employeeId);
                return (
                  <tr
                    key={record.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-6">
                      <button
                        type="button"
                        onClick={() => onInspectAttendance(record.id)}
                        className="flex items-center gap-3 text-left cursor-pointer group"
                      >
                        <Avatar name={record.employeeName} src={emp?.avatarUrl} size="sm" />
                        <div>
                          <p className="font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                            {record.employeeName}
                          </p>
                          <p className="text-xs font-mono text-slate-500">{emp?.nip || '—'}</p>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{record.department}</td>
                    <td className="py-3 px-4 text-slate-600">{record.location}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {record.checkIn || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {record.checkOut || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {record.workDuration}
                    </td>
                    <td className="py-3 px-6">
                      <span className={`text-xs ${ATTENDANCE_STATUS_STYLE[record.status]}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
