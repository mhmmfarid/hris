import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { TODAY_ISO } from '../data/seedData';
import {
  daysUntil,
  formatDurasiMenit,
  formatHariTanggal,
  formatJam,
  formatRentangTanggal,
  formatTanggal,
} from '../lib/format';
import { getAvailableLeaveBalance, isOvernightShift } from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import { PitaWaktu, PitaWaktuAxis } from '../components/ui/PitaWaktu';
import { Button, DataStateGate } from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

export function BerandaPage({ store }: { store: HrisStore }) {
  const isEmployeeOnly = !store.isHr && !store.isManager;

  if (isEmployeeOnly) {
    return <BerandaKaryawan store={store} />;
  }

  return <BerandaOperasional store={store} />;
}

/** Beranda Karyawan (DESIGN.md 7.2: Tanggal, jam display 40/44, shift, Pita Waktu, Check-in, sisa cuti, pengajuan terakhir) */
function BerandaKaryawan({ store }: { store: HrisStore }) {
  const [clockText, setClockText] = useState('08.54');
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Subtle minute ticker starting from realistic morning shift window (08.54 WIB)
  useEffect(() => {
    const start = Date.now();
    const baseMin = 8 * 60 + 54;
    const id = window.setInterval(() => {
      const elapsedMin = Math.floor((Date.now() - start) / 60000);
      const cur = baseMin + elapsedMin;
      const h = String(Math.floor(cur / 60) % 24).padStart(2, '0');
      const m = String(cur % 60).padStart(2, '0');
      setClockText(`${h}.${m}`);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const employee = store.allTenantEmployees.find((e) => e.id === store.activeUser.employeeId);
  const shift = store.shifts.find((s) => s.id === employee?.shiftId) ?? store.shifts[0];
  const todayRecord = store.attendanceRecords.find(
    (r) => r.employeeId === employee?.id && r.workDate === TODAY_ISO
  );

  const annualType = store.leaveTypes.find((lt) => lt.name.toLowerCase().includes('tahunan'));
  const annualBalance = store.leaveBalances.find(
    (lb) => lb.employeeId === employee?.id && lb.leaveTypeId === annualType?.id
  );
  const availableAnnual = annualBalance ? getAvailableLeaveBalance(annualBalance) : 0;

  const recentRequests = useMemo(() => {
    if (!employee) return [];
    const leaves = store.leaveRequests
      .filter((lr) => lr.employeeId === employee.id)
      .map((lr) => {
        const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
        return {
          id: lr.id,
          title: `${lt?.name ?? 'Cuti'} · ${lr.workingDays} hari`,
          subtitle: formatRentangTanggal(lr.startDate, lr.endDate),
          status: lr.status,
          section: 'cuti' as const,
        };
      });
    const corrections = store.attendanceCorrections
      .filter((c) => c.employeeId === employee.id)
      .map((c) => ({
        id: c.id,
        title: `Koreksi kehadiran · ${formatTanggal(c.workDate)}`,
        subtitle: `${formatJam(c.requestedCheckIn, false)} – ${formatJam(c.requestedCheckOut, false)} WIB`,
        status: c.status,
        section: 'kehadiran' as const,
      }));
    return [...leaves, ...corrections].slice(0, 5);
  }, [employee, store.leaveRequests, store.leaveTypes, store.attendanceCorrections]);

  const handleCheckIn = () => {
    setActionError(null);
    setSubmitting(true);
    const res = store.performCheckIn(clockText.replace('.', ':'));
    setSubmitting(false);
    if (!res.ok && res.message) {
      setActionError(res.message);
    }
  };

  const handleCheckOut = () => {
    setActionError(null);
    setSubmitting(true);
    const res = store.performCheckOut('17:06');
    setSubmitting(false);
    if (!res.ok && res.message) {
      setActionError(res.message);
    }
  };

  return (
    <div className="max-w-[680px] space-y-6">
      {/* Header without greeting (Anti-Slop DESIGN.md 2) */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="type-title text-[var(--foreground)]">Beranda</h1>
        <p className="type-body tabular-nums text-[var(--muted-foreground)]">
          {formatHariTanggal(TODAY_ISO, true)}
        </p>
      </div>

      <DataStateGate
        state={store.viewState}
        isEmpty={!employee}
        emptyTitle="Profil karyawan belum terhubung"
        emptyDescription="Hubungi tim HR untuk menghubungkan akun Anda dengan profil kepegawaian."
        onRetry={store.triggerReload}
      >
        {employee && shift && (
          <>
            {/* Check-in Panel: Clock (display 40/44) + Shift + PitaWaktu + Single Primary Action */}
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="type-display text-[var(--foreground)]" aria-label={`Pukul ${clockText} WIB`}>
                    {clockText}{' '}
                    <span className="text-[18px] font-semibold text-[var(--muted-foreground)]">
                      WIB
                    </span>
                  </div>
                  <p className="mt-1 type-body text-[var(--muted-foreground)] tabular-nums">
                    {shift.name} · {formatJam(shift.startTime, false)}–{formatJam(shift.endTime, false)} WIB
                  </p>
                </div>
                {todayRecord && <StatusBadge status={todayRecord.status} />}
              </div>

              <div className="mt-5">
                <PitaWaktuAxis overnight={isOvernightShift(shift.startTime, shift.endTime)} />
                <div className="mt-1">
                  <PitaWaktu
                    scheduledStart={shift.startTime}
                    scheduledEnd={shift.endTime}
                    breakStart={shift.breakStart}
                    breakEnd={shift.breakEnd}
                    checkIn={todayRecord?.checkIn}
                    checkOut={todayRecord?.checkOut}
                    lateMinutes={todayRecord?.lateMinutes ?? 0}
                    status={todayRecord?.status}
                    labelPrefix="Kehadiran hari ini"
                  />
                </div>
              </div>

              {actionError && (
                <p
                  role="alert"
                  className="mt-3 type-body"
                  style={{ color: 'var(--destructive)' }}
                >
                  {actionError}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="w-full sm:w-auto">
                  {!todayRecord?.checkIn && todayRecord?.status !== 'cuti' && (
                    <Button
                      variant="primary"
                      onClick={handleCheckIn}
                      disabled={submitting}
                      className="w-full sm:w-auto min-w-[200px]"
                    >
                      Check-in
                    </Button>
                  )}

                  {todayRecord?.checkIn && !todayRecord?.checkOut && (
                    <Button
                      variant="primary"
                      onClick={handleCheckOut}
                      disabled={submitting}
                      className="w-full sm:w-auto min-w-[200px]"
                    >
                      Check-out
                    </Button>
                  )}

                  {todayRecord?.checkIn && todayRecord?.checkOut && (
                    <p className="type-body text-[var(--muted-foreground)] tabular-nums">
                      Kehadiran hari ini selesai ({formatDurasiMenit(todayRecord.workedMinutes)} kerja efektif).
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => store.setActiveSection('kehadiran')}
                  className="type-label text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Lihat riwayat hadir
                </button>
              </div>
            </section>

            {/* Leave Balance Summary (compact row, no stat card clutter) */}
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="type-label text-[var(--foreground)]">Sisa cuti tahunan</h2>
                  <p className="mt-0.5 type-caption text-[var(--muted-foreground)] tabular-nums">
                    {annualBalance
                      ? `${annualBalance.entitled} hari hak · ${annualBalance.used} terpakai · ${annualBalance.pending} menunggu`
                      : 'Saldo belum diatur'}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[20px] font-semibold tabular-nums text-[var(--foreground)]">
                    {availableAnnual} hari
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => store.setActiveSection('cuti')}
                  >
                    Ajukan cuti
                  </Button>
                </div>
              </div>

              {/* Latest Submissions */}
              <div className="px-5 py-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="type-section text-[var(--foreground)]">Pengajuan terakhir</h2>
                  <button
                    type="button"
                    onClick={() => store.setActiveSection('cuti')}
                    className="type-label text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Lihat semua
                  </button>
                </div>

                {recentRequests.length === 0 ? (
                  <p className="type-body text-[var(--muted-foreground)]">
                    Belum ada pengajuan cuti atau koreksi kehadiran.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {recentRequests.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="type-body text-[var(--foreground)] font-semibold truncate">
                            {item.title}
                          </p>
                          <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                            {item.subtitle}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </DataStateGate>
    </div>
  );
}

/** Beranda HR / Tenant Admin / Manager (DESIGN.md 7.1: 1-line summary, Perlu keputusan, Kontrak berakhir, Pita Waktu hari ini) */
function BerandaOperasional({ store }: { store: HrisStore }) {
  const [checklistDismissed, setChecklistDismissed] = useState(false);

  const scopedEmployeeIds = useMemo(
    () => new Set(store.visibleEmployees.filter((e) => e.employmentStatus !== 'offboarded').map((e) => e.id)),
    [store.visibleEmployees]
  );

  const empById = useMemo(
    () => new Map(store.allTenantEmployees.map((e) => [e.id, e])),
    [store.allTenantEmployees]
  );

  // Today's attendance scoped by role
  const todayRecords = useMemo(() => {
    return store.attendanceRecords.filter(
      (r) => r.workDate === TODAY_ISO && scopedEmployeeIds.has(r.employeeId)
    );
  }, [store.attendanceRecords, scopedEmployeeIds]);

  const counts = useMemo(() => {
    let hadir = 0;
    let terlambat = 0;
    let cuti = 0;
    let tidakLengkap = 0;
    for (const r of todayRecords) {
      if (r.status === 'hadir') hadir += 1;
      else if (r.status === 'terlambat') terlambat += 1;
      else if (r.status === 'cuti') cuti += 1;
      else if (r.status === 'tidak_lengkap') tidakLengkap += 1;
    }
    const belumCheckIn = Math.max(0, scopedEmployeeIds.size - todayRecords.length);
    return { hadir, terlambat, cuti, tidakLengkap, belumCheckIn };
  }, [todayRecords, scopedEmployeeIds]);

  // Decision Queue (Perlu keputusan) excluding self-approval (BR-06)
  const decisionQueue = useMemo(() => {
    const leaveItems = store.leaveRequests
      .filter((lr) => {
        if (lr.status !== 'menunggu') return false;
        if (lr.employeeId === store.activeUser.employeeId) return false;
        if (store.isHr) return true;
        return empById.get(lr.employeeId)?.managerId === store.activeUser.employeeId;
      })
      .map((lr) => {
        const emp = empById.get(lr.employeeId);
        const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
        return {
          key: `leave:${lr.id}`,
          employeeName: emp?.fullName ?? 'Karyawan',
          summary: `${lt?.name ?? 'Cuti'} · ${lr.workingDays} hr`,
          dateText: formatRentangTanggal(lr.startDate, lr.endDate),
        };
      });

    const correctionItems = store.attendanceCorrections
      .filter((c) => {
        if (c.status !== 'menunggu') return false;
        if (c.employeeId === store.activeUser.employeeId) return false;
        if (store.isHr) return true;
        return empById.get(c.employeeId)?.managerId === store.activeUser.employeeId;
      })
      .map((c) => {
        const emp = empById.get(c.employeeId);
        return {
          key: `correction:${c.id}`,
          employeeName: emp?.fullName ?? 'Karyawan',
          summary: 'Koreksi kehadiran',
          dateText: formatTanggal(c.workDate),
        };
      });

    return [...leaveItems, ...correctionItems];
  }, [store.leaveRequests, store.attendanceCorrections, store.leaveTypes, store.isHr, store.activeUser.employeeId, empById]);

  // Contracts expiring within 30 days (PRD US-07)
  const expiringContracts = useMemo(() => {
    if (!store.isHr) return [];
    const results: { employeeId: string; fullName: string; type: string; endDate: string; daysLeft: number }[] = [];
    for (const emp of store.allTenantEmployees) {
      if (emp.employmentStatus === 'offboarded') continue;
      for (const c of emp.contracts) {
        if (!c.endDate) continue;
        const left = daysUntil(c.endDate, TODAY_ISO);
        if (left >= 0 && left <= 30) {
          results.push({
            employeeId: emp.id,
            fullName: emp.fullName,
            type: c.type,
            endDate: c.endDate,
            daysLeft: left,
          });
        }
      }
    }
    return results.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [store.allTenantEmployees, store.isHr]);

  const unfinishedSetup = store.activeTenant.setupSteps.filter((s) => !s.completed);
  const daytimeRecords = todayRecords.filter((r) => !isOvernightShift(r.scheduledStart, r.scheduledEnd));
  const overnightRecords = todayRecords.filter((r) => isOvernightShift(r.scheduledStart, r.scheduledEnd));

  return (
    <div className="space-y-6">
      {/* Page Header & Single-Line Compact Operational Summary (Anti-Slop: NO 4 big stat cards!) */}
      <div className="border-b border-[var(--border)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="type-title text-[var(--foreground)]">
            {store.isHr ? 'Beranda' : 'Beranda tim'}
          </h1>
          <span className="type-body tabular-nums text-[var(--muted-foreground)]">
            {formatHariTanggal(TODAY_ISO)}
          </span>
        </div>

        <div
          className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 type-body tabular-nums"
          aria-label="Ringkasan kehadiran hari ini"
        >
          <span>
            <strong className="font-semibold text-[var(--foreground)]">{counts.hadir}</strong>{' '}
            <span className="text-[var(--muted-foreground)]">hadir</span>
          </span>
          <span>
            <strong className="font-semibold" style={{ color: 'var(--status-warning-fg)' }}>
              {counts.terlambat}
            </strong>{' '}
            <span className="text-[var(--muted-foreground)]">terlambat</span>
          </span>
          <span>
            <strong className="font-semibold" style={{ color: 'var(--status-leave-fg)' }}>
              {counts.cuti}
            </strong>{' '}
            <span className="text-[var(--muted-foreground)]">cuti</span>
          </span>
          {counts.tidakLengkap > 0 && (
            <span>
              <strong className="font-semibold" style={{ color: 'var(--status-incomplete-fg)' }}>
                {counts.tidakLengkap}
              </strong>{' '}
              <span className="text-[var(--muted-foreground)]">belum check-out</span>
            </span>
          )}
          {counts.belumCheckIn > 0 && (
            <span>
              <strong className="font-semibold text-[var(--foreground)]">{counts.belumCheckIn}</strong>{' '}
              <span className="text-[var(--muted-foreground)]">belum check-in</span>
            </span>
          )}
        </div>
      </div>

      {/* Compact Single-Row Setup Checklist for Tenant Admin (PRD US-02) */}
      {store.isAdmin && unfinishedSetup.length > 0 && !checklistDismissed && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 type-label text-[var(--foreground)] tabular-nums">
              <CheckCircle2 size={15} strokeWidth={1.75} className="text-[var(--primary)]" aria-hidden="true" />
              Setup {store.activeTenant.setupSteps.length - unfinishedSetup.length}/{store.activeTenant.setupSteps.length}
            </span>
            <span className="text-[var(--muted-foreground)]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => store.setActiveSection(unfinishedSetup[0].targetSection)}
              className="inline-flex items-center gap-1.5 type-body font-semibold text-[var(--primary)] hover:underline cursor-pointer"
            >
              <Circle size={13} strokeWidth={1.75} aria-hidden="true" />
              <span>Lanjutkan: {unfinishedSetup[0].label}</span>
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setChecklistDismissed(true)}
            className="type-caption text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
          >
            Sembunyikan
          </button>
        </section>
      )}

      <DataStateGate
        state={store.viewState}
        isEmpty={false}
        emptyTitle="Belum ada aktivitas operasional"
        onRetry={store.triggerReload}
      >
        {/* Top Operational Split: Perlu keputusan + Kontrak berakhir (DESIGN.md 7.1) */}
        <div className={`grid grid-cols-1 gap-6 ${store.isHr ? 'lg:grid-cols-12' : ''}`}>
          {/* Left: Perlu keputusan */}
          <section
            className={`${store.isHr ? 'lg:col-span-7' : ''} rounded-[8px] border border-[var(--border)] bg-[var(--card)]`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
              <h2 className="type-section text-[var(--foreground)] tabular-nums">
                Perlu keputusan ({decisionQueue.length})
              </h2>
              <button
                type="button"
                onClick={() => store.setActiveSection('persetujuan')}
                className="inline-flex items-center gap-1 type-label text-[var(--primary)] hover:underline cursor-pointer"
              >
                Semua persetujuan
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {decisionQueue.length === 0 ? (
              <div className="px-5 py-8">
                <p className="type-label text-[var(--foreground)]">Tidak ada pengajuan menunggu</p>
                <p className="mt-1 type-body text-[var(--muted-foreground)]">
                  Seluruh permohonan cuti dan koreksi kehadiran dalam kewenangan Anda telah diputuskan.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {decisionQueue.slice(0, 6).map((item) => (
                  <li
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 min-h-[52px]"
                  >
                    <div className="min-w-0">
                      <p className="type-body font-semibold text-[var(--foreground)] truncate">
                        {item.employeeName}
                      </p>
                      <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                        {item.summary} · {item.dateText}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => store.openApprovalItem(item.key)}
                    >
                      Tinjau
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Right: Kontrak berakhir <= 30 hari (HR/Admin) */}
          {store.isHr && (
            <section className="lg:col-span-5 rounded-[8px] border border-[var(--border)] bg-[var(--card)]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
                <h2 className="type-section text-[var(--foreground)]">
                  Kontrak berakhir
                </h2>
                <span className="type-caption text-[var(--muted-foreground)]">≤ 30 hari</span>
              </div>

              {expiringContracts.length === 0 ? (
                <div className="px-5 py-8">
                  <p className="type-label text-[var(--foreground)]">Tidak ada kontrak segera berakhir</p>
                  <p className="mt-1 type-body text-[var(--muted-foreground)]">
                    Belum ada kontrak kerja atau masa percobaan yang berakhir dalam 30 hari ke depan.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {expiringContracts.map((c) => (
                    <li
                      key={`${c.employeeId}-${c.endDate}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 min-h-[52px]"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => store.openEmployeeProfile(c.employeeId)}
                          className="type-body font-semibold text-[var(--foreground)] hover:text-[var(--primary)] hover:underline text-left truncate block max-w-full cursor-pointer"
                        >
                          {c.fullName}
                        </button>
                        <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                          {c.type} · berakhir {formatTanggal(c.endDate)}
                        </p>
                      </div>
                      <span
                        className="type-label tabular-nums shrink-0"
                        style={{
                          color: c.daysLeft <= 14 ? 'var(--status-warning-fg)' : 'var(--muted-foreground)',
                        }}
                      >
                        {c.daysLeft} hari
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* Bottom Full-Width: Kehadiran hari ini (Pita Waktu per orang, shared scale) */}
        <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
            <div>
              <h2 className="type-section text-[var(--foreground)]">Kehadiran hari ini</h2>
              <p className="type-caption text-[var(--muted-foreground)]">
                Perbandingan jadwal shift (garis luar) dengan jam kerja aktual (biru tinta)
              </p>
            </div>
            <button
              type="button"
              onClick={() => store.setActiveSection('kehadiran')}
              className="inline-flex items-center gap-1 type-label text-[var(--primary)] hover:underline cursor-pointer"
            >
              Kelola kehadiran
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {todayRecords.length === 0 ? (
            <div className="px-5 py-8">
              <p className="type-label text-[var(--foreground)]">Belum ada catatan kehadiran hari ini</p>
              <p className="mt-1 type-body text-[var(--muted-foreground)]">
                Pita Waktu akan terisi otomatis saat karyawan melakukan check-in.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {/* Shared time axis row for daytime shifts */}
              {daytimeRecords.length > 0 && (
                <div className="hidden md:grid md:grid-cols-12 items-center gap-4 bg-[var(--background)]/60 px-5 py-2">
                  <div className="col-span-3 type-caption font-semibold text-[var(--muted-foreground)]">
                    Karyawan
                  </div>
                  <div className="col-span-7">
                    <PitaWaktuAxis overnight={false} />
                  </div>
                  <div className="col-span-2 text-right type-caption font-semibold text-[var(--muted-foreground)]">
                    Status
                  </div>
                </div>
              )}

              {daytimeRecords.map((rec) => {
                const emp = empById.get(rec.employeeId);
                return (
                  <div
                    key={rec.id}
                    className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-4 px-5 py-3"
                  >
                    <div className="md:col-span-3 flex items-center justify-between md:block min-w-0">
                      <button
                        type="button"
                        onClick={() => store.openEmployeeProfile(rec.employeeId)}
                        className="type-body font-semibold text-[var(--foreground)] hover:text-[var(--primary)] hover:underline truncate text-left cursor-pointer max-w-full block"
                      >
                        {emp?.fullName ?? 'Karyawan'}
                      </button>
                      <span className="md:hidden">
                        <StatusBadge status={rec.status} />
                      </span>
                      <p className="hidden md:block type-caption text-[var(--muted-foreground)] truncate">
                        {rec.shiftName}
                      </p>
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
                    <div className="hidden md:flex md:col-span-2 justify-end">
                      <StatusBadge status={rec.status} />
                    </div>
                  </div>
                );
              })}

              {/* Overnight shift rows on their own aligned 21:00–07:00 scale (DESIGN.md 6) */}
              {overnightRecords.length > 0 && (
                <>
                  <div className="hidden md:grid md:grid-cols-12 items-center gap-4 bg-[var(--background)]/60 px-5 py-2">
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
                          <button
                            type="button"
                            onClick={() => store.openEmployeeProfile(rec.employeeId)}
                            className="type-body font-semibold text-[var(--foreground)] hover:text-[var(--primary)] hover:underline truncate text-left cursor-pointer max-w-full block"
                          >
                            {emp?.fullName ?? 'Karyawan'}
                          </button>
                          <span className="md:hidden">
                            <StatusBadge status={rec.status} />
                          </span>
                          <p className="hidden md:block type-caption text-[var(--muted-foreground)] truncate">
                            {rec.shiftName}
                          </p>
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
                        <div className="hidden md:flex md:col-span-2 justify-end">
                          <StatusBadge status={rec.status} />
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </section>
      </DataStateGate>
    </div>
  );
}
