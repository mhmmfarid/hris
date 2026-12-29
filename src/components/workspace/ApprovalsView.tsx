import { useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import type {
  AttendanceCorrection,
  Employee,
  LeaveRequest,
  UserRole,
} from '../../types/hr';
import { canApproveRequest } from '../../utils/hrLogic';
import { StatusBadge } from '../StatusBadge';

interface ApprovalsViewProps {
  activeRole: UserRole;
  currentUser: Employee | null;
  employees: Employee[];
  leaves: LeaveRequest[];
  corrections: AttendanceCorrection[];
  onDecideLeave: (leaveId: string, decision: 'Disetujui' | 'Ditolak', note: string) => void;
  onDecideCorrection: (correctionId: string, decision: 'Disetujui' | 'Ditolak', note: string) => void;
}

export function ApprovalsView({
  activeRole,
  currentUser,
  employees,
  leaves,
  corrections,
  onDecideLeave,
  onDecideCorrection,
}: ApprovalsViewProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const pendingLeaves = leaves.filter((l) => l.status === 'Menunggu');
  const pendingCorrections = corrections.filter((c) => c.status === 'Menunggu');

  const handleLeaveAction = (req: LeaveRequest, decision: 'Disetujui' | 'Ditolak') => {
    const requester = employees.find((e) => e.id === req.employeeId);
    const check = canApproveRequest(
      activeRole,
      currentUser?.id ?? null,
      req.employeeId,
      requester?.managerId ?? null
    );
    if (!check.allowed) {
      setError(check.reason ?? 'Tidak berwenang.');
      return;
    }
    const note = notes[req.id]?.trim() ?? '';
    if (decision === 'Ditolak' && note.length < 4) {
      setError('Catatan alasan penolakan wajib diisi sebelum menolak pengajuan (US-17).');
      return;
    }
    setError(null);
    onDecideLeave(req.id, decision, note);
  };

  const handleCorrectionAction = (cor: AttendanceCorrection, decision: 'Disetujui' | 'Ditolak') => {
    const requester = employees.find((e) => e.id === cor.employeeId);
    const check = canApproveRequest(
      activeRole,
      currentUser?.id ?? null,
      cor.employeeId,
      requester?.managerId ?? null
    );
    if (!check.allowed) {
      setError(check.reason ?? 'Tidak berwenang.');
      return;
    }
    const note = notes[cor.id]?.trim() ?? '';
    if (decision === 'Ditolak' && note.length < 4) {
      setError('Catatan alasan penolakan wajib diisi sebelum menolak koreksi (US-14).');
      return;
    }
    setError(null);
    onDecideCorrection(cor.id, decision, note);
  };

  return (
    <div className="space-y-5">
      <div className="oxd-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B24]">Pusat Persetujuan (Approvals)</h2>
          <p className="text-xs text-[#625B6E]">
            Persetujuan satu tingkat untuk cuti dan koreksi absensi. Self-approval diblokir otomatis (BR-06).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FDF4E6] text-[#9E6510] border border-[#F4D9AC] text-xs font-bold">
          <ShieldAlert className="w-4 h-4 text-[#D99022]" />
          {pendingLeaves.length + pendingCorrections.length} Menunggu Keputusan
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-xs font-semibold text-[#D64545]">
          {error}
        </div>
      )}

      {/* Pending Leaves */}
      <section className="oxd-card p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#1E1B24]">
          Permohonan Cuti Menunggu ({pendingLeaves.length})
        </h3>
        {pendingLeaves.length === 0 ? (
          <p className="text-xs text-[#625B6E]">Tidak ada permohonan cuti yang menunggu keputusan.</p>
        ) : (
          <div className="space-y-3">
            {pendingLeaves.map((req) => {
              const requester = employees.find((e) => e.id === req.employeeId);
              const perm = canApproveRequest(
                activeRole,
                currentUser?.id ?? null,
                req.employeeId,
                requester?.managerId ?? null
              );
              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-[#FAF7FA] border border-[#EFE4EC] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#1E1B24]">{req.employeeName}</span>
                      <StatusBadge status={req.status} />
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FDEBF3] text-[#C40B5B] font-bold">
                        {req.leaveTypeName} • {req.days} hari
                      </span>
                    </div>
                    <p className="font-mono text-[#625B6E]">
                      {req.startDate} s/d {req.endDate} • Delegasi: {req.delegateName}
                    </p>
                    <p className="text-[#1E1B24]">{req.reason}</p>
                    {!perm.allowed && (
                      <p className="text-[#B57414] font-semibold">{perm.reason}</p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={notes[req.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Catatan (wajib jika tolak)"
                      className="px-3 py-2 rounded-xl border border-[#E2D6DF] bg-white text-xs min-w-[190px] focus:border-[#E60F6B] outline-none"
                    />
                    <button
                      type="button"
                      disabled={!perm.allowed}
                      onClick={() => handleLeaveAction(req, 'Disetujui')}
                      className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full font-bold text-white bg-[#16845B] hover:bg-[#116A49] disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Setujui
                    </button>
                    <button
                      type="button"
                      disabled={!perm.allowed}
                      onClick={() => handleLeaveAction(req, 'Ditolak')}
                      className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full font-bold text-white bg-[#D64545] hover:bg-[#B63434] disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Tolak
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pending Corrections */}
      <section className="oxd-card p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#1E1B24]">
          Koreksi Absensi Menunggu ({pendingCorrections.length})
        </h3>
        {pendingCorrections.length === 0 ? (
          <p className="text-xs text-[#625B6E]">Tidak ada pengajuan koreksi absensi yang menunggu.</p>
        ) : (
          <div className="space-y-3">
            {pendingCorrections.map((cor) => {
              const requester = employees.find((e) => e.id === cor.employeeId);
              const perm = canApproveRequest(
                activeRole,
                currentUser?.id ?? null,
                cor.employeeId,
                requester?.managerId ?? null
              );
              return (
                <div
                  key={cor.id}
                  className="p-4 rounded-2xl bg-[#FAF7FA] border border-[#EFE4EC] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#1E1B24]">{cor.employeeName}</span>
                      <StatusBadge status={cor.status} />
                      <span className="font-mono text-[#E60F6B] font-bold">{cor.workDate}</span>
                    </div>
                    <p className="font-mono text-[#625B6E]">
                      Asli: {cor.originalCheckIn ?? '—'}/{cor.originalCheckOut ?? '—'} → Usulan:{' '}
                      <strong className="text-[#1E1B24]">
                        {cor.requestedCheckIn}/{cor.requestedCheckOut}
                      </strong>
                    </p>
                    <p className="text-[#1E1B24]">{cor.reason}</p>
                    {!perm.allowed && (
                      <p className="text-[#B57414] font-semibold">{perm.reason}</p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={notes[cor.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [cor.id]: e.target.value }))}
                      placeholder="Catatan (wajib jika tolak)"
                      className="px-3 py-2 rounded-xl border border-[#E2D6DF] bg-white text-xs min-w-[190px] focus:border-[#E60F6B] outline-none"
                    />
                    <button
                      type="button"
                      disabled={!perm.allowed}
                      onClick={() => handleCorrectionAction(cor, 'Disetujui')}
                      className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full font-bold text-white bg-[#16845B] hover:bg-[#116A49] disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Setujui
                    </button>
                    <button
                      type="button"
                      disabled={!perm.allowed}
                      onClick={() => handleCorrectionAction(cor, 'Ditolak')}
                      className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full font-bold text-white bg-[#D64545] hover:bg-[#B63434] disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Tolak
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
