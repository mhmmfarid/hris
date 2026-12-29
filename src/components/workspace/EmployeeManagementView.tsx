import { useState, type FormEvent } from 'react';
import {
  FileText,
  History,
  Plus,
  Search,
  Upload,
  UserMinus,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  Employee,
  EmployeeDocument,
  EmploymentStatus,
  LeaveRequest,
  OrganizationDepartment,
  OrganizationLocation,
  OrganizationPosition,
  ShiftSchedule,
  Tenant,
  UserRole,
} from '../../types/hr';
import { checkTenantQuota, filterEmployees, formatMinutes } from '../../utils/hrLogic';
import { Avatar } from '../Avatar';
import { StatusBadge } from '../StatusBadge';

interface EmployeeManagementViewProps {
  activeRole: UserRole;
  activeTenant: Tenant;
  currentUser: Employee | null;
  employees: Employee[];
  departments: OrganizationDepartment[];
  positions: OrganizationPosition[];
  locations: OrganizationLocation[];
  shifts: ShiftSchedule[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  onAddEmployee: (payload: {
    nip: string;
    name: string;
    email: string;
    phone: string;
    departmentId: string;
    positionId: string;
    locationId: string;
    managerId: string | null;
    shiftId: string;
    employmentStatus: EmploymentStatus;
    joinDate: string;
  }) => { ok: boolean; error?: string };
  onUpdateEmployeeJob: (
    employeeId: string,
    patch: { departmentId: string; positionId: string; employmentStatus: EmploymentStatus; effectiveDate: string }
  ) => void;
  onAddDocument: (employeeId: string, doc: Omit<EmployeeDocument, 'id' | 'uploadedAt'>) => void;
  onOffboardEmployee: (employeeId: string, replacementManagerId: string | null) => void;
}

type ProfileTab = 'overview' | 'job' | 'contracts' | 'documents' | 'attendance' | 'leave' | 'history';

export function EmployeeManagementView({
  activeRole,
  activeTenant,
  currentUser,
  employees,
  departments,
  positions,
  locations,
  shifts,
  attendance,
  leaves,
  onAddEmployee,
  onUpdateEmployeeJob,
  onAddDocument,
  onOffboardEmployee,
}: EmployeeManagementViewProps) {
  const canManage = activeRole === 'tenant_admin' || activeRole === 'hr';
  const isManager = activeRole === 'manager';
  const isEmployee = activeRole === 'employee';

  // RBAC Scoping (PRD 2.1)
  const visibleEmployees = isEmployee && currentUser
    ? employees.filter((e) => e.id === currentUser.id)
    : isManager && currentUser
    ? employees.filter((e) => e.managerId === currentUser.id || e.id === currentUser.id)
    : employees;

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<EmploymentStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(
    isEmployee && currentUser ? currentUser.id : null
  );
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add Employee form state
  const [nip, setNip] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? '');
  const [positionId, setPositionId] = useState(positions[0]?.id ?? '');
  const [locationId, setLocationId] = useState(locations[0]?.id ?? '');
  const [managerId, setManagerId] = useState('');
  const [shiftId, setShiftId] = useState(shifts[0]?.id ?? '');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('probation');
  const [formError, setFormError] = useState<string | null>(null);

  // Offboarding state (US-08, BR-05)
  const [offboardTarget, setOffboardTarget] = useState<Employee | null>(null);
  const [replacementManagerId, setReplacementManagerId] = useState('');

  // Document upload state (US-07, FR-006)
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState<EmployeeDocument['category']>('Kontrak');
  const [docVisible, setDocVisible] = useState(true);

  // Job mutation state (US-06, BR-08)
  const [editDeptId, setEditDeptId] = useState('');
  const [editPosId, setEditPosId] = useState('');
  const [editStatus, setEditStatus] = useState<EmploymentStatus>('permanent');
  const [effectiveDate, setEffectiveDate] = useState('2027-01-01');

  const filtered = filterEmployees(visibleEmployees, search, deptFilter, statusFilter);
  const selectedEmployee = visibleEmployees.find((e) => e.id === selectedId) ?? null;
  const quota = checkTenantQuota(activeTenant, employees);

  const openProfile = (emp: Employee) => {
    setSelectedId(emp.id);
    setActiveTab('overview');
    setEditDeptId(emp.departmentId);
    setEditPosId(emp.positionId);
    setEditStatus(emp.employmentStatus);
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nip.trim() || !name.trim() || !email.trim()) {
      setFormError('NIP, Nama Lengkap, dan Email wajib diisi.');
      return;
    }
    const res = onAddEmployee({
      nip: nip.trim().toUpperCase(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || '0812-0000-0000',
      departmentId: departmentId || departments[0]?.id,
      positionId: positionId || positions[0]?.id,
      locationId: locationId || locations[0]?.id,
      managerId: managerId || null,
      shiftId: shiftId || shifts[0]?.id,
      employmentStatus,
      joinDate: '2026-12-29',
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menambahkan karyawan.');
      return;
    }
    setFormError(null);
    setNip('');
    setName('');
    setEmail('');
    setPhone('');
    setIsAddOpen(false);
  };

  const handleDocumentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !docName.trim()) return;
    onAddDocument(selectedEmployee.id, {
      name: docName.trim().endsWith('.pdf') ? docName.trim() : `${docName.trim()}.pdf`,
      category: docCategory,
      fileType: 'PDF',
      sizeKb: 320,
      visibleToEmployee: docVisible,
    });
    setDocName('');
  };

  const subordinatesOfOffboardTarget = offboardTarget
    ? employees.filter((e) => e.managerId === offboardTarget.id && e.employmentStatus !== 'offboarded')
    : [];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="oxd-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B24]">
            {isEmployee ? 'Profil Karyawan Saya' : isManager ? 'Direktori Tim Langsung' : 'Direktori Karyawan (PIM)'}
          </h2>
          <p className="text-xs text-[#625B6E] mt-0.5">
            Single source of truth data karyawan, kontrak, dokumen privat, dan histori jabatan.
            {canManage && (
              <span className="ml-2 font-mono font-bold text-[#E60F6B]">
                Kuota Tenant: {quota.used}/{quota.limit} aktif
              </span>
            )}
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#16845B] hover:bg-[#116A49] shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Tambah Karyawan
          </button>
        )}
      </div>

      {/* Filter & Table (hidden for Employee single-profile view) */}
      {!isEmployee && (
        <section className="oxd-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EFE4EC] flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#8A8296] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIP, email, atau jabatan..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F2F6] border border-transparent focus:border-[#E60F6B] focus:bg-white rounded-full outline-none"
              />
            </div>
            <select
              aria-label="Filter departemen"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-[#F7F2F6] rounded-full outline-none border border-transparent focus:border-[#E60F6B]"
            >
              <option value="all">Semua Departemen</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status kerja"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as EmploymentStatus | 'all')}
              className="px-3 py-2 text-xs font-semibold bg-[#F7F2F6] rounded-full outline-none border border-transparent focus:border-[#E60F6B]"
            >
              <option value="all">Semua Status</option>
              <option value="permanent">Tetap (PKWTT)</option>
              <option value="contract">Kontrak (PKWT)</option>
              <option value="probation">Probation</option>
              <option value="offboarded">Nonaktif</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase tracking-wider text-[#625B6E]">
                  <th className="py-3 px-4">Karyawan</th>
                  <th className="py-3 px-4">NIP</th>
                  <th className="py-3 px-4">Departemen & Jabatan</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC] text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#625B6E]">
                      Tidak ada karyawan yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((emp) => (
                    <tr
                      key={emp.id}
                      className={`hover:bg-[#FDEBF3]/40 transition-colors ${
                        selectedId === emp.id ? 'bg-[#FDEBF3]/60' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={emp.name} src={emp.avatarUrl} size="sm" />
                          <div>
                            <p className="font-bold text-[#1E1B24]">{emp.name}</p>
                            <p className="text-[11px] text-[#625B6E]">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#625B6E]">{emp.nip}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#1E1B24]">{emp.roleTitle}</p>
                        <p className="text-[11px] text-[#625B6E]">{emp.departmentName}</p>
                      </td>
                      <td className="py-3 px-4 text-[#625B6E]">{emp.locationName}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={emp.employmentStatus} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openProfile(emp)}
                          className="px-3 py-1.5 rounded-full text-xs font-bold text-[#C40B5B] bg-[#FDEBF3] hover:bg-[#E60F6B] hover:text-white transition-colors cursor-pointer"
                        >
                          Detail Profil
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 7-Tab Employee Profile Panel */}
      {selectedEmployee && (
        <section className="oxd-card overflow-hidden">
          <div className="p-5 bg-[#FAF7FA] border-b border-[#EFE4EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Avatar name={selectedEmployee.name} src={selectedEmployee.avatarUrl} size="lg" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-extrabold text-[#1E1B24]">{selectedEmployee.name}</h3>
                  <StatusBadge status={selectedEmployee.employmentStatus} />
                </div>
                <p className="text-xs text-[#625B6E] mt-0.5">
                  {selectedEmployee.roleTitle} • {selectedEmployee.departmentName} •{' '}
                  <span className="font-mono">{selectedEmployee.nip}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canManage && selectedEmployee.employmentStatus !== 'offboarded' && (
                <button
                  type="button"
                  onClick={() => setOffboardTarget(selectedEmployee)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#D64545] bg-[#FCECEC] hover:bg-[#D64545] hover:text-white transition-colors cursor-pointer"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                  Offboarding
                </button>
              )}
              {!isEmployee && (
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-2 rounded-full text-[#625B6E] hover:bg-[#EFE4EC] cursor-pointer"
                  aria-label="Tutup profil"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Secondary Tab Bar */}
          <div className="px-5 pt-3 border-b border-[#EFE4EC] flex items-center gap-1 overflow-x-auto">
            {(
              [
                ['overview', 'Overview'],
                ['job', 'Pekerjaan'],
                ['contracts', 'Kontrak'],
                ['documents', 'Dokumen'],
                ['attendance', 'Kehadiran'],
                ['leave', 'Cuti'],
                ['history', 'Histori'],
              ] as [ProfileTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === key
                    ? 'border-[#E60F6B] text-[#E60F6B]'
                    : 'border-transparent text-[#625B6E] hover:text-[#1E1B24]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-5 text-xs">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  ['Email Kerja', selectedEmployee.email],
                  ['Telepon', selectedEmployee.phone],
                  ['Lokasi Kerja', selectedEmployee.locationName],
                  ['Shift Berlaku', selectedEmployee.shiftName],
                  ['Tanggal Bergabung', selectedEmployee.joinDate],
                  [
                    'Atasan Langsung',
                    employees.find((e) => e.id === selectedEmployee.managerId)?.name ?? 'Tidak ada (Top Level)',
                  ],
                ].map(([label, val]) => (
                  <div key={label} className="p-3.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                    <p className="text-[11px] font-semibold text-[#625B6E]">{label}</p>
                    <p className="text-xs font-bold text-[#1E1B24] mt-1">{val}</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'job' && (
              <div className="space-y-4">
                <p className="text-[#625B6E]">
                  Perubahan departemen, jabatan, atau status otomatis mencatat entri baru di tab Histori dengan tanggal efektif (US-06, BR-08).
                </p>
                {canManage && selectedEmployee.employmentStatus !== 'offboarded' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block font-bold mb-1">Departemen</label>
                      <select
                        value={editDeptId}
                        onChange={(e) => setEditDeptId(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      >
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Jabatan</label>
                      <select
                        value={editPosId}
                        onChange={(e) => setEditPosId(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      >
                        {positions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.grade})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Status Kerja</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as EmploymentStatus)}
                        className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      >
                        <option value="probation">Probation</option>
                        <option value="contract">Kontrak (PKWT)</option>
                        <option value="permanent">Tetap (PKWTT)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tanggal Efektif</label>
                      <input
                        type="date"
                        value={effectiveDate}
                        onChange={(e) => setEffectiveDate(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEmployeeJob(selectedEmployee.id, {
                            departmentId: editDeptId,
                            positionId: editPosId,
                            employmentStatus: editStatus,
                            effectiveDate,
                          })
                        }
                        className="px-5 py-2 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] transition-colors cursor-pointer"
                      >
                        Simpan Perubahan Pekerjaan & Catat Histori
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                    Jabatan saat ini: <strong>{selectedEmployee.roleTitle}</strong> di departemen{' '}
                    <strong>{selectedEmployee.departmentName}</strong>.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'contracts' && (
              <div className="space-y-2.5">
                {selectedEmployee.contracts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]"
                  >
                    <div>
                      <p className="font-bold text-[#1E1B24]">Kontrak {c.type}</p>
                      <p className="text-[#625B6E] mt-0.5">
                        Mulai {c.startDate} — {c.endDate ?? 'Tidak Terbatas (PKWTT)'}
                      </p>
                    </div>
                    <StatusBadge status={c.status === 'Aktif' ? 'Disetujui' : 'Draft'} />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-4">
                {canManage && (
                  <form onSubmit={handleDocumentSubmit} className="flex flex-wrap items-end gap-3 p-3.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                    <div className="flex-1 min-w-[180px]">
                      <label className="block font-bold mb-1">Nama File Dokumen (PDF/JPG/PNG ≤ 5MB)</label>
                      <input
                        type="text"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        placeholder="contoh: Adendum_Kontrak_2027.pdf"
                        className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Kategori</label>
                      <select
                        value={docCategory}
                        onChange={(e) => setDocCategory(e.target.value as EmployeeDocument['category'])}
                        className="px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                      >
                        <option>Kontrak</option>
                        <option>Identitas</option>
                        <option>NPWP/BPJS</option>
                        <option>Sertifikat</option>
                        <option>Lainnya</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-1.5 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={docVisible}
                        onChange={(e) => setDocVisible(e.target.checked)}
                        className="accent-[#E60F6B]"
                      />
                      Tampil ke karyawan
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Unggah Privat
                    </button>
                  </form>
                )}

                <div className="space-y-2">
                  {selectedEmployee.documents
                    .filter((d) => canManage || d.visibleToEmployee)
                    .map((d) => (
                      <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 text-[#E60F6B]" />
                          <div>
                            <p className="font-bold text-[#1E1B24]">{d.name}</p>
                            <p className="text-[11px] text-[#625B6E]">
                              {d.category} • {d.fileType} • {d.sizeKb} KB • Diunggah {d.uploadedAt}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#16845B]">
                          Privat ({d.visibleToEmployee ? 'Karyawan & HR' : 'Khusus HR'})
                        </span>
                      </div>
                    ))}
                  {selectedEmployee.documents.length === 0 && (
                    <p className="text-[#625B6E]">Belum ada dokumen tersimpan.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="space-y-2">
                {attendance
                  .filter((a) => a.employeeId === selectedEmployee.id)
                  .map((a) => (
                    <div key={a.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                      <div>
                        <p className="font-bold text-[#1E1B24]">{a.workDate}</p>
                        <p className="text-[11px] text-[#625B6E]">
                          Masuk {a.checkIn ?? '—'} • Pulang {a.checkOut ?? '—'} • Durasi {formatMinutes(a.workedMinutes)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
              </div>
            )}

            {activeTab === 'leave' && (
              <div className="space-y-2">
                {leaves
                  .filter((l) => l.employeeId === selectedEmployee.id)
                  .map((l) => (
                    <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                      <div>
                        <p className="font-bold text-[#1E1B24]">
                          {l.leaveTypeName} ({l.days} hari kerja)
                        </p>
                        <p className="text-[11px] text-[#625B6E]">
                          {l.startDate} s/d {l.endDate} — {l.reason}
                        </p>
                      </div>
                      <StatusBadge status={l.status} />
                    </div>
                  ))}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2.5">
                {selectedEmployee.histories.map((h) => (
                  <div key={h.id} className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC]">
                    <History className="w-4 h-4 text-[#E60F6B] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-[#1E1B24]">
                        {h.changeType} — <span className="font-mono text-[#E60F6B]">{h.effectiveDate}</span>
                      </p>
                      <p className="text-[#625B6E] mt-0.5">{h.summary}</p>
                      <p className="text-[11px] text-[#8A8296] mt-0.5">Dicatat oleh: {h.actorName}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Add Employee Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="oxd-topbar-gradient px-5 py-4 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Tambah Karyawan Baru</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">NIP (Unik per Tenant)</label>
                  <input
                    type="text"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="LHR-2026-099"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sari Wulandari"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Email Kerja</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sari@perusahaan.id"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">No. Telepon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Departemen</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Jabatan</label>
                  <select
                    value={positionId}
                    onChange={(e) => setPositionId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Lokasi</label>
                  <select
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Atasan Langsung</label>
                  <select
                    value={managerId}
                    onChange={(e) => setManagerId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    <option value="">Tidak ada</option>
                    {employees
                      .filter((e) => e.employmentStatus !== 'offboarded')
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.roleTitle})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Shift</label>
                  <select
                    value={shiftId}
                    onChange={(e) => setShiftId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Status Kerja</label>
                  <select
                    value={employmentStatus}
                    onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    <option value="probation">Probation</option>
                    <option value="contract">Kontrak (PKWT)</option>
                    <option value="permanent">Tetap (PKWTT)</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] font-semibold">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-full font-bold text-[#625B6E] bg-[#F3EFF4] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] cursor-pointer"
                >
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Offboarding Confirmation Modal (US-08, BR-05) */}
      {offboardTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#D64545] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Proses Offboarding (BR-05)</h3>
              <button type="button" onClick={() => setOffboardTarget(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-[#1E1B24]">
                Anda akan menonaktifkan <strong>{offboardTarget.name}</strong>. Sesi akan dicabut, cuti berstatus Menunggu/masa depan dibatalkan, dan seluruh histori tetap tersimpan.
              </p>

              {subordinatesOfOffboardTarget.length > 0 && (
                <div className="p-3 rounded-xl bg-[#FDF4E6] border border-[#F4D9AC] space-y-2">
                  <p className="font-bold text-[#9E6510]">
                    Karyawan ini memiliki {subordinatesOfOffboardTarget.length} bawahan langsung. Pilih atasan pengganti:
                  </p>
                  <select
                    value={replacementManagerId}
                    onChange={(e) => setReplacementManagerId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D99022] rounded-xl bg-white"
                  >
                    <option value="">— Pilih Atasan Pengganti —</option>
                    {employees
                      .filter(
                        (e) => e.id !== offboardTarget.id && e.employmentStatus !== 'offboarded'
                      )
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.roleTitle})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOffboardTarget(null)}
                  className="px-4 py-2 rounded-full font-bold text-[#625B6E] bg-[#F3EFF4] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={subordinatesOfOffboardTarget.length > 0 && !replacementManagerId}
                  onClick={() => {
                    onOffboardEmployee(offboardTarget.id, replacementManagerId || null);
                    setOffboardTarget(null);
                    setReplacementManagerId('');
                  }}
                  className="px-5 py-2 rounded-full font-bold text-white bg-[#D64545] hover:bg-[#B63434] disabled:opacity-50 cursor-pointer"
                >
                  Konfirmasi Offboarding
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
