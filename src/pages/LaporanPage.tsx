import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { formatDurasiMenit, formatJam, formatRentangTanggal, formatTanggal } from '../lib/format';
import {
  buildCsvContent,
  employmentStatusLabel,
  employmentStatusToBadge,
} from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import { Button, DataStateGate, SELECT_CLASS } from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

type ReportKind = 'kehadiran' | 'cuti' | 'karyawan';

export function LaporanPage({ store }: { store: HrisStore }) {
  const [reportKind, setReportKind] = useState<ReportKind>('kehadiran');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [locFilter, setLocFilter] = useState<string>('all');

  if (!store.isHr && !store.isManager) {
    return (
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10">
        <h1 className="type-section text-[var(--foreground)]">Tanpa akses</h1>
        <p className="mt-1 type-body text-[var(--muted-foreground)]">
          Laporan operasional hanya dapat diakses oleh Manager, HR, dan Tenant Admin.
        </p>
      </div>
    );
  }

  const deptMap = useMemo(() => new Map(store.departments.map((d) => [d.id, d.name])), [store.departments]);
  const posMap = useMemo(() => new Map(store.positions.map((p) => [p.id, p.name])), [store.positions]);
  const locMap = useMemo(() => new Map(store.locations.map((l) => [l.id, l.name])), [store.locations]);
  const empById = useMemo(
    () => new Map(store.allTenantEmployees.map((e) => [e.id, e])),
    [store.allTenantEmployees]
  );

  const filteredEmployees = useMemo(() => {
    return store.visibleEmployees.filter((e) => {
      if (deptFilter !== 'all' && e.departmentId !== deptFilter) return false;
      if (locFilter !== 'all' && e.locationId !== locFilter) return false;
      return true;
    });
  }, [store.visibleEmployees, deptFilter, locFilter]);

  const filteredEmpIds = useMemo(
    () => new Set(filteredEmployees.map((e) => e.id)),
    [filteredEmployees]
  );

  const filteredAttendance = useMemo(
    () => store.attendanceRecords.filter((r) => filteredEmpIds.has(r.employeeId)),
    [store.attendanceRecords, filteredEmpIds]
  );

  const filteredLeaves = useMemo(
    () => store.leaveRequests.filter((lr) => filteredEmpIds.has(lr.employeeId)),
    [store.leaveRequests, filteredEmpIds]
  );

  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: (string | number | undefined)[][] = [];
    let label = '';

    if (reportKind === 'kehadiran') {
      label = 'Kehadiran';
      headers = ['Tanggal', 'Nomor Karyawan', 'Nama', 'Departemen', 'Masuk', 'Pulang', 'Terlambat (mnt)', 'Durasi Kerja (mnt)', 'Status'];
      rows = filteredAttendance.map((r) => {
        const emp = empById.get(r.employeeId);
        return [
          r.workDate,
          emp?.employeeNo ?? '',
          emp?.fullName ?? '',
          deptMap.get(emp?.departmentId ?? '') ?? '',
          r.checkIn ?? '',
          r.checkOut ?? '',
          r.lateMinutes,
          r.workedMinutes,
          r.status,
        ];
      });
    } else if (reportKind === 'cuti') {
      label = 'Cuti';
      headers = ['Nomor Karyawan', 'Nama', 'Departemen', 'Jenis Cuti', 'Tanggal Mulai', 'Tanggal Selesai', 'Hari Kerja', 'Status'];
      rows = filteredLeaves.map((lr) => {
        const emp = empById.get(lr.employeeId);
        const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
        return [
          emp?.employeeNo ?? '',
          emp?.fullName ?? '',
          deptMap.get(emp?.departmentId ?? '') ?? '',
          lt?.name ?? '',
          lr.startDate,
          lr.endDate,
          lr.workingDays,
          lr.status,
        ];
      });
    } else {
      label = 'Karyawan';
      headers = ['Nomor Karyawan', 'Nama', 'Email', 'Departemen', 'Jabatan', 'Lokasi', 'Tanggal Bergabung', 'Status'];
      rows = filteredEmployees.map((e) => [
        e.employeeNo,
        e.fullName,
        e.workEmail,
        deptMap.get(e.departmentId) ?? '',
        posMap.get(e.positionId) ?? '',
        locMap.get(e.locationId) ?? '',
        e.joinDate,
        employmentStatusLabel(e.employmentStatus),
      ]);
    }

    // CSV formula-injection safe content (SRS FR-012 / AT-16)
    const csv = buildCsvContent(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-${reportKind}-${store.activeTenant.slug}-2026-12.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    store.logReportExport(label, rows.length);
  };

  const rowCount =
    reportKind === 'kehadiran'
      ? filteredAttendance.length
      : reportKind === 'cuti'
        ? filteredLeaves.length
        : filteredEmployees.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-title text-[var(--foreground)]">
            {store.isHr ? 'Laporan' : 'Laporan tim'}
          </h1>
          <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
            Data siap ekspor ke CSV sesuai filter aktif dan isolasi data {store.activeTenant.name}
          </p>
        </div>
        <Button variant="primary" onClick={handleExportCsv}>
          <Download size={16} strokeWidth={1.75} aria-hidden="true" />
          Ekspor CSV
        </Button>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Jenis laporan"
          value={reportKind}
          onChange={(e) => setReportKind(e.target.value as ReportKind)}
          className={SELECT_CLASS}
        >
          <option value="kehadiran">Laporan kehadiran (Desember 2026)</option>
          <option value="cuti">Laporan cuti (2026)</option>
          <option value="karyawan">Laporan data karyawan</option>
        </select>

        <select
          aria-label="Filter departemen laporan"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="all">Semua departemen</option>
          {store.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter lokasi laporan"
          value={locFilter}
          onChange={(e) => setLocFilter(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="all">Semua lokasi</option>
          {store.locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>

        <span className="type-caption tabular-nums text-[var(--muted-foreground)] ml-auto">
          {rowCount} baris sesuai filter
        </span>
      </div>

      <DataStateGate
        state={store.viewState}
        isEmpty={rowCount === 0}
        emptyTitle="Tidak ada data laporan untuk filter ini"
        emptyDescription="Ubah filter departemen atau lokasi. Ekspor CSV tetap dapat dilakukan dengan header kosong."
        onRetry={store.triggerReload}
      >
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
          {reportKind === 'kehadiran' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Tanggal</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Karyawan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Masuk</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Pulang</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Terlambat</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Durasi kerja</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredAttendance.map((r) => {
                  const emp = empById.get(r.employeeId);
                  return (
                    <tr key={r.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body tabular-nums whitespace-nowrap">
                        {formatTanggal(r.workDate)}
                      </td>
                      <td className="px-4 py-2.5 type-body font-semibold">{emp?.fullName ?? '—'}</td>
                      <td className="px-4 py-2.5 type-body tabular-nums">{formatJam(r.checkIn, false)}</td>
                      <td className="px-4 py-2.5 type-body tabular-nums">{formatJam(r.checkOut, false)}</td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">
                        {r.lateMinutes > 0 ? `${r.lateMinutes} mnt` : '0'}
                      </td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">
                        {r.workedMinutes > 0 ? formatDurasiMenit(r.workedMinutes) : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {reportKind === 'cuti' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Karyawan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Jenis cuti</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Tanggal</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Hari kerja</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredLeaves.map((lr) => {
                  const emp = empById.get(lr.employeeId);
                  const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
                  return (
                    <tr key={lr.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body font-semibold">{emp?.fullName ?? '—'}</td>
                      <td className="px-4 py-2.5 type-body">{lt?.name ?? '—'}</td>
                      <td className="px-4 py-2.5 type-body tabular-nums">
                        {formatRentangTanggal(lr.startDate, lr.endDate)}
                      </td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">{lr.workingDays} hr</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={lr.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {reportKind === 'karyawan' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Nomor</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Nama lengkap</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Departemen</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Lokasi</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Bergabung</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredEmployees.map((e) => (
                  <tr key={e.id} className="h-[44px]">
                    <td className="px-4 py-2.5 type-body tabular-nums text-[var(--muted-foreground)]">
                      {e.employeeNo}
                    </td>
                    <td className="px-4 py-2.5 type-body font-semibold">{e.fullName}</td>
                    <td className="px-4 py-2.5 type-body">{deptMap.get(e.departmentId) ?? '—'}</td>
                    <td className="px-4 py-2.5 type-body">{locMap.get(e.locationId) ?? '—'}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums">{formatTanggal(e.joinDate)}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={employmentStatusToBadge(e.employmentStatus)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DataStateGate>
    </div>
  );
}
