import { useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { Department, Employee, EmployeeStatus } from '../../types/hr';
import { filterEmployees } from '../../utils/hrLogic';
import { Avatar } from '../Avatar';

interface EmployeeManagementViewProps {
  employees: Employee[];
  openAddModalTrigger: number;
  onAddEmployee: (employee: Omit<Employee, 'id' | 'nip' | 'annualLeaveUsed' | 'sickLeaveUsed'>) => void;
  onUpdateEmployee: (employeeId: string, patch: Partial<Employee>) => void;
}

const DEPARTMENTS: Department[] = [
  'Engineering',
  'Produk',
  'Operasional',
  'Pemasaran',
  'Keuangan',
  'SDM',
];

const STATUS_STYLE: Record<EmployeeStatus, string> = {
  Aktif: 'text-emerald-700 font-semibold',
  Cuti: 'text-amber-700 font-semibold',
  Nonaktif: 'text-red-700 font-semibold',
};

export function EmployeeManagementView({
  employees,
  openAddModalTrigger,
  onAddEmployee,
  onUpdateEmployee,
}: EmployeeManagementViewProps) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<Department | 'Semua'>('Semua');
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | 'Semua'>('Semua');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [lastTrigger, setLastTrigger] = useState(openAddModalTrigger);

  // Sync external "Tambah Karyawan" header button trigger
  if (openAddModalTrigger !== lastTrigger) {
    setLastTrigger(openAddModalTrigger);
    setIsAddOpen(true);
  }

  // Add employee form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [newDept, setNewDept] = useState<Department>('Engineering');
  const [newShift, setNewShift] = useState('Reguler (09:00 – 18:00)');
  const [newLocation, setNewLocation] = useState('Kantor Pusat — Jakarta');
  const [newQuota, setNewQuota] = useState(12);
  const [addError, setAddError] = useState<string | null>(null);

  const filtered = filterEmployees(employees, search, departmentFilter, statusFilter);
  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId) || null;

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim()) || !newRoleTitle.trim()) {
      setAddError('Nama lengkap, email valid, dan jabatan wajib diisi.');
      return;
    }
    setAddError(null);
    onAddEmployee({
      name: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      roleTitle: newRoleTitle.trim(),
      department: newDept,
      status: 'Aktif',
      shift: newShift,
      location: newLocation,
      joinDate: '2026-12-28',
      annualLeaveQuota: Number(newQuota) || 12,
    });
    setNewName('');
    setNewEmail('');
    setNewRoleTitle('');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Karyawan HR</h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola direktori tim, penempatan departemen, jadwal shift, dan status aktif karyawan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Karyawan
        </button>
      </div>

      {/* Filters */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <label htmlFor="emp-search" className="sr-only">
                Cari karyawan
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="emp-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIP, atau jabatan..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label htmlFor="emp-dept-filter" className="sr-only">
                Filter departemen
              </label>
              <select
                id="emp-dept-filter"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value as Department | 'Semua')}
                className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-600 outline-none"
              >
                <option value="Semua">Semua Departemen</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter status karyawan"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto"
          >
            {(['Semua', 'Aktif', 'Cuti', 'Nonaktif'] as const).map((status) => (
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
        </div>

        {/* High-Density Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Karyawan</th>
                <th className="py-3 px-4">NIP</th>
                <th className="py-3 px-4">Departemen</th>
                <th className="py-3 px-4">Shift & Lokasi</th>
                <th className="py-3 px-4 text-right">Sisa Cuti</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-slate-500">
                    Tidak ada karyawan yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const remaining = Math.max(0, emp.annualLeaveQuota - emp.annualLeaveUsed);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-6">
                        <div className="flex items-center gap-3">
                          <Avatar name={emp.name} src={emp.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">{emp.name}</p>
                            <p className="text-xs text-slate-500 truncate">{emp.roleTitle}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {emp.nip}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{emp.department}</td>
                      <td className="py-3 px-4">
                        <p className="text-xs text-slate-800">{emp.shift}</p>
                        <p className="text-xs text-slate-500">{emp.location}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800">
                        {remaining} / {emp.annualLeaveQuota} hr
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs ${STATUS_STYLE[emp.status]}`}>{emp.status}</span>
                      </td>
                      <td className="py-3 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEmployeeId(emp.id)}
                          aria-label={`Kelola detail ${emp.name}`}
                          className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 tabular-nums">
          Menampilkan {filtered.length} dari {employees.length} karyawan
        </div>
      </section>

      {/* Slide-Over Detail & Quick Edit Drawer */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <button
            type="button"
            aria-label="Tutup panel detail karyawan"
            onClick={() => setSelectedEmployeeId(null)}
            className="flex-1 cursor-default"
          />
          <aside
            aria-label={`Detail karyawan ${selectedEmployee.name}`}
            className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col overflow-y-auto"
          >
            <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={selectedEmployee.name} src={selectedEmployee.avatarUrl} size="md" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    {selectedEmployee.name}
                  </h2>
                  <p className="text-xs font-mono text-slate-500">{selectedEmployee.nip}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployeeId(null)}
                aria-label="Tutup panel"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 flex-1 text-sm">
              <div>
                <label htmlFor="edit-emp-role" className="block text-xs font-medium text-slate-600 mb-1.5">
                  Jabatan
                </label>
                <input
                  id="edit-emp-role"
                  type="text"
                  value={selectedEmployee.roleTitle}
                  onChange={(e) =>
                    onUpdateEmployee(selectedEmployee.id, { roleTitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-emp-dept" className="block text-xs font-medium text-slate-600 mb-1.5">
                    Departemen
                  </label>
                  <select
                    id="edit-emp-dept"
                    value={selectedEmployee.department}
                    onChange={(e) =>
                      onUpdateEmployee(selectedEmployee.id, {
                        department: e.target.value as Department,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-emp-status" className="block text-xs font-medium text-slate-600 mb-1.5">
                    Status Kerja
                  </label>
                  <select
                    id="edit-emp-status"
                    value={selectedEmployee.status}
                    onChange={(e) =>
                      onUpdateEmployee(selectedEmployee.id, {
                        status: e.target.value as EmployeeStatus,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-emp-shift" className="block text-xs font-medium text-slate-600 mb-1.5">
                  Jadwal Shift
                </label>
                <select
                  id="edit-emp-shift"
                  value={selectedEmployee.shift}
                  onChange={(e) => onUpdateEmployee(selectedEmployee.id, { shift: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                >
                  <option value="Reguler (09:00 – 18:00)">Reguler (09:00 – 18:00)</option>
                  <option value="Pagi (08:30 – 17:30)">Pagi (08:30 – 17:30)</option>
                  <option value="Fleksibel (10:00 – 19:00)">Fleksibel (10:00 – 19:00)</option>
                </select>
              </div>

              <dl className="pt-4 border-t border-slate-200 space-y-3 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Email Kerja</dt>
                  <dd className="font-mono text-slate-800">{selectedEmployee.email}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Lokasi Kerja</dt>
                  <dd className="text-slate-800">{selectedEmployee.location}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Tanggal Bergabung</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {selectedEmployee.joinDate}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Kuota Cuti Tahunan</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    Sisa {Math.max(0, selectedEmployee.annualLeaveQuota - selectedEmployee.annualLeaveUsed)} dari{' '}
                    {selectedEmployee.annualLeaveQuota} hari
                  </dd>
                </div>
              </dl>
            </div>

            <div className="p-5 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEmployeeId(null)}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Add Employee Modal */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-emp-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="add-emp-title" className="text-base font-bold text-slate-900">
                Tambah Karyawan Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Tutup modal tambah karyawan"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} noValidate className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-emp-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    id="new-emp-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Bagas Mahendra"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-emp-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email Kerja
                  </label>
                  <input
                    id="new-emp-email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="bagas@perusahaan.id"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-emp-role" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Jabatan
                  </label>
                  <input
                    id="new-emp-role"
                    type="text"
                    value={newRoleTitle}
                    onChange={(e) => setNewRoleTitle(e.target.value)}
                    placeholder="Contoh: Data Analyst"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-emp-dept" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Departemen
                  </label>
                  <select
                    id="new-emp-dept"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as Department)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="new-emp-shift" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Shift
                  </label>
                  <select
                    id="new-emp-shift"
                    value={newShift}
                    onChange={(e) => setNewShift(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  >
                    <option value="Reguler (09:00 – 18:00)">Reguler</option>
                    <option value="Pagi (08:30 – 17:30)">Pagi</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="new-emp-location" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Lokasi
                  </label>
                  <input
                    id="new-emp-location"
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-emp-quota" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Kuota Cuti
                  </label>
                  <input
                    id="new-emp-quota"
                    type="number"
                    min={0}
                    max={30}
                    value={newQuota}
                    onChange={(e) => setNewQuota(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              {addError && <p className="text-xs text-red-700">{addError}</p>}

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
