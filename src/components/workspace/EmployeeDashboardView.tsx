import { useEffect, useState } from 'react';
import { ArrowRight, CalendarPlus, Clock, MapPin } from 'lucide-react';
import type { AppScreen, AttendanceRecord, Employee, LeaveRequest } from '../../types/hr';

interface EmployeeDashboardViewProps {
  employee: Employee;
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  onCheckIn: (location: string) => void;
  onCheckOut: () => void;
  onInspectAttendance: (attendanceId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const LEAVE_STATUS_STYLE: Record<LeaveRequest['status'], string> = {
  Menunggu: 'text-amber-700 font-medium',
  Disetujui: 'text-emerald-700 font-medium',
  Ditolak: 'text-red-700 font-medium',
};

export function EmployeeDashboardView({
  employee,
  attendance,
  leaves,
  onCheckIn,
  onCheckOut,
  onInspectAttendance,
  onNavigate,
}: EmployeeDashboardViewProps) {
  const [clockText, setClockText] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
      now.getSeconds()
    ).padStart(2, '0')}`;
  });
  const [workLocation, setWorkLocation] = useState('Kantor Pusat — Jakarta');

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setClockText(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
          now.getSeconds()
        ).padStart(2, '0')}`
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const myAttendance = attendance.filter((r) => r.employeeId === employee.id);
  const todayRecord = myAttendance.find((r) => r.date === '2026-12-28');
  const myLeaves = leaves.filter((l) => l.employeeId === employee.id);
  const remainingAnnual = Math.max(0, employee.annualLeaveQuota - employee.annualLeaveUsed);
  const hasCheckedIn = Boolean(todayRecord?.checkIn);
  const hasCheckedOut = Boolean(todayRecord?.checkOut);

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Halo, {employee.name}</h1>
          <p className="text-sm text-slate-600 mt-1">
            {employee.roleTitle} · Departemen {employee.department} · Shift {employee.shift}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('leave-requests')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <CalendarPlus className="w-4 h-4" />
          Ajukan Cuti
        </button>
      </div>

      {/* Live Attendance Action Panel + Personal KPI Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Presensi Hari Ini · 28 Des 2026</p>
              <p className="text-4xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                {clockText}
              </p>
              <p className="text-xs text-slate-500 mt-1">Waktu Indonesia Barat (WIB)</p>
            </div>
            <Clock className="w-5 h-5 text-slate-400 shrink-0" />
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="emp-work-location" className="block text-xs font-medium text-slate-600 mb-1.5">
                Lokasi Kerja
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="emp-work-location"
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  disabled={hasCheckedIn && hasCheckedOut}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                >
                  <option value="Kantor Pusat — Jakarta">Kantor Pusat — Jakarta</option>
                  <option value="Kerja dari Rumah (WFH)">Kerja dari Rumah (WFH)</option>
                  <option value="Kunjungan Klien / Dinas Luar">Kunjungan Klien / Dinas Luar</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-200 text-sm">
              <div>
                <p className="text-xs text-slate-500">Jam Masuk</p>
                <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {todayRecord?.checkIn || 'Belum tercatat'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jam Pulang</p>
                <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {todayRecord?.checkOut || 'Belum tercatat'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!hasCheckedIn ? (
                <button
                  type="button"
                  onClick={() => onCheckIn(workLocation)}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  Catat Masuk (Check-In)
                </button>
              ) : !hasCheckedOut ? (
                <button
                  type="button"
                  onClick={onCheckOut}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Catat Pulang (Check-Out)
                </button>
              ) : (
                <div className="w-full py-2.5 px-4 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg text-center">
                  Presensi hari ini selesai ({todayRecord?.workDuration})
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Personal Summary Stats */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Ringkasan Pribadi Bulan Ini</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Periode Desember 2026 · NIP <span className="font-mono">{employee.nip}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 py-6 my-4 border-y border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Sisa Cuti Tahunan</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {remainingAnnual}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">hari</span>
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Terpakai {employee.annualLeaveUsed} dari {employee.annualLeaveQuota} hari
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Kehadiran Tercatat</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {myAttendance.length}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">sesi</span>
              </p>
              <p className="text-xs text-emerald-700 font-medium mt-1">
                {myAttendance.filter((a) => a.status === 'Tepat Waktu' || a.status === 'Terkoreksi').length}{' '}
                tepat waktu / terkoreksi
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Cuti Sakit Terpakai</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {employee.sickLeaveUsed}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">hari</span>
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Pengajuan Cuti Aktif</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {myLeaves.filter((l) => l.status === 'Menunggu').length}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">menunggu</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500">Ada jam presensi yang lupa dicatat?</span>
            <button
              type="button"
              onClick={() => onNavigate('attendance-detail')}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Ajukan Koreksi Absensi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Personal History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Riwayat Presensi Pribadi</h2>
            <button
              type="button"
              onClick={() => onNavigate('attendance-detail')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Detail & Koreksi
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Tanggal</th>
                  <th className="py-3 px-4 text-right">Masuk</th>
                  <th className="py-3 px-4 text-right">Pulang</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {myAttendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="py-3 px-6 font-mono text-xs text-slate-800 tabular-nums">
                      <button
                        type="button"
                        onClick={() => onInspectAttendance(rec.id)}
                        className="hover:text-blue-700 underline-offset-2 hover:underline cursor-pointer"
                      >
                        {rec.date}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{rec.checkIn || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{rec.checkOut || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {rec.workDuration}
                    </td>
                    <td className="py-3 px-6 text-xs font-medium text-slate-700">{rec.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Pengajuan Cuti Saya</h2>
            <button
              type="button"
              onClick={() => onNavigate('leave-requests')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Kelola Cuti
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {myLeaves.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-900">Belum ada pengajuan cuti</p>
                <button
                  type="button"
                  onClick={() => onNavigate('leave-requests')}
                  className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Buat Pengajuan Pertama
                </button>
              </div>
            ) : (
              myLeaves.map((leave) => (
                <div key={leave.id} className="p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{leave.type}</p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                      {leave.startDate} s/d {leave.endDate} · {leave.days} hari kerja
                    </p>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{leave.reason}</p>
                  </div>
                  <span className={`text-xs whitespace-nowrap ${LEAVE_STATUS_STYLE[leave.status]}`}>
                    {leave.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
