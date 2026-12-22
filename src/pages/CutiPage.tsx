import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { formatRentangTanggal } from '../lib/format';
import { calculateWorkingDays, getAvailableLeaveBalance } from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import {
  Button,
  DataStateGate,
  INPUT_CLASS,
  Modal,
  SELECT_CLASS,
} from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

export function CutiPage({ store }: { store: HrisStore }) {
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  // Form fields
  const [leaveTypeId, setLeaveTypeId] = useState(store.leaveTypes[0]?.id ?? '');
  const [startDate, setStartDate] = useState('2026-12-29');
  const [endDate, setEndDate] = useState('2026-12-30');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const empById = useMemo(
    () => new Map(store.allTenantEmployees.map((e) => [e.id, e])),
    [store.allTenantEmployees]
  );

  const myBalances = useMemo(() => {
    if (!store.activeUser.employeeId) return [];
    return store.leaveBalances.filter((lb) => lb.employeeId === store.activeUser.employeeId);
  }, [store.leaveBalances, store.activeUser.employeeId]);

  const holidayDates = useMemo(() => store.holidays.map((h) => h.date), [store.holidays]);
  const previewWorkingDays = useMemo(
    () => calculateWorkingDays(startDate, endDate, holidayDates),
    [startDate, endDate, holidayDates]
  );

  const visibleIds = useMemo(
    () => new Set(store.visibleEmployees.map((e) => e.id)),
    [store.visibleEmployees]
  );

  const scopedRequests = useMemo(() => {
    return store.leaveRequests.filter((lr) => {
      if (!visibleIds.has(lr.employeeId)) return false;
      if (statusFilter !== 'all' && lr.status !== statusFilter) return false;
      return true;
    });
  }, [store.leaveRequests, visibleIds, statusFilter]);

  const cancelTarget = useMemo(
    () => store.leaveRequests.find((lr) => lr.id === cancelTargetId) ?? null,
    [store.leaveRequests, cancelTargetId]
  );

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = store.submitLeaveRequest({
      leaveTypeId: leaveTypeId || store.leaveTypes[0]?.id || '',
      startDate,
      endDate,
      reason,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal mengajukan cuti.');
      return;
    }
    setReason('');
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-title text-[var(--foreground)]">Cuti</h1>
          <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
            Saldo dihitung dalam hari kerja aktif di luar akhir pekan dan hari libur perusahaan
          </p>
        </div>
        {store.activeUser.employeeId && !showForm && (
          <Button
            variant="primary"
            onClick={() => {
              setFormError(null);
              setShowForm(true);
            }}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Ajukan cuti
          </Button>
        )}
      </div>

      {/* Compact Single-Line Balance Strip (Anti-Slop: no row of big colorful stat cards!) */}
      {myBalances.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-y border-[var(--border)] py-3">
          {myBalances.map((lb) => {
            const lt = store.leaveTypes.find((t) => t.id === lb.leaveTypeId);
            const avail = getAvailableLeaveBalance(lb);
            return (
              <div key={lb.id} className="tabular-nums">
                <span className="type-caption text-[var(--muted-foreground)]">
                  {lt?.name ?? 'Cuti'} ({lb.periodYear}):{' '}
                </span>
                <strong className="type-body font-semibold text-[var(--foreground)]">
                  {avail} hari tersedia
                </strong>
                <span className="type-caption text-[var(--muted-foreground)]">
                  {' '}
                  · {lb.used} terpakai
                  {lb.pending > 0 ? ` · ${lb.pending} menunggu` : ''}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Single-column Leave Application Form (max 560px per DESIGN.md 7.3) */}
      {showForm && (
        <section className="max-w-[560px] rounded-[8px] border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="type-section text-[var(--foreground)] mb-4">Formulir pengajuan cuti</h2>
          <form onSubmit={handleSubmitLeave} className="space-y-4">
            <div>
              <label htmlFor="leave-type" className="block type-label mb-1">
                Jenis cuti
              </label>
              <select
                id="leave-type"
                value={leaveTypeId || store.leaveTypes[0]?.id || ''}
                onChange={(e) => setLeaveTypeId(e.target.value)}
                className={`${SELECT_CLASS} w-full`}
              >
                {store.leaveTypes.map((lt) => {
                  const bal = myBalances.find((b) => b.leaveTypeId === lt.id);
                  const avail = bal ? getAvailableLeaveBalance(bal) : 0;
                  return (
                    <option key={lt.id} value={lt.id}>
                      {lt.name} (sisa {avail} hari)
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="leave-start" className="block type-label mb-1">
                  Tanggal mulai
                </label>
                <input
                  id="leave-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                  required
                />
              </div>
              <div>
                <label htmlFor="leave-end" className="block type-label mb-1">
                  Tanggal selesai
                </label>
                <input
                  id="leave-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                  required
                />
              </div>
            </div>

            <p className="type-caption tabular-nums text-[var(--muted-foreground)]">
              Durasi terhitung: <strong className="text-[var(--foreground)]">{previewWorkingDays} hari kerja</strong>{' '}
              (hari libur nasional dan akhir pekan otomatis dikecualikan).
            </p>

            <div>
              <label htmlFor="leave-reason" className="block type-label mb-1">
                Alasan pengajuan
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tulis keperluan cuti secara ringkas..."
                className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--card)] p-3 text-[16px] md:text-[15px] text-[var(--foreground)]"
              />
            </div>

            {formError && (
              <p role="alert" className="type-body font-semibold" style={{ color: 'var(--destructive)' }}>
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" variant="primary">
                Ajukan cuti
              </Button>
              <Button variant="secondary" onClick={() => setShowForm(false)}>
                Batal
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-section text-[var(--foreground)]">
          {store.isHr ? 'Daftar pengajuan cuti' : store.isManager ? 'Pengajuan cuti tim dan pribadi' : 'Riwayat pengajuan cuti'}
        </h2>
        <select
          aria-label="Filter status cuti"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="all">Semua status</option>
          <option value="menunggu">Menunggu</option>
          <option value="disetujui">Disetujui</option>
          <option value="ditolak">Ditolak</option>
          <option value="dibatalkan">Dibatalkan</option>
        </select>
      </div>

      {/* Request List */}
      <DataStateGate
        state={store.viewState}
        isEmpty={scopedRequests.length === 0}
        emptyTitle="Belum ada pengajuan cuti"
        emptyDescription="Ajukan cuti baru untuk memesan hari kerja dari saldo tahunan Anda."
        emptyAction={
          store.activeUser.employeeId ? (
            <Button variant="primary" onClick={() => setShowForm(true)}>
              Ajukan cuti
            </Button>
          ) : undefined
        }
        onRetry={store.triggerReload}
      >
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Karyawan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Jenis & alasan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Tanggal</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                    Hari kerja
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Status</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {scopedRequests.map((lr) => {
                  const emp = empById.get(lr.employeeId);
                  const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
                  const isOwn = lr.employeeId === store.activeUser.employeeId;
                  const canCancel = isOwn && lr.status === 'menunggu';
                  const canReview =
                    !isOwn && lr.status === 'menunggu' && (store.isHr || store.isManager);

                  return (
                    <tr key={lr.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body font-semibold">
                        {emp?.fullName ?? 'Karyawan'}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="type-body">{lt?.name ?? 'Cuti'}</div>
                        <div className="type-caption text-[var(--muted-foreground)] max-w-[300px] truncate">
                          {lr.reason}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 type-body tabular-nums whitespace-nowrap">
                        {formatRentangTanggal(lr.startDate, lr.endDate)}
                      </td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">
                        {lr.workingDays} hr
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={lr.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {canCancel && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setCancelTargetId(lr.id)}
                          >
                            Batalkan
                          </Button>
                        )}
                        {canReview && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => store.openApprovalItem(`leave:${lr.id}`)}
                          >
                            Tinjau
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <ul className="md:hidden divide-y divide-[var(--border)]">
            {scopedRequests.map((lr) => {
              const emp = empById.get(lr.employeeId);
              const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
              const isOwn = lr.employeeId === store.activeUser.employeeId;
              return (
                <li key={lr.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="type-body font-semibold text-[var(--foreground)]">
                        {emp?.fullName ?? 'Karyawan'}
                      </p>
                      <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                        {lt?.name ?? 'Cuti'} · {formatRentangTanggal(lr.startDate, lr.endDate)} ({lr.workingDays} hr)
                      </p>
                    </div>
                    <StatusBadge status={lr.status} />
                  </div>
                  <p className="type-caption text-[var(--muted-foreground)]">{lr.reason}</p>
                  {isOwn && lr.status === 'menunggu' && (
                    <div className="pt-1">
                      <Button variant="secondary" size="sm" onClick={() => setCancelTargetId(lr.id)}>
                        Batalkan cuti
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </DataStateGate>

      {/* Cancel Confirmation Modal (DESIGN.md 9: sebut objek dan akibatnya) */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTargetId(null)}
        title={
          cancelTarget
            ? `Batalkan cuti ${formatRentangTanggal(cancelTarget.startDate, cancelTarget.endDate)}?`
            : 'Batalkan cuti?'
        }
        description={
          cancelTarget
            ? `Reservasi ${cancelTarget.workingDays} hari kerja akan dikembalikan ke saldo cuti Anda.`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTargetId(null)}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (cancelTarget) store.cancelLeaveRequest(cancelTarget.id);
                setCancelTargetId(null);
              }}
            >
              Batalkan cuti
            </Button>
          </>
        }
      />
    </div>
  );
}
