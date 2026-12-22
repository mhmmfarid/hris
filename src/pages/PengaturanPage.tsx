import React, { useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { formatRupiah, formatTanggal } from '../lib/format';
import type { HrisStore } from '../state/useHrisStore';
import type { DemoUser, RoleCode } from '../types/hris';
import { Button, INPUT_CLASS, Modal, SELECT_CLASS } from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

type SettingsTab = 'profil' | 'paket' | 'libur' | 'pengguna' | 'audit' | 'tampilan';

const ALL_ROLES: { code: RoleCode; label: string }[] = [
  { code: 'tenant_admin', label: 'Tenant Admin' },
  { code: 'hr', label: 'HR' },
  { code: 'manager', label: 'Manager' },
  { code: 'employee', label: 'Karyawan' },
];

export function PengaturanPage({ store }: { store: HrisStore }) {
  const [tab, setTab] = useState<SettingsTab>('profil');
  const [companyName, setCompanyName] = useState(store.activeTenant.name);
  const [companyAddress, setCompanyAddress] = useState(store.activeTenant.address);
  const [companyTz, setCompanyTz] = useState(store.activeTenant.timezone);

  const [editingUser, setEditingUser] = useState<DemoUser | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<RoleCode[]>([]);
  const [roleError, setRoleError] = useState<string | null>(null);

  if (!store.isHr) {
    return (
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-6 py-10">
        <h1 className="type-section text-[var(--foreground)]">Tanpa akses</h1>
        <p className="mt-1 type-body text-[var(--muted-foreground)]">
          Halaman pengaturan hanya dapat diakses oleh Tenant Admin atau HR.
        </p>
      </div>
    );
  }

  const activeEmployeeCount = store.allTenantEmployees.filter(
    (e) => e.employmentStatus !== 'offboarded'
  ).length;

  const subNav: { id: SettingsTab; label: string; adminOnly?: boolean }[] = [
    { id: 'profil', label: 'Profil perusahaan' },
    { id: 'paket', label: 'Paket dan kuota' },
    { id: 'libur', label: 'Hari libur' },
    { id: 'pengguna', label: 'Pengguna dan peran', adminOnly: true },
    { id: 'audit', label: 'Audit log', adminOnly: true },
    { id: 'tampilan', label: 'Tampilan' },
  ];

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    store.updateCompanyProfile(companyName, companyAddress, companyTz);
  };

  const openRoleEditor = (u: DemoUser) => {
    setEditingUser(u);
    setSelectedRoles([...u.roles]);
    setRoleError(null);
  };

  const toggleRole = (code: RoleCode) => {
    setSelectedRoles((prev) =>
      prev.includes(code) ? prev.filter((r) => r !== code) : [...prev, code]
    );
  };

  const handleSaveRoles = () => {
    if (!editingUser) return;
    setRoleError(null);
    const res = store.updateUserRoles(editingUser.id, selectedRoles);
    if (!res.ok) {
      setRoleError(res.error ?? 'Gagal mengubah peran.');
      return;
    }
    setEditingUser(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="type-title text-[var(--foreground)]">Pengaturan</h1>
        <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">
          Konfigurasi tenant, hak akses pengguna, kalender libur, dan jejak audit
        </p>
      </div>

      {/* Pola Halaman 7.3: Sub-navigasi kiri + form/konten kanan */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <nav
          aria-label="Sub-navigasi pengaturan"
          className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0"
        >
          {subNav
            .filter((item) => !item.adminOnly || store.isAdmin)
            .map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[38px] rounded-[6px] px-3 py-2 text-left text-[14px] whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--primary)] font-semibold'
                      : 'text-[var(--foreground)] hover:bg-[var(--card)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
        </nav>

        <div className="md:col-span-9">
          {/* PROFIL PERUSAHAAN */}
          {tab === 'profil' && (
            <section className="max-w-[560px] rounded-[8px] border border-[var(--border)] bg-[var(--card)] p-5">
              <h2 className="type-section text-[var(--foreground)] mb-4">Profil perusahaan</h2>
              <form onSubmit={handleSaveCompany} className="space-y-4">
                <div>
                  <label htmlFor="comp-name" className="block type-label mb-1">
                    Nama perusahaan
                  </label>
                  <input
                    id="comp-name"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    disabled={!store.isAdmin}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="comp-addr" className="block type-label mb-1">
                    Alamat kantor pusat
                  </label>
                  <input
                    id="comp-addr"
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    disabled={!store.isAdmin}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="comp-tz" className="block type-label mb-1">
                    Zona waktu default
                  </label>
                  <select
                    id="comp-tz"
                    value={companyTz}
                    onChange={(e) => setCompanyTz(e.target.value)}
                    disabled={!store.isAdmin}
                    className={`${SELECT_CLASS} w-full`}
                  >
                    <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                    <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                    <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  </select>
                </div>
                {store.isAdmin && (
                  <div className="pt-1">
                    <Button type="submit" variant="primary">
                      Simpan perubahan
                    </Button>
                  </div>
                )}
              </form>
            </section>
          )}

          {/* PAKET & KUOTA (BRD Section 8 & SRS FR-015) */}
          {tab === 'paket' && (
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="type-section text-[var(--foreground)] capitalize">
                    Paket {store.activeTenant.plan}
                  </h2>
                  <p className="mt-0.5 type-body tabular-nums text-[var(--muted-foreground)]">
                    {formatRupiah(store.activeTenant.planPriceIdr)}/bulan · Penggunaan{' '}
                    <strong className="text-[var(--foreground)]">
                      {activeEmployeeCount} dari {store.activeTenant.employeeLimit}
                    </strong>{' '}
                    karyawan aktif
                  </p>
                </div>
                <StatusBadge status="disetujui" labelOverride="Aktif" />
              </div>

              <div className="p-5 overflow-x-auto">
                <h3 className="type-label text-[var(--foreground)] mb-3">Ringkasan paket layanan</h3>
                <table className="w-full border-collapse text-left">
                  <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                    <tr>
                      <th className="px-3 py-2 type-label text-[var(--muted-foreground)]">Paket</th>
                      <th className="px-3 py-2 type-label text-[var(--muted-foreground)]">Batas kuota</th>
                      <th className="px-3 py-2 type-label text-[var(--muted-foreground)]">Cakupan MVP</th>
                      <th className="px-3 py-2 type-label text-[var(--muted-foreground)] text-right">
                        Harga per bulan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    <tr className="h-[44px]">
                      <td className="px-3 py-2 type-body font-semibold">Starter</td>
                      <td className="px-3 py-2 type-body tabular-nums">≤ 50 karyawan</td>
                      <td className="px-3 py-2 type-caption text-[var(--muted-foreground)]">
                        Core HR, kehadiran, cuti dasar
                      </td>
                      <td className="px-3 py-2 type-body tabular-nums text-right">{formatRupiah(199000)}</td>
                    </tr>
                    <tr className="h-[44px]">
                      <td className="px-3 py-2 type-body font-semibold">Business</td>
                      <td className="px-3 py-2 type-body tabular-nums">≤ 200 karyawan</td>
                      <td className="px-3 py-2 type-caption text-[var(--muted-foreground)]">
                        Core HR, kehadiran, cuti, laporan lengkap & audit
                      </td>
                      <td className="px-3 py-2 type-body tabular-nums text-right">{formatRupiah(499000)}</td>
                    </tr>
                    <tr className="h-[44px]">
                      <td className="px-3 py-2 type-body font-semibold">Enterprise</td>
                      <td className="px-3 py-2 type-body">201–500+ karyawan</td>
                      <td className="px-3 py-2 type-caption text-[var(--muted-foreground)]">
                        SLA khusus & opsi isolasi lanjutan
                      </td>
                      <td className="px-3 py-2 type-body text-right text-[var(--muted-foreground)]">
                        Penawaran khusus
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* HARI LIBUR */}
          {tab === 'libur' && (
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border)]">
                <h2 className="type-section text-[var(--foreground)]">Kalender hari libur perusahaan</h2>
              </div>
              <table className="w-full border-collapse text-left">
                <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Tanggal</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {store.holidays.map((h) => (
                    <tr key={h.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-body tabular-nums font-semibold">
                        {formatTanggal(h.date)}
                      </td>
                      <td className="px-4 py-2.5 type-body">{h.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* PENGGUNA & PERAN (SRS FR-003 / AT-03 LAST_ADMIN) */}
          {tab === 'pengguna' && store.isAdmin && (
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border)]">
                <h2 className="type-section text-[var(--foreground)]">Pengguna dan hak akses</h2>
                <p className="type-caption text-[var(--muted-foreground)]">
                  Perubahan peran berlaku segera. Minimal satu Tenant Admin aktif harus dipertahankan.
                </p>
              </div>
              <table className="w-full border-collapse text-left">
                <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Pengguna</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Peran</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Login terakhir</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {store.tenantUsers.map((u) => (
                    <tr key={u.id} className="h-[44px]">
                      <td className="px-4 py-2.5">
                        <div className="type-body font-semibold">{u.name}</div>
                        <div className="type-caption text-[var(--muted-foreground)]">{u.email}</div>
                      </td>
                      <td className="px-4 py-2.5 type-body">
                        {u.roles
                          .map((r) => ALL_ROLES.find((ar) => ar.code === r)?.label ?? r)
                          .join(', ')}
                      </td>
                      <td className="px-4 py-2.5 type-caption tabular-nums text-[var(--muted-foreground)]">
                        {u.lastLoginAt}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button variant="secondary" size="sm" onClick={() => openRoleEditor(u)}>
                          Ubah peran
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* AUDIT LOG (SRS FR-013 append-only) */}
          {tab === 'audit' && store.isAdmin && (
            <section className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border)]">
                <h2 className="type-section text-[var(--foreground)]">Audit log</h2>
                <p className="type-caption text-[var(--muted-foreground)]">
                  Catatan aktivitas kritis bersifat append-only dan tidak dapat diubah atau dihapus.
                </p>
              </div>
              <table className="w-full border-collapse text-left">
                <thead className="bg-[var(--background)] border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Waktu</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Aktor</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Aksi & objek</th>
                    <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {store.auditLogs.map((log) => (
                    <tr key={log.id} className="h-[44px]">
                      <td className="px-4 py-2.5 type-caption tabular-nums whitespace-nowrap text-[var(--muted-foreground)]">
                        {log.createdAt}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="type-body font-semibold">{log.actorName}</div>
                        <div className="type-caption text-[var(--muted-foreground)]">{log.actorRole}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="type-body font-semibold">{log.action}</div>
                        <div className="type-caption text-[var(--muted-foreground)]">{log.subject}</div>
                      </td>
                      <td className="px-4 py-2.5 type-caption text-[var(--muted-foreground)]">
                        {log.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* TAMPILAN (Mode Gelap P1 + Reset Demo) */}
          {tab === 'tampilan' && (
            <section className="max-w-[560px] rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
              <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="type-label text-[var(--foreground)]">Tema antarmuka</h2>
                  <p className="type-caption text-[var(--muted-foreground)]">
                    Gunakan tema terang (default) atau tema gelap sesuai token DESIGN.md
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => store.setDarkMode((prev) => !prev)}
                >
                  {store.darkMode ? (
                    <>
                      <Sun size={15} strokeWidth={1.75} aria-hidden="true" />
                      Mode terang
                    </>
                  ) : (
                    <>
                      <Moon size={15} strokeWidth={1.75} aria-hidden="true" />
                      Mode gelap
                    </>
                  )}
                </Button>
              </div>
              <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="type-label text-[var(--foreground)]">Kembalikan data contoh</h2>
                  <p className="type-caption text-[var(--muted-foreground)]">
                    Mengembalikan seluruh data karyawan, kehadiran, dan cuti ke kondisi awal demo.
                  </p>
                </div>
                <Button variant="secondary" onClick={store.resetDemoData}>
                  <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
                  Reset data contoh
                </Button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Role Edit Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Ubah peran ${editingUser?.name ?? ''}`}
        description="Pilih satu atau lebih peran untuk akun pengguna ini."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingUser(null)}>
              Batal
            </Button>
            <Button variant="primary" onClick={handleSaveRoles}>
              Simpan peran
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {ALL_ROLES.map((r) => (
            <label
              key={r.code}
              className="flex items-center gap-3 min-h-[36px] cursor-pointer type-body"
            >
              <input
                type="checkbox"
                checked={selectedRoles.includes(r.code)}
                onChange={() => toggleRole(r.code)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <span>{r.label}</span>
            </label>
          ))}
          {roleError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {roleError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
