import { useMemo, useState } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import { formatDurasiMenit, formatRentangTanggal, formatTanggal } from '../lib/format';
import {
  calculateAttendanceMetrics,
  canDecideRequest,
  getAvailableLeaveBalance,
} from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import type { RequestStatus } from '../types/hris';
import { PitaWaktu, PitaWaktuAxis } from '../components/ui/PitaWaktu';
import { Button, DataStateGate, Modal } from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

type QueueFilter = 'menunggu' | 'selesai' | 'semua';

interface UnifiedApprovalItem {
  key: string;
  kind: 'leave' | 'correction';
  id: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  title: string;
  dateSummary: string;
  submittedAt: string;
  status: RequestStatus;
  reason: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
}

export function PersetujuanPage({ store }: { store: HrisStore }) {
  const [filter, setFilter] = useState<QueueFilter>('menunggu');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(store.selectedApprovalKey));
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);

  if (!store.isHr && !store.isManager) {
    return (
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10">
        <h1 className="type-section text-[var(--foreground)]">Tanpa akses</h1>
        <p className="mt-1 type-body text-[var(--muted-foreground)]">
          Halaman persetujuan hanya tersedia untuk Manager, HR, dan Tenant Admin.
        </p>
      </div>
    );
  }

  const empById = useMemo(
    () => new Map(store.allTenantEmployees.map((e) => [e.id, e])),
    [store.allTenantEmployees]
  );
  const deptById = useMemo(
    () => new Map(store.departments.map((d) => [d.id, d.name])),
    [store.departments]
  );

  // Build unified queue strictly scoped to actor's authority (PRD 2.1)
  const allItems: UnifiedApprovalItem[] = useMemo(() => {
    const inScope = (empId: string) => {
      if (store.isHr) return true;
      return empById.get(empId)?.managerId === store.activeUser.employeeId;
    };

    const leaves: UnifiedApprovalItem[] = store.leaveRequests
      .filter((lr) => inScope(lr.employeeId))
      .map((lr) => {
        const emp = empById.get(lr.employeeId);
        const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
        return {
          key: `leave:${lr.id}`,
          kind: 'leave',
          id: lr.id,
          employeeId: lr.employeeId,
          employeeName: emp?.fullName ?? 'Karyawan',
          departmentName: deptById.get(emp?.departmentId ?? '') ?? '—',
          title: `${lt?.name ?? 'Cuti'} · ${lr.workingDays} hr`,
          dateSummary: formatRentangTanggal(lr.startDate, lr.endDate),
          submittedAt: lr.submittedAt,
          status: lr.status,
          reason: lr.reason,
          decidedBy: lr.decidedBy,
          decidedAt: lr.decidedAt,
          decisionNote: lr.decisionNote,
        };
      });

    const corrections: UnifiedApprovalItem[] = store.attendanceCorrections
      .filter((c) => inScope(c.employeeId))
      .map((c) => {
        const emp = empById.get(c.employeeId);
        return {
          key: `correction:${c.id}`,
          kind: 'correction',
          id: c.id,
          employeeId: c.employeeId,
          employeeName: emp?.fullName ?? 'Karyawan',
          departmentName: deptById.get(emp?.departmentId ?? '') ?? '—',
          title: 'Koreksi kehadiran',
          dateSummary: formatTanggal(c.workDate),
          submittedAt: c.submittedAt,
          status: c.status,
          reason: c.reason,
          decidedBy: c.decidedBy,
          decidedAt: c.decidedAt,
          decisionNote: c.decisionNote,
        };
      });

    return [...leaves, ...corrections];
  }, [
    store.leaveRequests,
    store.attendanceCorrections,
    store.leaveTypes,
    store.isHr,
    store.activeUser.employeeId,
    empById,
    deptById,
  ]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (filter === 'menunggu') return item.status === 'menunggu';
      if (filter === 'selesai') return item.status !== 'menunggu';
      return true;
    });
  }, [allItems, filter]);

  const activeItem =
    filteredItems.find((i) => i.key === store.selectedApprovalKey) ??
    allItems.find((i) => i.key === store.selectedApprovalKey) ??
    filteredItems[0] ??
    null;

  const leaveDetail =
    activeItem?.kind === 'leave'
      ? store.leaveRequests.find((lr) => lr.id === activeItem.id) ?? null
      : null;

  const correctionDetail =
    activeItem?.kind === 'correction'
      ? store.attendanceCorrections.find((c) => c.id === activeItem.id) ?? null
      : null;

  const activeEmp = activeItem ? empById.get(activeItem.employeeId) : undefined;
  const activeShift =
    store.shifts.find((s) => s.id === activeEmp?.shiftId) ?? store.shifts[0];

  const authCheck = activeItem
    ? canDecideRequest({
        actorRoles: store.activeUser.roles,
        actorEmployeeId: store.activeUser.employeeId,
        requesterEmployeeId: activeItem.employeeId,
        requesterManagerId: activeEmp?.managerId,
      })
    : { allowed: false };

  const handleApprove = () => {
    if (!activeItem) return;
    setDecisionError(null);
    const res =
      activeItem.kind === 'leave'
        ? store.decideLeaveRequest(activeItem.id, 'disetujui')
        : store.decideCorrection(activeItem.id, 'disetujui');
    if (!res.ok && res.error) {
      setDecisionError(res.error);
    }
  };

  const handleConfirmReject = () => {
    if (!activeItem) return;
    setDecisionError(null);
    const res =
      activeItem.kind === 'leave'
        ? store.decideLeaveRequest(activeItem.id, 'ditolak', rejectNote)
        : store.decideCorrection(activeItem.id, 'ditolak', rejectNote);
    if (!res.ok) {
      setDecisionError(res.error ?? 'Gagal menolak pengajuan.');
      return;
    }
    setRejectModalOpen(false);
    setRejectNote('');
  };

  const pendingCount = allItems.filter((i) => i.status === 'menunggu').length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="type-title text-[var(--foreground)]">Persetujuan</h1>
        <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
          Tinjau permohonan cuti dan koreksi kehadiran tim secara terstruktur
        </p>
      </div>

      {/* Filter Tabs */}
      <div role="tablist" className="flex items-center gap-1 border-b border-[var(--border)]">
        {[
          { id: 'menunggu' as const, label: `Menunggu (${pendingCount})` },
          { id: 'selesai' as const, label: `Selesai (${allItems.length - pendingCount})` },
          { id: 'semua' as const, label: `Semua (${allItems.length})` },
        ].map((t) => {
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setFilter(t.id);
                setDecisionError(null);
              }}
              className={`min-h-[40px] px-3.5 py-2 text-[14px] tabular-nums whitespace-nowrap border-b-2 cursor-pointer ${
                active
                  ? 'border-[var(--primary)] text-[var(--primary)] font-semibold'
                  : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <DataStateGate
        state={store.viewState}
        isEmpty={filteredItems.length === 0}
        emptyTitle={
          filter === 'menunggu'
            ? 'Semua pengajuan telah diputuskan'
            : 'Belum ada riwayat persetujuan'
        }
        emptyDescription={
          filter === 'menunggu'
            ? 'Tidak ada permohonan cuti atau koreksi kehadiran yang menunggu tindakan Anda.'
            : 'Riwayat keputusan akan tampil di sini.'
        }
        emptyAction={
          filter === 'menunggu' ? (
            <Button variant="secondary" onClick={() => setFilter('semua')}>
              Lihat riwayat semua
            </Button>
          ) : undefined
        }
        onRetry={store.triggerReload}
      >
        {/* Split-Pane Layout (DESIGN.md 7.3: Daftar di kiri, detail di panel kanan; ponsel pindah halaman) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left List */}
          <div
            className={`lg:col-span-5 rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-hidden ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            <ul className="divide-y divide-[var(--border)]">
              {filteredItems.map((item) => {
                const selected = activeItem?.key === item.key;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => {
                        store.setSelectedApprovalKey(item.key);
                        setMobileDetailOpen(true);
                        setDecisionError(null);
                      }}
                      className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent)]'
                          : 'bg-[var(--card)] hover:bg-[var(--background)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`type-body font-semibold truncate ${
                              selected ? 'text-[var(--primary)]' : 'text-[var(--foreground)]'
                            }`}
                          >
                            {item.employeeName}
                          </p>
                          <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                            {item.title} · {item.dateSummary}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Detail Panel */}
          <div
            className={`lg:col-span-7 rounded-[8px] border border-[var(--border)] bg-[var(--card)] ${
              mobileDetailOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {activeItem ? (
              <div className="divide-y divide-[var(--border)]">
                {/* Mobile back header */}
                <div className="lg:hidden px-5 py-3 bg-[var(--background)]">
                  <button
                    type="button"
                    onClick={() => setMobileDetailOpen(false)}
                    className="inline-flex items-center gap-1.5 type-label text-[var(--foreground)] cursor-pointer"
                  >
                    <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                    Kembali ke daftar
                  </button>
                </div>

                {/* Detail Header */}
                <div className="p-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="type-section text-[var(--foreground)]">
                      {activeItem.employeeName}
                    </h2>
                    <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
                      {activeItem.departmentName} · Diajukan {activeItem.submittedAt}
                    </p>
                  </div>
                  <StatusBadge status={activeItem.status} />
                </div>

                {/* Detail Body: Leave */}
                {leaveDetail && (
                  <div className="p-5 space-y-4">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <dt className="type-caption text-[var(--muted-foreground)]">Jenis pengajuan</dt>
                        <dd className="mt-0.5 type-body font-semibold">{activeItem.title}</dd>
                      </div>
                      <div>
                        <dt className="type-caption text-[var(--muted-foreground)]">Rentang tanggal</dt>
                        <dd className="mt-0.5 type-body font-semibold tabular-nums">
                          {activeItem.dateSummary}
                        </dd>
                      </div>
                    </dl>

                    {(() => {
                      const bal = store.leaveBalances.find(
                        (lb) =>
                          lb.employeeId === leaveDetail.employeeId &&
                          lb.leaveTypeId === leaveDetail.leaveTypeId
                      );
                      if (!bal) return null;
                      const avail = getAvailableLeaveBalance(bal);
                      return (
                        <div className="rounded-[6px] border border-[var(--border)] bg-[var(--background)] px-4 py-3 type-caption tabular-nums">
                          <span className="text-[var(--muted-foreground)]">Dampak saldo cuti: </span>
                          <strong className="text-[var(--foreground)]">
                            Hak {bal.entitled} hr · Terpakai {bal.used} hr · Menunggu {bal.pending} hr · Tersedia {avail} hr
                          </strong>
                        </div>
                      );
                    })()}

                    <div>
                      <p className="type-caption text-[var(--muted-foreground)]">Alasan pemohon</p>
                      <p className="mt-1 type-body text-[var(--foreground)]">{leaveDetail.reason}</p>
                    </div>
                  </div>
                )}

                {/* Detail Body: Attendance Correction with Stacked PitaWaktu (DESIGN.md 6) */}
                {correctionDetail && activeShift && (
                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="type-caption text-[var(--muted-foreground)]">Tanggal kerja</p>
                        <p className="type-body font-semibold tabular-nums">
                          {formatTanggal(correctionDetail.workDate)} ({activeShift.name})
                        </p>
                      </div>
                    </div>

                    {(() => {
                      const oldMetrics = calculateAttendanceMetrics(
                        activeShift,
                        correctionDetail.originalCheckIn,
                        correctionDetail.originalCheckOut
                      );
                      const newMetrics = calculateAttendanceMetrics(
                        activeShift,
                        correctionDetail.requestedCheckIn,
                        correctionDetail.requestedCheckOut
                      );
                      return (
                        <div className="space-y-3 rounded-[6px] border border-[var(--border)] bg-[var(--background)]/50 p-4">
                          <PitaWaktuAxis />
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="type-caption text-[var(--muted-foreground)]">
                                Data lama (tercatat)
                              </span>
                              <span className="type-caption tabular-nums text-[var(--muted-foreground)]">
                                {oldMetrics.workedMinutes > 0
                                  ? formatDurasiMenit(oldMetrics.workedMinutes)
                                  : 'Belum lengkap'}
                              </span>
                            </div>
                            <PitaWaktu
                              scheduledStart={activeShift.startTime}
                              scheduledEnd={activeShift.endTime}
                              breakStart={activeShift.breakStart}
                              breakEnd={activeShift.breakEnd}
                              checkIn={correctionDetail.originalCheckIn}
                              checkOut={correctionDetail.originalCheckOut}
                              lateMinutes={oldMetrics.lateMinutes}
                              labelPrefix="Data lama"
                            />
                          </div>

                          <div className="pt-2 border-t border-[var(--border)]">
                            <div className="flex items-center justify-between mb-1">
                              <span className="type-caption font-semibold text-[var(--primary)]">
                                Usulan koreksi
                              </span>
                              <span className="type-caption tabular-nums font-semibold text-[var(--foreground)]">
                                {formatDurasiMenit(newMetrics.workedMinutes)}
                              </span>
                            </div>
                            <PitaWaktu
                              scheduledStart={activeShift.startTime}
                              scheduledEnd={activeShift.endTime}
                              breakStart={activeShift.breakStart}
                              breakEnd={activeShift.breakEnd}
                              checkIn={correctionDetail.requestedCheckIn}
                              checkOut={correctionDetail.requestedCheckOut}
                              lateMinutes={newMetrics.lateMinutes}
                              labelPrefix="Usulan koreksi"
                            />
                          </div>
                        </div>
                      );
                    })()}

                    <div>
                      <p className="type-caption text-[var(--muted-foreground)]">Alasan pemohon</p>
                      <p className="mt-1 type-body text-[var(--foreground)]">
                        {correctionDetail.reason}
                      </p>
                    </div>
                  </div>
                )}

                {/* Decision History or Action Bar */}
                <div className="p-5">
                  {activeItem.status === 'menunggu' ? (
                    authCheck.allowed ? (
                      <div className="space-y-3">
                        {decisionError && (
                          <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
                            {decisionError}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <Button variant="primary" onClick={handleApprove}>
                            <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                            Setujui
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => {
                              setDecisionError(null);
                              setRejectNote('');
                              setRejectModalOpen(true);
                            }}
                          >
                            <X size={16} strokeWidth={1.75} aria-hidden="true" />
                            Tolak
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="type-body text-[var(--muted-foreground)]">
                        {authCheck.reason ?? 'Pengajuan ini berada di luar kewenangan Anda.'}
                      </p>
                    )
                  ) : (
                    <div className="type-caption text-[var(--muted-foreground)] space-y-1">
                      <p>
                        Diputuskan oleh <strong className="text-[var(--foreground)]">{activeItem.decidedBy ?? 'Sistem'}</strong>
                        {activeItem.decidedAt ? ` pada ${activeItem.decidedAt}` : ''}.
                      </p>
                      {activeItem.decisionNote && (
                        <p className="text-[var(--foreground)]">Catatan: {activeItem.decisionNote}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 type-body text-[var(--muted-foreground)]">
                Pilih satu pengajuan di daftar kiri untuk melihat rincian.
              </div>
            )}
          </div>
        </div>
      </DataStateGate>

      {/* Reject Confirmation Modal (DESIGN.md 9 & SRS FR-011 mandatory note) */}
      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={
          activeItem
            ? `Tolak ${activeItem.kind === 'leave' ? 'cuti' : 'koreksi'} ${activeItem.employeeName}, ${activeItem.dateSummary}?`
            : 'Tolak pengajuan?'
        }
        description={
          activeItem?.kind === 'leave'
            ? 'Reservasi saldo cuti karyawan akan dikembalikan secara otomatis.'
            : 'Catatan kehadiran sebelumnya tidak akan diubah.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectModalOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleConfirmReject}>
              Tolak pengajuan
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="reject-note" className="block type-label mb-1">
              Catatan penolakan (wajib)
            </label>
            <textarea
              id="reject-note"
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Contoh: Jadwal pengantaran akhir bulan membutuhkan kehadiran tim penuh."
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--card)] p-3 text-[16px] md:text-[15px] text-[var(--foreground)]"
            />
          </div>
          {decisionError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {decisionError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
