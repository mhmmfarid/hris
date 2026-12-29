import { useState, type FormEvent } from 'react';
import { Briefcase, Building2, MapPin, Plus, Trash2 } from 'lucide-react';
import type {
  Employee,
  OrganizationDepartment,
  OrganizationLocation,
  OrganizationPosition,
} from '../../types/hr';

interface OrganizationViewProps {
  departments: OrganizationDepartment[];
  positions: OrganizationPosition[];
  locations: OrganizationLocation[];
  employees: Employee[];
  onAddDepartment: (name: string, code: string) => { ok: boolean; error?: string };
  onDeleteDepartment: (id: string) => { ok: boolean; error?: string };
  onAddPosition: (name: string, departmentId: string, grade: string) => { ok: boolean; error?: string };
  onAddLocation: (name: string, address: string, timezone: string) => { ok: boolean; error?: string };
}

type OrgTab = 'departments' | 'positions' | 'locations';

export function OrganizationView({
  departments,
  positions,
  locations,
  employees,
  onAddDepartment,
  onDeleteDepartment,
  onAddPosition,
  onAddLocation,
}: OrganizationViewProps) {
  const [tab, setTab] = useState<OrgTab>('departments');
  const [error, setError] = useState<string | null>(null);

  // Dept form
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  // Position form
  const [posName, setPosName] = useState('');
  const [posDeptId, setPosDeptId] = useState(departments[0]?.id ?? '');
  const [posGrade, setPosGrade] = useState('L3');

  // Location form
  const [locName, setLocName] = useState('');
  const [locAddr, setLocAddr] = useState('');
  const [locTz, setLocTz] = useState('Asia/Jakarta');

  const handleDeptSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddDepartment(deptName, deptCode);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambahkan departemen.');
      return;
    }
    setError(null);
    setDeptName('');
    setDeptCode('');
  };

  const handlePosSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddPosition(posName, posDeptId || departments[0]?.id, posGrade);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambahkan jabatan.');
      return;
    }
    setError(null);
    setPosName('');
  };

  const handleLocSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddLocation(locName, locAddr, locTz);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambahkan lokasi.');
      return;
    }
    setError(null);
    setLocName('');
    setLocAddr('');
  };

  return (
    <div className="space-y-5">
      <div className="oxd-card px-5 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#1E1B24]">Struktur Organisasi</h2>
            <p className="text-xs text-[#625B6E]">
              Kelola departemen, jabatan, dan lokasi kerja dengan validasi duplikat & proteksi relasi (FR-004).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-[#EFE4EC] pt-2">
          {(
            [
              ['departments', 'Departemen', Building2],
              ['positions', 'Jabatan', Briefcase],
              ['locations', 'Lokasi & Zona Waktu', MapPin],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                tab === key
                  ? 'border-[#E60F6B] text-[#E60F6B]'
                  : 'border-transparent text-[#625B6E] hover:text-[#1E1B24]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-xs font-semibold text-[#D64545]">
          {error}
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handleDeptSubmit} className="oxd-card p-5 space-y-3 text-xs h-fit">
            <h3 className="text-sm font-bold text-[#1E1B24]">Tambah Departemen</h3>
            <div>
              <label className="block font-bold mb-1">Nama Departemen</label>
              <input
                type="text"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Contoh: Customer Success"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Kode</label>
              <input
                type="text"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
                placeholder="CS"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono focus:border-[#E60F6B] outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Simpan Departemen
            </button>
          </form>

          <div className="lg:col-span-2 oxd-card overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Nama Departemen</th>
                  <th className="py-3 px-4">Karyawan Aktif</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {departments.map((d) => {
                  const count = employees.filter(
                    (e) => e.departmentId === d.id && e.employmentStatus !== 'offboarded'
                  ).length;
                  return (
                    <tr key={d.id} className="hover:bg-[#FDEBF3]/30">
                      <td className="py-3 px-4 font-mono font-bold text-[#E60F6B]">{d.code}</td>
                      <td className="py-3 px-4 font-bold text-[#1E1B24]">{d.name}</td>
                      <td className="py-3 px-4 font-mono">{count}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const res = onDeleteDepartment(d.id);
                            setError(res.ok ? null : res.error ?? 'Gagal menghapus.');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[#D64545] hover:bg-[#FCECEC] font-bold cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'positions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handlePosSubmit} className="oxd-card p-5 space-y-3 text-xs h-fit">
            <h3 className="text-sm font-bold text-[#1E1B24]">Tambah Jabatan</h3>
            <div>
              <label className="block font-bold mb-1">Nama Jabatan</label>
              <input
                type="text"
                value={posName}
                onChange={(e) => setPosName(e.target.value)}
                placeholder="Contoh: DevOps Engineer"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Departemen</label>
              <select
                value={posDeptId}
                onChange={(e) => setPosDeptId(e.target.value)}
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
              <label className="block font-bold mb-1">Grade / Level</label>
              <input
                type="text"
                value={posGrade}
                onChange={(e) => setPosGrade(e.target.value)}
                placeholder="L3 / M1"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl font-mono focus:border-[#E60F6B] outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Simpan Jabatan
            </button>
          </form>

          <div className="lg:col-span-2 oxd-card overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Departemen</th>
                  <th className="py-3 px-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {positions.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{p.name}</td>
                    <td className="py-3 px-4 text-[#625B6E]">
                      {departments.find((d) => d.id === p.departmentId)?.name ?? '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8F5F0] text-[#16845B] border border-[#BCE2D3]/80 font-mono font-bold text-[11px]">
                        {p.grade}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handleLocSubmit} className="oxd-card p-5 space-y-3 text-xs h-fit">
            <h3 className="text-sm font-bold text-[#1E1B24]">Tambah Lokasi Kerja</h3>
            <div>
              <label className="block font-bold mb-1">Nama Lokasi</label>
              <input
                type="text"
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="Cabang Yogyakarta"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Alamat</label>
              <input
                type="text"
                value={locAddr}
                onChange={(e) => setLocAddr(e.target.value)}
                placeholder="Jl. Malioboro No. 10"
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Timezone (IANA)</label>
              <select
                value={locTz}
                onChange={(e) => setLocTz(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white font-mono"
              >
                <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Simpan Lokasi
            </button>
          </form>

          <div className="lg:col-span-2 oxd-card overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Alamat</th>
                  <th className="py-3 px-4">Timezone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {locations.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-bold text-[#1E1B24]">{l.name}</td>
                    <td className="py-3 px-4 text-[#625B6E]">{l.address}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EBF2FA] text-[#3975B7] border border-[#BFD6EE]/80 font-mono font-bold text-[11px]">
                        {l.timezone}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
