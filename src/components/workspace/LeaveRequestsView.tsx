import { useState, type FormEvent } from 'react';
import { Check, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  ApprovalStatus,
  Employee,
  LeaveRequest,
  LeaveType,
  PortalRole,
} from '../../types/hr';
import { calculateWorkingDays, validateLeaveRequest } from '../../utils/hrLogic';

interface LeaveRequestsViewProps {
  portalRole: PortalRole;
  currentEmployee: Employee;
  employees: Employee[];
  leaves: LeaveRequest[];
  onSubmitLeave: (payload: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    delegateName: string;
  }) => void;
  onCancelLeave: (leaveId: string) => void;
  onApproveLeave: (leaveId: string, note?: string) => void;
  onRejectLeave: (leaveId: string, note?: string) => void;
}

const STATUS_STYLE: Record<ApprovalStatus, string> = {
  Menunggu: 'text-amber-700 font-semibold',
  Disetujui: 'text-emerald-700 font-semibold',
  Ditolak: 'text-red-700 font-semibold',
};

export function LeaveRequestsView({
  portalRole,
  currentEmployee,
  employees,
  leaves,
  onSubmitLeave,
  onCancelLeave,
  onApproveLeave,
  onRejectLeave,
}: LeaveRequestsViewProps) {
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(portalRole === 'employee');

  // Form state
  const [leaveType, setLeaveType] = useState<LeaveType>('Cuti Tahunan');
  const [startDate, setStartDate] = useState('2027-01-18');
  const [endDate, setEndDate] = useState('2027-01-19');
  const [reason, setReason] = useState('');
  const [delegateName, setDelegateName] = useState(
    employees.find((e) => e.id !== currentEmployee.id)?.name || 'Nadia Putri Wijaya'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [noteByLeaveId, setNoteByLeaveId] = useState<Record<string, string>>({});

  const remainingAnnual = Math.max(
    0,
    currentEmployee.annualLeaveQuota - currentEmployee.annualLeaveUsed
  );
  const computedDays = calculateWorkingDays(startDate, endDate);

  const visibleLeaves = leaves.filter((item) => {
    const scopeMatch = portalRole === 'hr' ? true : item.employeeId === currentEmployee.id;
    const statusMatch = statusFilter === 'Semua' || item.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const queryMatch =
      !q ||
      item.employeeName.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.reason.toLowerCase().includes(q);
    return scopeMatch && statusMatch && queryMatch;
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateLeaveRequest({
      type: leaveType,
      startDate,
      endDate,
      reason,
      delegateName,
      remainingAnnualLeave: remainingAnnual,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    onSubmitLeave({
      type: leaveType,
      startDate,
      endDate,
      days: computedDays,
      reason: reason.trim(),
      delegateName,
    });
    setReason('');
    if (portalRole === 'hr') {
      setShowForm(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {portalRole === 'hr' ? 'Persetujuan & Pengajuan Cuti' : 'Pengajuan Cuti Karyawan'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {portalRole === 'hr'
              ? 'Tinjau, setujui, atau tolak pengajuan cuti seluruh karyawan serta pantau saldo kuota otomatis.'
              : 'Ajukan cuti tahunan, sakit, atau izin khusus dan pantau status persetujuan dari HR.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Sembunyikan Formulir' : 'Buat Pengajuan Cuti'}
        </button>
      </div>

      {/* Quota Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Sisa Cuti Tahunan ({currentEmployee.name})</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {remainingAnnual} hari
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Kuota {currentEmployee.annualLeaveQuota} hari · Terpakai {currentEmployee.annualLeaveUsed} hari
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Cuti Sakit Tercatat</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {currentEmployee.sickLeaveUsed} hari
          </p>
          <p className="text-xs text-slate-500 mt-1">Wajib melampirkan keterangan dokter &gt; 1 hari</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            {portalRole === 'hr' ? 'Total Menunggu Persetujuan HR' : 'Pengajuan Saya Menunggu'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1.5">
            {
              leaves.filter(
                (l) =>
                  l.status === 'Menunggu' &&
                  (portalRole === 'hr' || l.employeeId === currentEmployee.id)
              ).length
            }
          </p>
          <p className="text-xs text-slate-500 mt-1">Estimasi persetujuan maksimal 1 hari kerja</p>
        </div>
      </section>

      {/* Collapsible Leave Submission Form */}
      {showForm && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Formulir Pengajuan Cuti Baru</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengajukan atas nama <span className="font-medium text-slate-800">{currentEmployee.name}</span> ({currentEmployee.department})
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="leave-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Jenis Cuti
                </label>
                <select
                  id="leave-type"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                >
                  <option value="Cuti Tahunan">Cuti Tahunan</option>
                  <option value="Cuti Sakit">Cuti Sakit</option>
                  <option value="Izin Khusus">Izin Khusus</option>
                </select>
              </div>

              <div>
                <label htmlFor="leave-start" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tanggal Mulai
                </label>
                <input
                  id="leave-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                />
                {errors.startDate && <p className="text-xs text-red-700 mt-1">{errors.startDate}</p>}
              </div>

              <div>
                <label htmlFor="leave-end" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tanggal Selesai
                </label>
                <input
                  id="leave-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                />
                {errors.endDate && <p className="text-xs text-red-700 mt-1">{errors.endDate}</p>}
              </div>

              <div>
                <label htmlFor="leave-delegate" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Delegasi Pekerjaan
                </label>
                <select
                  id="leave-delegate"
                  value={delegateName}
                  onChange={(e) => setDelegateName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                >
                  {employees
                    .filter((e) => e.id !== currentEmployee.id && e.status !== 'Nonaktif')
                    .map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name} ({emp.department})
                      </option>
                    ))}
                </select>
                {errors.delegateName && (
                  <p className="text-xs text-red-700 mt-1">{errors.delegateName}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="leave-reason" className="block text-xs font-medium text-slate-700 mb-1.5">
                Alasan Pengajuan
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tuliskan keperluan cuti serta catatan serah terima pekerjaan..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              />
              {errors.reason && <p className="text-xs text-red-700 mt-1">{errors.reason}</p>}
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-slate-600">
                Total durasi dihitung otomatis:{' '}
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {computedDays} hari kerja
                </span>{' '}
                (Sabtu & Minggu dilewati)
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  Kirim Pengajuan Cuti
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Filter Toolbar & Leave Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filter status cuti"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto max-w-full"
          >
            {(['Semua', 'Menunggu', 'Disetujui', 'Ditolak'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <label htmlFor="leave-search" className="sr-only">
              Cari pengajuan cuti
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="leave-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, jenis cuti, atau alasan..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 outline-none"
            />
          </div>
        </div>

        {visibleLeaves.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">Tidak ada data pengajuan cuti</p>
            <p className="text-xs text-slate-500 mt-1">
              Ubah filter status atau buat pengajuan cuti baru menggunakan tombol di atas.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {visibleLeaves.map((leave) => (
              <div
                key={leave.id}
                className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-semibold text-slate-900">{leave.employeeName}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600">{leave.department}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-medium text-slate-800">{leave.type}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className={`text-xs ${STATUS_STYLE[leave.status]}`}>{leave.status}</span>
                  </div>

                  <p className="text-xs font-mono text-slate-600 tabular-nums">
                    {leave.startDate} s/d {leave.endDate} ({leave.days} hari kerja) · Delegasi:{' '}
                    <span className="font-sans text-slate-700">{leave.delegateName}</span> · Diajukan{' '}
                    {leave.submittedAt}
                  </p>

                  <p className="text-sm text-slate-700">{leave.reason}</p>

                  {leave.reviewerNote && (
                    <p className="text-xs text-slate-500">Catatan HR: {leave.reviewerNote}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {portalRole === 'hr' && leave.status === 'Menunggu' && (
                    <>
                      <input
                        type="text"
                        aria-label={`Catatan persetujuan untuk ${leave.employeeName}`}
                        value={noteByLeaveId[leave.id] || ''}
                        onChange={(e) =>
                          setNoteByLeaveId((prev) => ({ ...prev, [leave.id]: e.target.value }))
                        }
                        placeholder="Catatan opsional..."
                        className="w-40 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onApproveLeave(leave.id, noteByLeaveId[leave.id])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectLeave(leave.id, noteByLeaveId[leave.id])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        Tolak
                      </button>
                    </>
                  )}

                  {portalRole === 'employee' && leave.status === 'Menunggu' && (
                    <button
                      type="button"
                      onClick={() => onCancelLeave(leave.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:text-red-700 hover:border-red-300 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Batalkan
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
