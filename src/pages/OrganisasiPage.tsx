import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { HrisStore } from '../state/useHrisStore';
import { Button, DataStateGate, INPUT_CLASS, Modal, SELECT_CLASS } from '../components/ui/Primitives';

type OrgTab = 'departemen' | 'jabatan' | 'lokasi';

export function OrganisasiPage({ store }: { store: HrisStore }) {
  const [tab, setTab] = useState<OrgTab>('departemen');
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Form fields (<= 4 fields per DESIGN.md 8 modal rule)
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState(store.departments[0]?.id ?? '');
  const [grade, setGrade] = useState('');
  const [address, setAddress] = useState('');
  const [timezone, setTimezone] = useState('Asia/Jakarta');

  if (!store.isHr) {
    return (
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10">
        <h1 className="type-section text-[var(--foreground)]">Tanpa akses</h1>
        <p className="mt-1 type-body text-[var(--muted-foreground)]">
          Hanya HR atau Tenant Admin yang dapat mengelola struktur organisasi perusahaan.
        </p>
      </div>
    );
  }

  const openAddModal = () => {
    setFormError(null);
    setName('');
    setGrade('');
    setAddress('');
    setDepartmentId(store.departments[0]?.id ?? '');
    setModalOpen(true);
  };

  const handleSave = () => {
    setFormError(null);
    let res: { ok: boolean; error?: string };
    if (tab === 'departemen') {
      res = store.addDepartment(name);
    } else if (tab === 'jabatan') {
      res = store.addPosition(name, departmentId, grade);
    } else {
      res = store.addLocation(name, address, timezone);
    }

    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan data.');
      return;
    }
    setModalOpen(false);
  };

  const handleDeleteDept = (deptId: string) => {
    setActionError(null);
    const res = store.deleteDepartment(deptId);
    if (!res.ok && res.error) {
      setActionError(res.error);
    }
  };

  const addLabel =
    tab === 'departemen'
      ? 'Tambah departemen'
      : tab === 'jabatan'
        ? 'Tambah jabatan'
        : 'Tambah lokasi';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-title text-[var(--foreground)]">Organisasi</h1>
          <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
            Struktur departemen, jabatan, dan lokasi kerja untuk konsistensi data karyawan
          </p>
        </div>
        <Button variant="primary" onClick={openAddModal}>
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          {addLabel}
        </Button>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex items-center gap-1 border-b border-[var(--border)]">
        {[
          { id: 'departemen' as const, label: `Departemen (${store.departments.length})` },
          { id: 'jabatan' as const, label: `Jabatan (${store.positions.length})` },
          { id: 'lokasi' as const, label: `Lokasi kerja (${store.locations.length})` },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setTab(t.id);
                setActionError(null);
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

      {actionError && (
        <div
          role="alert"
          className="rounded-[6px] border border-[var(--destructive)]/40 bg-[var(--status-danger-bg)] px-4 py-3 type-body"
          style={{ color: 'var(--status-danger-fg)' }}
        >
          {actionError}
        </div>
      )}

      <DataStateGate
        state={store.viewState}
        isEmpty={
          (tab === 'departemen' && store.departments.length === 0) ||
          (tab === 'jabatan' && store.positions.length === 0) ||
          (tab === 'lokasi' && store.locations.length === 0)
        }
        emptyTitle="Belum ada data organisasi"
        emptyDescription="Tambahkan unit organisasi pertama untuk mulai mengelompokkan karyawan."
        emptyAction={
          <Button variant="primary" onClick={openAddModal}>
            {addLabel}
          </Button>
        }
        onRetry={store.triggerReload}
      >
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          {tab === 'departemen' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Nama departemen</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                    Karyawan aktif
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {store.departments.map((d) => {
                  const count = store.allTenantEmployees.filter(
                    (e) => e.departmentId === d.id && e.employmentStatus !== 'offboarded'
                  ).length;
                  return (
                    <tr key={d.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body font-semibold">{d.name}</td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">{count}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteDept(d.id)}
                          aria-label={`Hapus departemen ${d.name}`}
                        >
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          Hapus
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'jabatan' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Nama jabatan</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Departemen</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {store.positions.map((p) => {
                  const dept = store.departments.find((d) => d.id === p.departmentId);
                  return (
                    <tr key={p.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body font-semibold">{p.name}</td>
                      <td className="px-4 py-2.5 type-body text-[var(--muted-foreground)]">
                        {dept?.name ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 type-body tabular-nums text-right">
                        {p.grade ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'lokasi' && (
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Lokasi kerja</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Alamat</th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Zona waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {store.locations.map((l) => (
                  <tr key={l.id} className="h-[44px]">
                    <td className="px-4 py-2.5 type-body font-semibold">{l.name}</td>
                    <td className="px-4 py-2.5 type-body text-[var(--muted-foreground)]">{l.address}</td>
                    <td className="px-4 py-2.5 type-body tabular-nums">{l.timezone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DataStateGate>

      {/* Short Add Modal (<= 4 fields per DESIGN.md 8) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={addLabel}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="org-name" className="block type-label mb-1">
              Nama {tab === 'departemen' ? 'departemen' : tab === 'jabatan' ? 'jabatan' : 'lokasi'}
            </label>
            <input
              id="org-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                tab === 'departemen'
                  ? 'Contoh: Layanan Pelanggan'
                  : tab === 'jabatan'
                    ? 'Contoh: Analis Operasional'
                    : 'Contoh: Cabang Semarang'
              }
              className={INPUT_CLASS}
            />
          </div>

          {tab === 'jabatan' && (
            <>
              <div>
                <label htmlFor="org-dept" className="block type-label mb-1">
                  Departemen
                </label>
                <select
                  id="org-dept"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className={`${SELECT_CLASS} w-full`}
                >
                  {store.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="org-grade" className="block type-label mb-1">
                  Grade (opsional)
                </label>
                <input
                  id="org-grade"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="Contoh: S2"
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {tab === 'lokasi' && (
            <>
              <div>
                <label htmlFor="org-addr" className="block type-label mb-1">
                  Alamat lengkap
                </label>
                <input
                  id="org-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Pemuda No. 45, Semarang"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="org-tz" className="block type-label mb-1">
                  Zona waktu
                </label>
                <select
                  id="org-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className={`${SELECT_CLASS} w-full`}
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                </select>
              </div>
            </>
          )}

          {formError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {formError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
