import { useState, type FormEvent } from 'react';
import { Calendar, Clock, Lock, LogIn, LogOut, Plus, Unlock, Wrench } from 'lucide-react';
import type {
  AttendanceCorrection,
  AttendancePeriod,
  AttendanceRecord,
  CompanyHoliday,
  Employee,
  ShiftSchedule,
  UserRole,
} from '../../types/hr';
import {
  formatMinutes,
  isPeriodLocked,
  validateAttendanceCorrection,
} from '../../utils/hrLogic';
import { StatusBadge } from '../StatusBadge';

interface AttendanceViewProps {
  activeRole: UserRole;
  currentUser: Employee | null;
  employees: Employee[];
  records: AttendanceRecord[];
  corrections: AttendanceCorrection[];
  shifts: ShiftSchedule[];
  holidays: CompanyHoliday[];
  periods: AttendancePeriod[];
  onCheckIn: () => void;
  onCheckOut: () => void;
  onSubmitCorrection: (payload: {
    attendanceId: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
  }) => { ok: boolean; error?: string };
  onAddShift: (shift: Omit<ShiftSchedule, 'id' | 'tenantId'>) => void;
  onAddHoliday: (date: string, name: string) => void;
  onLockPeriod: (periodId: string) => { ok: boolean; error?: string };
  onReopenPeriod: (periodId: string, reason: string) => void;
}

type AttTab = 'logs' | 'corrections' | 'shifts' | 'periods';

export function AttendanceView({
  activeRole,
  currentUser,
  employees,
  records,
  corrections,
  shifts,
  holidays,
  periods,
  onCheckIn,
  onCheckOut,
  onSubmitCorrection,
  onAddShift,
  onAddHoliday,
  onLockPeriod,
  onReopenPeriod,
}: AttendanceViewProps) {
  const canManage = activeRole === 'tenant_admin' || activeRole === 'hr';
  const isManager = activeRole === 'manager';
  const isEmployee = activeRole === 'employee';

  const [tab, setTab] = useState<AttTab>('logs');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [reqIn, setReqIn] = useState('08:55');
  const [reqOut, setReqOut] = useState('18:00');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Shift form
  const [shiftName, setShiftName] = useState('');
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('18:00');
  const [shiftBreak, setShiftBreak] = useState(60);
  const [shiftTol, setShiftTol] = useState(10);

  // Holiday form
  const [holDate, setHolDate] = useState('2027-01-29');
  const [holName, setHolName] = useState('');

  // Reopen reason
  const [reopenId, setReopenId] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [periodError, setPeriodError] = useState<string | null>(null);

  const visibleRecords = isEmployee && currentUser
    ? records.filter((r) => r.employeeId === currentUser.id)
    : isManager && currentUser
    ? records.filter((r) => {
        const emp = employees.find((e) => e.id === r.employeeId);
        return r.employeeId === currentUser.id || emp?.managerId === currentUser.id;
      })
    : records;

  const visibleCorrections = isEmployee && currentUser
    ? corrections.filter((c) => c.employeeId === currentUser.id)
    : corrections;

  const todayRecord = currentUser
    ? records.find((r) => r.employeeId === currentUser.id && r.workDate === '2026-12-29')
    : undefined;

  const handleCorrectionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRecordId) return;
    const target = records.find((r) => r.id === selectedRecordId);
    if (!target) return;
    if (isPeriodLocked(periods, target.workDate)) {
      setFormError('PERIOD_LOCKED (409): Periode kehadiran tanggal ini sudah dikunci (Final).');
      return;
    }
    const check = validateAttendanceCorrection(reqIn, reqOut, reason);
    if (!check.valid) {
      setFormError(Object.values(check.errors)[0]);
      return;
    }
    const res = onSubmitCorrection({
      attendanceId: target.id,
      requestedCheckIn: reqIn,
      requestedCheckOut: reqOut,
      reason: reason.trim(),
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal mengajukan koreksi.');
      return;
    }
    setFormError(null);
    setSelectedRecordId(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      {/* Header + Quick Punch In/Out */}
      <div className="oxd-card px-5 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E1B24]">Kehadiran & Shift</h2>
            <p className="text-xs text-[#625B6E]">
              Check-in/out berbasis waktu server, koreksi kehadiran, jadwal shift, dan kunci periode (FR-007–009).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!todayRecord?.checkIn ? (
              <button
                type="button"
                onClick={onCheckIn}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] shadow-sm transition-colors cursor-pointer min-h-[44px]"
              >
                <LogIn className="w-4 h-4" />
                Check-In Sekarang
              </button>
            ) : !todayRecord.checkOut ? (
              <button
                type="button"
                onClick={onCheckOut}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#16845B] hover:bg-[#116A49] shadow-sm transition-colors cursor-pointer min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                Check-Out Sekarang
              </button>
            ) : (
              <span className="px-3.5 py-2 rounded-full bg-[#E8F5F0] text-[#16845B] border border-[#BCE2D3] text-xs font-bold">
                Presensi Hari Ini Lengkap ({todayRecord.checkIn} – {todayRecord.checkOut})
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[#EFE4EC] pt-2 overflow-x-auto">
          {(
            [
              ['logs', 'Log Kehadiran', Clock, true],
              ['corrections', 'Riwayat Koreksi', Wrench, true],
              ['shifts', 'Shift & Hari Libur', Calendar, canManage],
              ['periods', 'Rekap & Kunci Periode', Lock, canManage],
            ] as const
          )
            .filter(([, , , show]) => show)
            .map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  tab === key
                    ? 'border-[#E60F6B] text-[#E60F6B]'
                    : 'border-transparent text-[#625B6E] hover:text-[#1E1B24]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
        </div>
      </div>

      {tab === 'logs' && (
        <div className="space-y-4">
          <section className="oxd-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Shift</th>
                    <th className="py-3 px-4">Check-In / Out</th>
                    <th className="py-3 px-4">Terlambat</th>
                    <th className="py-3 px-4">Durasi Kerja</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE4EC]">
                  {visibleRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#FDEBF3]/30">
                      <td className="py-3 px-4 font-mono font-semibold text-[#1E1B24]">{rec.workDate}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#1E1B24]">{rec.employeeName}</p>
                        <p className="text-[11px] text-[#625B6E]">{rec.departmentName}</p>
                      </td>
                      <td className="py-3 px-4 text-[#625B6E]">{rec.shiftName}</td>
                      <td className="py-3 px-4 font-mono">
                        {rec.checkIn ?? '—'} / {rec.checkOut ?? '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#D99022]">
                        {rec.lateMinutes > 0 ? `${rec.lateMinutes} mnt` : '0'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold">
                        {formatMinutes(rec.workedMinutes)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {currentUser && rec.employeeId === currentUser.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRecordId(rec.id);
                              setReqIn(rec.checkIn ?? rec.shiftStart);
                              setReqOut(rec.checkOut ?? rec.shiftEnd);
                              setFormError(null);
                            }}
                            className="px-3 py-1 rounded-full text-xs font-bold text-[#C40B5B] bg-[#FDEBF3] hover:bg-[#E60F6B] hover:text-white transition-colors cursor-pointer"
                          >
                            Ajukan Koreksi
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {selectedRecordId && (
            <form onSubmit={handleCorrectionSubmit} className="oxd-card p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-[#1E1B24]">Form Pengajuan Koreksi Kehadiran</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Jam Masuk Usulan (HH:MM)</label>
                  <input
                    type="text"
                    value={reqIn}
                    onChange={(e) => setReqIn(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono focus:border-[#E60F6B] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Jam Pulang Usulan (HH:MM)</label>
                  <input
                    type="text"
                    value={reqOut}
                    onChange={(e) => setReqOut(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono focus:border-[#E60F6B] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Alasan Koreksi</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Contoh: Lupa check-out karena rapat klien"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
                  />
                </div>
              </div>
              {formError && (
                <p className="p-2.5 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] font-semibold">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecordId(null)}
                  className="px-4 py-2 rounded-full font-bold text-[#625B6E] bg-[#F3EFF4] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] cursor-pointer"
                >
                  Kirim Koreksi
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {tab === 'corrections' && (
        <section className="oxd-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Karyawan</th>
                  <th className="py-3 px-4">Asli → Usulan</th>
                  <th className="py-3 px-4">Alasan</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {visibleCorrections.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono">{c.workDate}</td>
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{c.employeeName}</td>
                    <td className="py-3 px-4 font-mono">
                      ({c.originalCheckIn ?? '—'}/{c.originalCheckOut ?? '—'}) →{' '}
                      <span className="text-[#E60F6B] font-bold">
                        {c.requestedCheckIn}/{c.requestedCheckOut}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#625B6E]">{c.reason}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'shifts' && canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <section className="oxd-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#1E1B24]">Konfigurasi Shift (FR-007)</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!shiftName.trim()) return;
                onAddShift({
                  name: shiftName.trim(),
                  startTime: shiftStart,
                  endTime: shiftEnd,
                  breakMinutes: Number(shiftBreak),
                  lateToleranceMinutes: Number(shiftTol),
                  workingDays: [1, 2, 3, 4, 5],
                  isOvernight: shiftEnd < shiftStart,
                });
                setShiftName('');
              }}
              className="grid grid-cols-2 gap-3"
            >
              <div className="col-span-2">
                <label className="block font-bold mb-1">Nama Shift</label>
                <input
                  type="text"
                  value={shiftName}
                  onChange={(e) => setShiftName(e.target.value)}
                  placeholder="Shift Siang (13:00 – 21:00)"
                  className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Mulai</label>
                <input
                  type="time"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Selesai</label>
                <input
                  type="time"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Istirahat (menit)</label>
                <input
                  type="number"
                  value={shiftBreak}
                  onChange={(e) => setShiftBreak(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Toleransi Telat (menit)</label>
                <input
                  type="number"
                  value={shiftTol}
                  onChange={(e) => setShiftTol(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                />
              </div>
              <button
                type="submit"
                className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Shift
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-[#EFE4EC]">
              {shifts.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#1E1B24]">{s.name}</p>
                    <p className="text-[11px] text-[#625B6E]">
                      {s.startTime}–{s.endTime} • Istirahat {s.breakMinutes}m • Toleransi {s.lateToleranceMinutes}m
                    </p>
                  </div>
                  {s.isOvernight && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EBF2FA] text-[#3975B7] border border-[#BFD6EE] font-bold text-[10px]">
                      Lintas Hari
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="oxd-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#1E1B24]">Kalender Hari Libur Perusahaan</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!holName.trim()) return;
                onAddHoliday(holDate, holName.trim());
                setHolName('');
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="date"
                value={holDate}
                onChange={(e) => setHolDate(e.target.value)}
                className="px-3 py-2 border border-[#E2D6DF] rounded-xl"
              />
              <input
                type="text"
                value={holName}
                onChange={(e) => setHolName(e.target.value)}
                placeholder="Nama hari libur"
                className="flex-1 px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full font-bold text-white bg-[#16845B] hover:bg-[#116A49] cursor-pointer"
              >
                Tambah
              </button>
            </form>
            <div className="space-y-2">
              {holidays.map((h) => (
                <div key={h.id} className="p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] flex items-center justify-between">
                  <span className="font-bold text-[#1E1B24]">{h.name}</span>
                  <span className="font-mono text-[#E60F6B] font-bold">{h.date}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'periods' && canManage && (
        <section className="oxd-card p-5 space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-[#1E1B24]">Periode Kehadiran & Kunci Final (FR-009)</h3>
            <p className="text-[#625B6E] mt-0.5">
              Periode tidak dapat dikunci jika masih ada koreksi berstatus Menunggu. Membuka kembali periode Final wajib menyertakan alasan untuk Audit Log.
            </p>
          </div>
          {periodError && (
            <div className="p-3 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] font-semibold">
              {periodError}
            </div>
          )}
          <div className="space-y-3">
            {periods.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-[#FAF7FA] border border-[#EFE4EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#1E1B24]">{p.label}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-[#625B6E] font-mono mt-0.5">
                    {p.startDate} s/d {p.endDate}
                  </p>
                  {p.lockedBy && (
                    <p className="text-[11px] text-[#625B6E] mt-0.5">
                      Dikunci oleh {p.lockedBy} ({p.lockedAt})
                    </p>
                  )}
                </div>
                <div>
                  {p.status === 'Draft' ? (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onLockPeriod(p.id);
                        setPeriodError(res.ok ? null : res.error ?? 'Gagal mengunci periode.');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-white bg-[#3975B7] hover:bg-[#2C5E96] cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Kunci Periode (Final)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReopenId(p.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-[#9E6510] bg-[#FDF4E6] border border-[#F4D9AC] hover:bg-[#D99022] hover:text-white transition-colors cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Buka Kembali (Reopen)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {reopenId && (
            <div className="p-4 rounded-xl bg-[#FDF4E6] border border-[#F4D9AC] space-y-2">
              <p className="font-bold text-[#9E6510]">Alasan Membuka Kembali Periode Final (Wajib):</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Contoh: Penyesuaian koreksi absensi susulan divisi Operasional"
                  className="flex-1 px-3 py-2 border border-[#D99022] rounded-xl bg-white"
                />
                <button
                  type="button"
                  disabled={reopenReason.trim().length < 5}
                  onClick={() => {
                    onReopenPeriod(reopenId, reopenReason.trim());
                    setReopenId(null);
                    setReopenReason('');
                  }}
                  className="px-4 py-2 rounded-full font-bold text-white bg-[#D99022] hover:bg-[#BA791A] disabled:opacity-50 cursor-pointer"
                >
                  Konfirmasi Reopen
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
