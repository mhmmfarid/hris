import { useState, type FormEvent } from 'react';
import { CalendarPlus, Sliders, XCircle } from 'lucide-react';
import type {
  CompanyHoliday,
  Employee,
  LeaveBalance,
  LeaveRequest,
  LeaveTypeConfig,
  UserRole,
} from '../../types/hr';
import {
  calculateAvailableLeave,
  calculateWorkingDays,
  hasLeaveOverlap,
} from '../../utils/hrLogic';
import { StatusBadge } from '../StatusBadge';

interface LeaveViewProps {
  activeRole: UserRole;
  currentUser: Employee | null;
  employees: Employee[];
  leaveTypes: LeaveTypeConfig[];
  balances: LeaveBalance[];
  leaves: LeaveRequest[];
  holidays: CompanyHoliday[];
  onSubmitLeave: (payload: {
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    delegateName: string;
  }) => void;
  onCancelLeave: (leaveId: string) => void;
  onAdjustBalance: (employeeId: string, leaveTypeId: string, delta: number, reason: string) => void;
}

export function LeaveView({
  activeRole,
  currentUser,
  employees,
  leaveTypes,
  balances,
  leaves,
  holidays,
  onSubmitLeave,
  onCancelLeave,
  onAdjustBalance,
}: LeaveViewProps) {
  const canManage = activeRole === 'tenant_admin' || activeRole === 'hr';
  const [leaveTypeId, setLeaveTypeId] = useState(leaveTypes[0]?.id ?? '');
  const [startDate, setStartDate] = useState('2027-01-19');
  const [endDate, setEndDate] = useState('2027-01-20');
  const [reason, setReason] = useState('');
  const [delegateName, setDelegateName] = useState(
    employees.find((e) => e.id !== currentUser?.id)?.name ?? ''
  );
  const [error, setError] = useState<string | null>(null);

  // HR Balance Adjustment state (US-15, FR-010)
  const [adjEmpId, setAdjEmpId] = useState(employees[0]?.id ?? '');
  const [adjTypeId, setAdjTypeId] = useState(leaveTypes[0]?.id ?? '');
  const [adjDelta, setAdjDelta] = useState(2);
  const [adjReason, setAdjReason] = useState('');

  const holidayDates = holidays.map((h) => h.date);
  const computedDays = calculateWorkingDays(startDate, endDate, holidayDates);
  const myBalances = currentUser ? balances.filter((b) => b.employeeId === currentUser.id) : [];
  const selectedBalance = myBalances.find((b) => b.leaveTypeId === leaveTypeId);
  const availableDays = selectedBalance ? calculateAvailableLeave(selectedBalance) : 12;

  const visibleLeaves =
    activeRole === 'employee' && currentUser
      ? leaves.filter((l) => l.employeeId === currentUser.id)
      : leaves;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (computedDays <= 0) {
      setError('Rentang tanggal harus mencakup minimal 1 hari kerja di luar akhir pekan & libur.');
      return;
    }
    if (startDate.slice(0, 4) !== endDate.slice(0, 4)) {
      setError('Pengajuan cuti lintas tahun harus dipecah menjadi dua pengajuan terpisah (FR-010).');
      return;
    }
    if (computedDays > availableDays) {
      setError(`INSUFFICIENT_BALANCE (422): Durasi ${computedDays} hari melebihi saldo tersedia (${availableDays} hari).`);
      return;
    }
    if (hasLeaveOverlap(leaves, currentUser.id, startDate, endDate)) {
      setError('LEAVE_OVERLAP (409): Tanggal cuti tumpang tindih dengan pengajuan yang sedang Menunggu/Disetujui.');
      return;
    }
    if (reason.trim().length < 6) {
      setError('Alasan cuti wajib diisi minimal 6 karakter.');
      return;
    }
    setError(null);
    onSubmitLeave({
      leaveTypeId: leaveTypeId || leaveTypes[0]?.id,
      startDate,
      endDate,
      days: computedDays,
      reason: reason.trim(),
      delegateName: delegateName.trim() || 'Tim Terkait',
    });
    setReason('');
  };

  return (
    <div className="space-y-5">
      {/* Balance Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {leaveTypes.map((lt) => {
          const bal = myBalances.find((b) => b.leaveTypeId === lt.id);
          const avail = bal ? calculateAvailableLeave(bal) : lt.defaultQuota;
          return (
            <div key={lt.id} className="oxd-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#625B6E]">{lt.name}</p>
                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FDEBF3] text-[#C40B5B]">
                  {lt.code}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#1E1B24] font-mono mt-2">
                {avail} <span className="text-xs font-normal text-[#625B6E]">hari tersedia</span>
              </p>
              {bal && (
                <p className="text-[11px] text-[#625B6E] mt-1 font-mono">
                  Kuota {bal.entitled + bal.adjustment} • Terpakai {bal.used} • Reservasi {bal.pending}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Apply Leave Form (US-16) */}
        <form onSubmit={handleSubmit} className="oxd-card p-5 space-y-3.5 text-xs h-fit">
          <div className="flex items-center gap-2 pb-2 border-b border-[#EFE4EC]">
            <CalendarPlus className="w-4 h-4 text-[#E60F6B]" />
            <h2 className="text-sm font-bold text-[#1E1B24]">Ajukan Cuti Baru</h2>
          </div>

          <div>
            <label className="block font-bold mb-1">Jenis Cuti</label>
            <select
              value={leaveTypeId}
              onChange={(e) => setLeaveTypeId(e.target.value)}
              className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
            >
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Tanggal Selesai</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] flex items-center justify-between">
            <span className="text-[#625B6E]">Durasi Hari Kerja (non-libur)</span>
            <span className="font-mono font-bold text-[#E60F6B]">{computedDays} hari</span>
          </div>

          <div>
            <label className="block font-bold mb-1">Delegasi Tugas</label>
            <input
              type="text"
              value={delegateName}
              onChange={(e) => setDelegateName(e.target.value)}
              placeholder="Nama rekan delegasi"
              className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Alasan Cuti</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Jelaskan keperluan cuti Anda..."
              className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl resize-none focus:border-[#E60F6B] outline-none"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] shadow-sm transition-colors cursor-pointer"
          >
            Kirim Pengajuan Cuti
          </button>
        </form>

        {/* Leave List & HR Balance Adjustment */}
        <div className="lg:col-span-2 space-y-5">
          <section className="oxd-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#EFE4EC]">
              <h2 className="text-sm font-bold text-[#1E1B24]">Daftar Pengajuan Cuti</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Jenis & Tanggal</th>
                    <th className="py-3 px-4">Durasi</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE4EC]">
                  {visibleLeaves.map((l) => {
                    const canCancel =
                      currentUser &&
                      l.employeeId === currentUser.id &&
                      (l.status === 'Menunggu' || (l.status === 'Disetujui' && l.startDate > '2026-12-29'));
                    return (
                      <tr key={l.id} className="hover:bg-[#FDEBF3]/30">
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#1E1B24]">{l.employeeName}</p>
                          <p className="text-[11px] text-[#625B6E]">{l.departmentName}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#1E1B24]">{l.leaveTypeName}</p>
                          <p className="text-[11px] font-mono text-[#625B6E]">
                            {l.startDate} s/d {l.endDate}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">{l.days} hr</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={l.status} />
                          {l.reviewerNote && (
                            <p className="text-[10px] text-[#625B6E] mt-0.5 max-w-[160px] truncate">
                              {l.reviewerNote}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelLeave(l.id)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[#D64545] bg-[#FCECEC] hover:bg-[#D64545] hover:text-white font-bold transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Batalkan
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {canManage && (
            <section className="oxd-card p-5 text-xs space-y-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#16845B]" />
                <h3 className="text-sm font-bold text-[#1E1B24]">Penyesuaian Saldo Cuti Manual (HR • Ledger)</h3>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!adjReason.trim()) return;
                  onAdjustBalance(adjEmpId || employees[0]?.id, adjTypeId || leaveTypes[0]?.id, Number(adjDelta), adjReason.trim());
                  setAdjReason('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
              >
                <div>
                  <label className="block font-bold mb-1">Karyawan</label>
                  <select
                    value={adjEmpId}
                    onChange={(e) => setAdjEmpId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {employees
                      .filter((e) => e.employmentStatus !== 'offboarded')
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Jenis Cuti</label>
                  <select
                    value={adjTypeId}
                    onChange={(e) => setAdjTypeId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {leaveTypes.map((lt) => (
                      <option key={lt.id} value={lt.id}>
                        {lt.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Delta (+/- hari)</label>
                  <input
                    type="number"
                    value={adjDelta}
                    onChange={(e) => setAdjDelta(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Alasan Penyesuaian</label>
                  <input
                    type="text"
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder="Carry-over / bonus cuti"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#16845B] outline-none"
                  />
                </div>
                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full font-bold text-white bg-[#16845B] hover:bg-[#116A49] transition-colors cursor-pointer"
                  >
                    Terapkan Penyesuaian & Catat Audit
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
