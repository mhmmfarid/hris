import { useMemo, useState } from 'react';
import { Lock, Plus, Unlock } from 'lucide-react';
import { TODAY_ISO } from '../data/seedData';
import { formatDurasiMenit, formatJam, formatTanggal } from '../lib/format';
import { calculateAttendanceMetrics, isOvernightShift } from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import { PitaWaktu, PitaWaktuAxis } from '../components/ui/PitaWaktu';
import {
  Button,
  DataStateGate,
  INPUT_CLASS,
  Modal,
  SELECT_CLASS,
} from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

type AttendanceTab = 'harian' | 'rekap' | 'koreksi' | 'shift';

export function KehadiranPage({ store }: { store: HrisStore }) {
  const [tab, setTab] = useState<AttendanceTab>('harian');
  const [dateFilter, setDateFilter] = useState<string>(TODAY_ISO);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Correction modal state (<= 4 fields per DESIGN.md 8)
  const [corModalOpen, setCorModalOpen] = useState(false);
  const [corDate, setCorDate] = useState('2026-12-21');
  const [corIn, setCorIn] = useState('08:58');
  const [corOut, setCorOut] = useState('17:05');
  const [corReason, setCorReason] = useState('');
  const [corError, setCorError] = useState<string | null>(null);

  // Period lock/reopen modal state
  const [reopenPeriodId, setReopenPeriodId] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [periodError, setPeriodError] = useState<string | null>(null);

  const empById = useMemo(
    () => new Map(store.allTenantEmployees.map((e) => [e.id, e])),
    [store.allTenantEmployees]
  );

  const visibleIds = useMemo(
    () => new Set(store.visibleEmployees.map((e) => e.id)),
    [store.visibleEmployees]
  );

  const scopedRecords = useMemo(() => {
    return store.attendanceRecords.filter((r) => {
      if (!visibleIds.has(r.employeeId)) return false;
      if (dateFilter !== 'all' && r.workDate !== dateFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [store.attendanceRecords, visibleIds, dateFilter, statusFilter]);

  const scopedCorrections = useMemo(() => {
    return store.attendanceCorrections.filter((c) => visibleIds.has(c.employeeId));
  }, [store.attendanceCorrections, visibleIds]);

  const daytimeRecords = scopedRecords.filter((r) => !isOvernightShift(r.scheduledStart, r.scheduledEnd));
  const overnightRecords = scopedRecords.filter((r) => isOvernightShift(r.scheduledStart, r.scheduledEnd));

  // Monthly recap per visible active employee
  const recapRows = useMemo(() => {
    return store.visibleEmployees
      .filter((e) => e.employmentStatus !== 'offboarded')
      .map((emp) => {
        const recs = store.attendanceRecords.filter((r) => r.employeeId === emp.id);
        let hadir = 0;
        let terlambat = 0;
        let tidakLengkap = 0;
        let cuti = 0;
        let totalWorked = 0;
        for (const r of recs) {
          if (r.status === 'hadir') hadir += 1;
          else if (r.status === 'terlambat') terlambat += 1;
          else if (r.status === 'tidak_lengkap') tidakLengkap += 1;
          else if (r.status === 'cuti') cuti += 1;
          totalWorked += r.workedMinutes;
        }
        return { emp, hadir, terlambat, tidakLengkap, cuti, totalWorked };
      });
  }, [store.visibleEmployees, store.attendanceRecords]);

  const handleSubmitCorrection = () => {
    setCorError(null);
    const res = store.submitAttendanceCorrection({
      workDate: corDate,
      requestedCheckIn: corIn || undefined,
      requestedCheckOut: corOut || undefined,
      reason: corReason,
    });
    if (!res.ok) {
      setCorError(res.error ?? 'Gagal mengajukan koreksi.');
      return;
    }
    setCorModalOpen(false);
    setCorReason('');
  };

  const handleLockPeriod = (periodId: string) => {
    setPeriodError(null);
    const res = store.togglePeriodLock(periodId);
    if (!res.ok && res.error) {
      setPeriodError(res.error);
    }
  };

  const handleReopenPeriod = () => {
    if (!reopenPeriodId) return;
    setPeriodError(null);
    const res = store.togglePeriodLock(reopenPeriodId, reopenReason);
    if (!res.ok && res.error) {
      setPeriodError(res.error);
      return;
    }
    setReopenPeriodId(null);
    setReopenReason('');
  };

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: 'harian', label: 'Harian dan Pita Waktu' },
    ...(store.isHr || store.isManager ? [{ id: 'rekap' as const, label: 'Rekap periode' }] : []),
    { id: 'koreksi', label: `Koreksi (${scopedCorrections.length})` },
    ...(store.isHr ? [{ id: 'shift' as const, label: 'Jadwal shift' }] : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-title text-[var(--foreground)]">Kehadiran</h1>
          <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
            Pantau kehadiran dengan Pita Waktu, koreksi absensi, dan kunci periode rekap
          </p>
        </div>
        {store.activeUser.employeeId && (
          <Button
            variant="primary"
            onClick={() => {
              setCorError(null);
              setCorModalOpen(true);
            }}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Ajukan koreksi
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border)]">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setTab(t.id);
                setPeriodError(null);
              }}
              className={`min-h-[40px] px-3.5 py-2 text-[14px] tabular-nums whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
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

      {/* TAB 1: HARIAN & PITA WAKTU */}
      {tab === 'harian' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="att-date" className="sr-only">
              Filter tanggal
            </label>
            <select
              id="att-date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value={TODAY_ISO}>Hari ini ({formatTanggal(TODAY_ISO)})</option>
              <option value="2026-12-21">Kemarin (21 Des 2026)</option>
              <option value="all">Semua tanggal tercatat</option>
            </select>

            <label htmlFor="att-status" className="sr-only">
              Filter status kehadiran
            </label>
            <select
              id="att-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="all">Semua status</option>
              <option value="hadir">Hadir</option>
              <option value="terlambat">Terlambat</option>
              <option value="tidak_lengkap">Tidak lengkap</option>
              <option value="cuti">Cuti</option>
              <option value="alpa">Alpa</option>
            </select>
          </div>

          <DataStateGate
            state={store.viewState}
            isEmpty={scopedRecords.length === 0}
            emptyTitle="Tidak ada catatan kehadiran untuk filter ini"
            emptyDescription="Pilih tanggal lain atau tampilkan semua status kehadiran."
            emptyAction={
              <Button
                variant="secondary"
                onClick={() => {
                  setDateFilter('all');
                  setStatusFilter('all');
                }}
              >
                Tampilkan semua
              </Button>
            }
            onRetry={store.triggerReload}
          >
            <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
              {daytimeRecords.length > 0 && (
                <>
                  <div className="hidden md:grid md:grid-cols-12 items-center gap-4 bg-[var(--background)] px-5 py-2">
                    <div className="col-span-3 type-caption font-semibold text-[var(--muted-foreground)]">
                      Karyawan & tanggal
                    </div>
                    <div className="col-span-7">
                      <PitaWaktuAxis overnight={false} />
                    </div>
                    <div className="col-span-2 text-right type-caption font-semibold text-[var(--muted-foreground)]">
                      Status
                    </div>
                  </div>
                  {daytimeRecords.map((rec) => {
                    const emp = empById.get(rec.employeeId);
                    return (
                      <div
                        key={rec.id}
                        className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-4 px-5 py-3"
                      >
                        <div className="md:col-span-3 flex items-center justify-between md:block min-w-0">
                          <div className="min-w-0">
                            <p className="type-body font-semibold text-[var(--foreground)] truncate">
                              {emp?.fullName ?? 'Karyawan'}
                            </p>
                            <p className="type-caption tabular-nums text-[var(--muted-foreground)]">
                              {formatTanggal(rec.workDate)} · {rec.shiftName}
                            </p>
                          </div>
                          <span className="md:hidden">
                            <StatusBadge status={rec.status} />
                          </span>
                        </div>
                        <div className="md:col-span-7">
                          <PitaWaktu
                            scheduledStart={rec.scheduledStart}
                            scheduledEnd={rec.scheduledEnd}
                            breakStart={rec.breakStart}
                            breakEnd={rec.breakEnd}
                            checkIn={rec.checkIn}
                            checkOut={rec.checkOut}
                            lateMinutes={rec.lateMinutes}
                            status={rec.status}
                            labelPrefix={emp?.fullName}
                          />
                        </div>
                        <div className="hidden md:flex md:col-span-2 flex-col items-end gap-1">
                          <StatusBadge status={rec.status} />
                          {rec.workedMinutes > 0 && (
                            <span className="type-caption tabular-nums text-[var(--muted-foreground)]">
                              {formatDurasiMenit(rec.workedMinutes)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {overnightRecords.length > 0 && (
                <>
                  <div className="hidden md:grid md:grid-cols-12 items-center gap-4 bg-[var(--background)] px-5 py-2">
                    <div className="col-span-3 type-caption font-semibold text-[var(--muted-foreground)]">
                      Shift lintas tengah malam
                    </div>
                    <div className="col-span-7">
                      <PitaWaktuAxis overnight={true} />
                    </div>
                    <div className="col-span-2 text-right type-caption font-semibold text-[var(--muted-foreground)]">
                      Status
                    </div>
                  </div>
                  {overnightRecords.map((rec) => {
                    const emp = empById.get(rec.employeeId);
                    return (
                      <div
                        key={rec.id}
                        className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-4 px-5 py-3"
                      >
                        <div className="md:col-span-3 flex items-center justify-between md:block min-w-0">
                          <div className="min-w-0">
                            <p className="type-body font-semibold text-[var(--foreground)] truncate">
                              {emp?.fullName ?? 'Karyawan'}
                            </p>
                            <p className="type-caption tabular-nums text-[var(--muted-foreground)]">
                              {formatTanggal(rec.workDate)} · {rec.shiftName}
                            </p>
                          </div>
                          <span className="md:hidden">
                            <StatusBadge status={rec.status} />
                          </span>
                        </div>
                        <div className="md:col-span-7">
                          <PitaWaktu
                            scheduledStart={rec.scheduledStart}
                            scheduledEnd={rec.scheduledEnd}
                            breakStart={rec.breakStart}
                            breakEnd={rec.breakEnd}
                            checkIn={rec.checkIn}
                            checkOut={rec.checkOut}
                            lateMinutes={rec.lateMinutes}
                            status={rec.status}
                            labelPrefix={emp?.fullName}
                          />
                        </div>
                        <div className="hidden md:flex md:col-span-2 flex-col items-end gap-1">
                          <StatusBadge status={rec.status} />
                          {rec.workedMinutes > 0 && (
                            <span className="type-caption tabular-nums text-[var(--muted-foreground)]">
                              {formatDurasiMenit(rec.workedMinutes)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </DataStateGate>
        </div>
      )}

      {/* TAB 2: REKAP PERIODE & KUNCI PERIODE (SRS FR-009 / US-12) */}
      {tab === 'rekap' && (
        <div className="space-y-5">
          {periodError && (
            <div
              role="alert"
              className="rounded-[6px] border border-[var(--destructive)]/40 bg-[var(--status-danger-bg)] px-4 py-3 type-body"
              style={{ color: 'var(--status-danger-fg)' }}
            >
              {periodError}
            </div>
          )}

          {/* Period Status List */}
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
            {store.attendancePeriods.map((period) => (
              <div
                key={period.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="type-body font-semibold text-[var(--foreground)]">
                      {period.label}
                    </h2>
                    <StatusBadge status={period.status} />
                  </div>
                  <p className="mt-0.5 type-caption tabular-nums text-[var(--muted-foreground)]">
                    {formatTanggal(period.startDate)} – {formatTanggal(period.endDate)}
                    {period.lockedBy ? ` · Dikunci oleh ${period.lockedBy} (${period.lockedAt})` : ''}
                    {period.reopenReason ? ` · Dibuka kembali: ${period.reopenReason}` : ''}
                  </p>
                </div>

                {store.isHr && (
                  <div>
                    {period.status === 'draft' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleLockPeriod(period.id)}
                      >
                        <Lock size={14} strokeWidth={1.75} aria-hidden="true" />
                        Kunci periode
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setPeriodError(null);
                          setReopenReason('');
                          setReopenPeriodId(period.id);
                        }}
                      >
                        <Unlock size={14} strokeWidth={1.75} aria-hidden="true" />
                        Buka kembali
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Employee Recap Table */}
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Karyawan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Hadir</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Terlambat</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                    Tidak lengkap
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Cuti</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                    Durasi kerja
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {recapRows.map((row) => (
                  <tr key={row.emp.id} className="h-[44px]">
                    <td className="px-4 py-2.5">
                      <span className="type-body font-semibold text-[var(--foreground)]">
                        {row.emp.fullName}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right">{row.hadir}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right">{row.terlambat}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right">{row.tidakLengkap}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right">{row.cuti}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right">
                      {formatDurasiMenit(row.totalWorked)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: KOREKSI */}
      {tab === 'koreksi' && (
        <DataStateGate
          state={store.viewState}
          isEmpty={scopedCorrections.length === 0}
          emptyTitle="Belum ada pengajuan koreksi kehadiran"
          emptyDescription="Koreksi digunakan jika lupa check-in, lupa check-out, atau terdapat kendala jaringan."
          onRetry={store.triggerReload}
        >
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
            {scopedCorrections.map((c) => {
              const emp = empById.get(c.employeeId);
              const shift = store.shifts.find((s) => s.id === emp?.shiftId) ?? store.shifts[0];
              const origMetrics = calculateAttendanceMetrics(shift, c.originalCheckIn, c.originalCheckOut);
              const propMetrics = calculateAttendanceMetrics(shift, c.requestedCheckIn, c.requestedCheckOut);

              return (
                <div key={c.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="type-body font-semibold text-[var(--foreground)]">
                        {emp?.fullName ?? 'Karyawan'} · {formatTanggal(c.workDate)}
                      </p>
                      <p className="type-caption text-[var(--muted-foreground)]">
                        Diajukan {c.submittedAt} — {c.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={c.status} />
                      {c.status === 'menunggu' &&
                        (store.isHr || store.isManager) &&
                        c.employeeId !== store.activeUser.employeeId && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => store.openApprovalItem(`correction:${c.id}`)}
                          >
                            Tinjau
                          </Button>
                        )}
                    </div>
                  </div>

                  {/* Stacked PitaWaktu comparison: old on top, proposal below (DESIGN.md 6) */}
                  <div className="space-y-2 pt-1 max-w-[680px]">
                    <div>
                      <p className="type-caption text-[var(--muted-foreground)] mb-1">Data tercatat</p>
                      <PitaWaktu
                        scheduledStart={shift.startTime}
                        scheduledEnd={shift.endTime}
                        breakStart={shift.breakStart}
                        breakEnd={shift.breakEnd}
                        checkIn={c.originalCheckIn}
                        checkOut={c.originalCheckOut}
                        lateMinutes={origMetrics.lateMinutes}
                        labelPrefix="Data tercatat"
                      />
                    </div>
                    <div>
                      <p className="type-caption font-semibold text-[var(--primary)] mb-1">Usulan koreksi</p>
                      <PitaWaktu
                        scheduledStart={shift.startTime}
                        scheduledEnd={shift.endTime}
                        breakStart={shift.breakStart}
                        breakEnd={shift.breakEnd}
                        checkIn={c.requestedCheckIn}
                        checkOut={c.requestedCheckOut}
                        lateMinutes={propMetrics.lateMinutes}
                        labelPrefix="Usulan koreksi"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </DataStateGate>
      )}

      {/* TAB 4: JADWAL SHIFT */}
      {tab === 'shift' && store.isHr && (
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="bg-[var(--background)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Nama shift</th>
                <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Jam kerja</th>
                <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Istirahat</th>
                <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                  Toleransi terlambat
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {store.shifts.map((s) => (
                <tr key={s.id} className="h-[44px]">
                  <td className="px-4 py-2.5">
                    <span className="type-body font-semibold">{s.name}</span>
                    {isOvernightShift(s.startTime, s.endTime) && (
                      <span className="ml-2 type-caption text-[var(--muted-foreground)]">
                        (lintas tengah malam)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 type-body tabular-nums">
                    {formatJam(s.startTime, false)}–{formatJam(s.endTime, false)} WIB
                  </td>
                  <td className="px-4 py-2.5 type-body tabular-nums text-[var(--muted-foreground)]">
                    {formatJam(s.breakStart, false)}–{formatJam(s.breakEnd, false)} ({s.breakMinutes} mnt)
                  </td>
                  <td className="px-4 py-2.5 type-body tabular-nums text-right">
                    {s.lateToleranceMinutes} menit
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Ajukan Koreksi (<= 4 fields per DESIGN.md 8) */}
      <Modal
        open={corModalOpen}
        onClose={() => setCorModalOpen(false)}
        title="Ajukan koreksi kehadiran"
        description="Koreksi hanya dapat diajukan untuk periode yang belum berstatus Final."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCorModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" onClick={handleSubmitCorrection}>
              Ajukan koreksi
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="cor-date" className="block type-label mb-1">
              Tanggal kerja
            </label>
            <input
              id="cor-date"
              type="date"
              value={corDate}
              onChange={(e) => setCorDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cor-in" className="block type-label mb-1">
                Usulan jam masuk
              </label>
              <input
                id="cor-in"
                type="time"
                value={corIn}
                onChange={(e) => setCorIn(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="cor-out" className="block type-label mb-1">
                Usulan jam pulang
              </label>
              <input
                id="cor-out"
                type="time"
                value={corOut}
                onChange={(e) => setCorOut(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="cor-reason" className="block type-label mb-1">
              Alasan koreksi
            </label>
            <textarea
              id="cor-reason"
              rows={3}
              value={corReason}
              onChange={(e) => setCorReason(e.target.value)}
              placeholder="Jelaskan alasan keterlambatan catatan atau lupa check-out..."
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--card)] p-3 text-[16px] md:text-[15px] text-[var(--foreground)]"
            />
          </div>
          {corError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {corError}
            </p>
          )}
        </div>
      </Modal>

      {/* Modal Buka Kembali Periode Final */}
      <Modal
        open={Boolean(reopenPeriodId)}
        onClose={() => setReopenPeriodId(null)}
        title="Buka kembali periode kehadiran?"
        description="Periode akan kembali ke status Draft sehingga koreksi kehadiran dapat diproses. Alasan dicatat di audit log."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReopenPeriodId(null)}>
              Batal
            </Button>
            <Button variant="primary" onClick={handleReopenPeriod}>
              Buka kembali periode
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="reopen-reason" className="block type-label mb-1">
              Alasan pembukaan kembali
            </label>
            <input
              id="reopen-reason"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Contoh: Revisi data cuti karyawan lapangan"
              className={INPUT_CLASS}
            />
          </div>
          {periodError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {periodError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
