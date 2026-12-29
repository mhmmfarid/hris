import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import type {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  OrganizationDepartment,
  Tenant,
} from '../../types/hr';
import { buildCsv, formatMinutes } from '../../utils/hrLogic';
import { StatusBadge } from '../StatusBadge';

interface ReportsViewProps {
  activeTenant: Tenant;
  departments: OrganizationDepartment[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  onExportLogged: (reportType: string, rowCount: number) => void;
}

type ReportType = 'employees' | 'attendance' | 'leave';

export function ReportsView({
  activeTenant,
  departments,
  employees,
  attendance,
  leaves,
  onExportLogged,
}: ReportsViewProps) {
  const [reportType, setReportType] = useState<ReportType>('employees');
  const [deptFilter, setDeptFilter] = useState('all');

  const deptName = departments.find((d) => d.id === deptFilter)?.name;

  const filteredEmployees =
    deptFilter === 'all' ? employees : employees.filter((e) => e.departmentId === deptFilter);
  const filteredAttendance =
    deptFilter === 'all'
      ? attendance
      : attendance.filter((a) => a.departmentName === deptName);
  const filteredLeaves =
    deptFilter === 'all' ? leaves : leaves.filter((l) => l.departmentName === deptName);

  const handleExportCsv = () => {
    let csv = '';
    let count = 0;
    if (reportType === 'employees') {
      count = filteredEmployees.length;
      csv = buildCsv(
        ['NIP', 'Nama', 'Email', 'Departemen', 'Jabatan', 'Lokasi', 'Status', 'Tanggal Gabung'],
        filteredEmployees.map((e) => [
          e.nip,
          e.name,
          e.email,
          e.departmentName,
          e.roleTitle,
          e.locationName,
          e.employmentStatus,
          e.joinDate,
        ])
      );
    } else if (reportType === 'attendance') {
      count = filteredAttendance.length;
      csv = buildCsv(
        ['Tanggal', 'Karyawan', 'Departemen', 'Shift', 'Check-In', 'Check-Out', 'Telat (mnt)', 'Durasi', 'Status'],
        filteredAttendance.map((a) => [
          a.workDate,
          a.employeeName,
          a.departmentName,
          a.shiftName,
          a.checkIn ?? '',
          a.checkOut ?? '',
          a.lateMinutes,
          formatMinutes(a.workedMinutes),
          a.status,
        ])
      );
    } else {
      count = filteredLeaves.length;
      csv = buildCsv(
        ['Karyawan', 'Departemen', 'Jenis Cuti', 'Mulai', 'Selesai', 'Hari Kerja', 'Status'],
        filteredLeaves.map((l) => [
          l.employeeName,
          l.departmentName,
          l.leaveTypeName,
          l.startDate,
          l.endDate,
          l.days,
          l.status,
        ])
      );
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTenant.subdomain}_${reportType}_report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onExportLogged(reportType, count);
  };

  return (
    <div className="space-y-5">
      <div className="oxd-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B24]">Laporan & Ekspor CSV (FR-012)</h2>
          <p className="text-xs text-[#625B6E]">
            Ekspor terisolasi per tenant dengan proteksi CSV Formula Injection (AT-16).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#16845B] hover:bg-[#116A49] shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Ekspor CSV ({reportType.toUpperCase()})
        </button>
      </div>

      <section className="oxd-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EFE4EC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                ['employees', 'Laporan Karyawan'],
                ['attendance', 'Rekap Kehadiran'],
                ['leave', 'Laporan Cuti'],
              ] as [ReportType, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReportType(key)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  reportType === key
                    ? 'bg-[#E60F6B] text-white shadow-xs'
                    : 'bg-[#F7F2F6] text-[#625B6E] hover:text-[#C40B5B] hover:bg-[#FDEBF3]'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter departemen laporan"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F7F2F6] outline-none border border-transparent focus:border-[#E60F6B]"
          >
            <option value="all">Semua Departemen</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          {reportType === 'employees' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">NIP</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Departemen</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {filteredEmployees.map((e) => (
                  <tr key={e.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-mono">{e.nip}</td>
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{e.name}</td>
                    <td className="py-3 px-4">{e.departmentName}</td>
                    <td className="py-3 px-4">{e.roleTitle}</td>
                    <td className="py-3 px-4"><StatusBadge status={e.employmentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'attendance' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Karyawan</th>
                  <th className="py-3 px-4">Masuk / Pulang</th>
                  <th className="py-3 px-4">Durasi</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {filteredAttendance.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-mono">{a.workDate}</td>
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{a.employeeName}</td>
                    <td className="py-3 px-4 font-mono">{a.checkIn ?? '—'} / {a.checkOut ?? '—'}</td>
                    <td className="py-3 px-4 font-mono">{formatMinutes(a.workedMinutes)}</td>
                    <td className="py-3 px-4"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'leave' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Karyawan</th>
                  <th className="py-3 px-4">Jenis Cuti</th>
                  <th className="py-3 px-4">Periode</th>
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {filteredLeaves.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{l.employeeName}</td>
                    <td className="py-3 px-4">{l.leaveTypeName}</td>
                    <td className="py-3 px-4 font-mono">{l.startDate} – {l.endDate}</td>
                    <td className="py-3 px-4 font-mono font-bold">{l.days}</td>
                    <td className="py-3 px-4"><StatusBadge status={l.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
