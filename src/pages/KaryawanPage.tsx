import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpDown, Download, Plus, Search, UserX } from 'lucide-react';
import {
  formatDurasiMenit,
  formatJam,
  formatRentangTanggal,
  formatTanggal,
} from '../lib/format';
import {
  employmentStatusToBadge,
  getAvailableLeaveBalance,
} from '../lib/hrisRules';
import type { HrisStore } from '../state/useHrisStore';
import type { Employee, EmploymentStatus } from '../types/hris';
import { PitaWaktu } from '../components/ui/PitaWaktu';
import {
  Button,
  DataStateGate,
  INPUT_CLASS,
  Modal,
  SELECT_CLASS,
} from '../components/ui/Primitives';
import { StatusBadge } from '../components/ui/StatusBadge';

type ProfileTab =
  | 'ringkasan'
  | 'pekerjaan'
  | 'kontrak'
  | 'dokumen'
  | 'kehadiran'
  | 'cuti'
  | 'histori';

type SortField = 'fullName' | 'employeeNo' | 'joinDate';

const PAGE_SIZE = 8;

export function KaryawanPage({ store }: { store: HrisStore }) {
  const isEmployeeOnly = !store.isHr && !store.isManager;
  const [creating, setCreating] = useState(false);

  // Employee-only role goes directly to their own profile (PRD 7.1)
  if (isEmployeeOnly) {
    const selfEmp = store.allTenantEmployees.find((e) => e.id === store.activeUser.employeeId);
    if (!selfEmp) {
      return (
        <DataStateGate
          state="empty"
          emptyTitle="Profil karyawan tidak ditemukan"
          emptyDescription="Hubungi tim HR untuk menghubungkan akun Anda."
        >
          <div />
        </DataStateGate>
      );
    }
    return <ProfilKaryawanView store={store} employee={selfEmp} canGoBack={false} />;
  }

  if (creating && store.isHr) {
    return (
      <TambahKaryawanForm
        store={store}
        onCancel={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          store.setSelectedEmployeeId(id);
        }}
      />
    );
  }

  if (store.selectedEmployeeId) {
    const emp = store.visibleEmployees.find((e) => e.id === store.selectedEmployeeId);
    if (emp) {
      return (
        <ProfilKaryawanView
          store={store}
          employee={emp}
          canGoBack={true}
          onBack={() => store.setSelectedEmployeeId(null)}
        />
      );
    }
  }

  return <DaftarKaryawanView store={store} onCreateClick={() => setCreating(true)} />;
}

/** Pola Halaman 7.3: Judul + tombol "Tambah karyawan", filter tersimpan di URL, tabel sticky, pagination, ponsel jadi daftar */
function DaftarKaryawanView({
  store,
  onCreateClick,
}: {
  store: HrisStore;
  onCreateClick: () => void;
}) {
  const [query, setQuery] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('q') ?? '';
  });
  const [deptFilter, setDeptFilter] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('dept') ?? 'all';
  });
  const [statusFilter, setStatusFilter] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('status') ?? 'all';
  });
  const [sortField, setSortField] = useState<SortField>('fullName');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  // Sync filters to URL query string (DESIGN.md 8)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (query) params.set('q', query);
    else params.delete('q');
    if (deptFilter !== 'all') params.set('dept', deptFilter);
    else params.delete('dept');
    if (statusFilter !== 'all') params.set('status', statusFilter);
    else params.delete('status');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.replaceState(null, '', nextUrl);
  }, [query, deptFilter, statusFilter]);

  const deptMap = useMemo(() => new Map(store.departments.map((d) => [d.id, d.name])), [store.departments]);
  const posMap = useMemo(() => new Map(store.positions.map((p) => [p.id, p.name])), [store.positions]);
  const locMap = useMemo(() => new Map(store.locations.map((l) => [l.id, l.name])), [store.locations]);

  const annualTypeId = useMemo(
    () => store.leaveTypes.find((lt) => lt.name.toLowerCase().includes('tahunan'))?.id,
    [store.leaveTypes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.visibleEmployees
      .filter((e) => {
        if (deptFilter !== 'all' && e.departmentId !== deptFilter) return false;
        if (statusFilter !== 'all' && e.employmentStatus !== statusFilter) return false;
        if (q) {
          const hay = `${e.fullName} ${e.employeeNo} ${e.workEmail} ${posMap.get(e.positionId) ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];
        const cmp = valA.localeCompare(valB, 'id');
        return sortAsc ? cmp : -cmp;
      });
  }, [store.visibleEmployees, deptFilter, statusFilter, query, posMap, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((prev) => !prev);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const activeCount = store.allTenantEmployees.filter((e) => e.employmentStatus !== 'offboarded').length;
  const hasFilters = Boolean(query || deptFilter !== 'all' || statusFilter !== 'all');

  const getAnnualRemaining = (empId: string) => {
    if (!annualTypeId) return '—';
    const bal = store.leaveBalances.find(
      (lb) => lb.employeeId === empId && lb.leaveTypeId === annualTypeId
    );
    return bal ? `${getAvailableLeaveBalance(bal)} hr` : '—';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-title text-[var(--foreground)]">
            {store.isHr ? 'Karyawan' : 'Tim saya'}
          </h1>
          <p className="mt-0.5 type-caption text-[var(--muted-foreground)] tabular-nums">
            {store.isHr
              ? `${activeCount} aktif dari kuota ${store.activeTenant.employeeLimit} karyawan`
              : `${store.visibleEmployees.length} anggota dalam cakupan tim Anda`}
          </p>
        </div>
        {store.isHr && (
          <Button variant="primary" onClick={onCreateClick}>
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Tambah karyawan
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            strokeWidth={1.75}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            aria-hidden="true"
          />
          <label htmlFor="cari-karyawan" className="sr-only">
            Cari nama atau nomor karyawan
          </label>
          <input
            id="cari-karyawan"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama, nomor karyawan, atau jabatan..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <label htmlFor="filter-departemen" className="sr-only">
          Filter departemen
        </label>
        <select
          id="filter-departemen"
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className={SELECT_CLASS}
        >
          <option value="all">Semua departemen</option>
          {store.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <label htmlFor="filter-status" className="sr-only">
          Filter status kerja
        </label>
        <select
          id="filter-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className={SELECT_CLASS}
        >
          <option value="all">Semua status</option>
          <option value="permanent">Tetap</option>
          <option value="contract">Kontrak</option>
          <option value="probation">Percobaan</option>
          <option value="offboarded">Nonaktif</option>
        </select>

        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setQuery('');
              setDeptFilter('all');
              setStatusFilter('all');
              setPage(1);
            }}
          >
            Reset filter
          </Button>
        )}
      </div>

      {/* Data Table (Desktop) & Stacked List (Mobile) wrapped in 4-State Gate */}
      <DataStateGate
        state={store.viewState}
        isEmpty={filtered.length === 0}
        emptyTitle={
          hasFilters
            ? 'Tidak ada karyawan yang sesuai filter.'
            : 'Belum ada karyawan. Tambahkan karyawan pertama.'
        }
        emptyDescription={
          hasFilters
            ? 'Ubah kata kunci pencarian atau reset filter departemen dan status.'
            : 'Data karyawan yang ditambahkan akan menjadi sumber utama untuk kehadiran dan cuti.'
        }
        emptyAction={
          hasFilters ? (
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('');
                setDeptFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset filter
            </Button>
          ) : store.isHr ? (
            <Button variant="primary" onClick={onCreateClick}>
              Tambah karyawan
            </Button>
          ) : undefined
        }
        onRetry={store.triggerReload}
      >
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          {/* Desktop Table (sticky header, 44px rows, text left, numbers right) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-[var(--background)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">
                    <button
                      type="button"
                      onClick={() => handleSort('fullName')}
                      className="inline-flex items-center gap-1 hover:text-[var(--foreground)] cursor-pointer"
                    >
                      Nama & nomor
                      <ArrowUpDown size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">
                    Jabatan & departemen
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">
                    Lokasi
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">
                    <button
                      type="button"
                      onClick={() => handleSort('joinDate')}
                      className="inline-flex items-center gap-1 hover:text-[var(--foreground)] cursor-pointer"
                    >
                      Bergabung
                      <ArrowUpDown size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)] text-right">
                    Sisa cuti
                  </th>
                  <th className="px-4 py-2.5 type-label text-[var(--muted-foreground)]">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {pageItems.map((emp) => (
                  <tr
                    key={emp.id}
                    className="h-[44px] hover:bg-[var(--background)]/70 transition-colors duration-150"
                  >
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => store.setSelectedEmployeeId(emp.id)}
                        className="text-left group cursor-pointer"
                      >
                        <div className="type-body font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] group-hover:underline">
                          {emp.fullName}
                        </div>
                        <div className="type-caption tabular-nums text-[var(--muted-foreground)]">
                          {emp.employeeNo}
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="type-body text-[var(--foreground)]">
                        {posMap.get(emp.positionId) ?? '—'}
                      </div>
                      <div className="type-caption text-[var(--muted-foreground)]">
                        {deptMap.get(emp.departmentId) ?? '—'}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 type-body text-[var(--foreground)]">
                      {locMap.get(emp.locationId) ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-[var(--muted-foreground)]">
                      {formatTanggal(emp.joinDate)}
                    </td>
                    <td className="px-4 py-2.5 type-body tabular-nums text-right text-[var(--foreground)]">
                      {getAnnualRemaining(emp.id)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={employmentStatusToBadge(emp.employmentStatus)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked List (< 768px, zero horizontal scroll) */}
          <ul className="md:hidden divide-y divide-[var(--border)]">
            {pageItems.map((emp) => (
              <li key={emp.id}>
                <button
                  type="button"
                  onClick={() => store.setSelectedEmployeeId(emp.id)}
                  className="w-full px-4 py-3.5 text-left hover:bg-[var(--background)] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="type-body font-semibold text-[var(--foreground)] truncate">
                        {emp.fullName}
                      </p>
                      <p className="type-caption tabular-nums text-[var(--muted-foreground)]">
                        {emp.employeeNo} · {posMap.get(emp.positionId) ?? '—'}
                      </p>
                    </div>
                    <StatusBadge status={employmentStatusToBadge(emp.employmentStatus)} />
                  </div>
                  <p className="mt-1.5 type-caption text-[var(--muted-foreground)] tabular-nums">
                    {deptMap.get(emp.departmentId) ?? '—'} · Sisa cuti {getAnnualRemaining(emp.id)}
                  </p>
                </button>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-3">
            <p className="type-caption tabular-nums text-[var(--muted-foreground)]">
              Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari{' '}
              {filtered.length} karyawan
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </Button>
              <span className="type-caption tabular-nums px-1 text-[var(--foreground)]">
                Hal {safePage}/{totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </div>
      </DataStateGate>
    </div>
  );
}

/** Form Tambah Karyawan (DESIGN.md 7.3: satu kolom, maks 560px, dikelompokkan per topik) */
function TambahKaryawanForm({
  store,
  onCancel,
  onCreated,
}: {
  store: HrisStore;
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const [employeeNo, setEmployeeNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [joinDate, setJoinDate] = useState('2026-12-22');
  const [departmentId, setDepartmentId] = useState(store.departments[0]?.id ?? '');
  const [positionId, setPositionId] = useState(store.positions[0]?.id ?? '');
  const [locationId, setLocationId] = useState(store.locations[0]?.id ?? '');
  const [managerId, setManagerId] = useState('');
  const [shiftId, setShiftId] = useState(store.shifts[0]?.id ?? '');
  const [employmentStatus, setEmploymentStatus] = useState<Exclude<EmploymentStatus, 'offboarded'>>('contract');
  const [contractEndDate, setContractEndDate] = useState('2027-12-22');
  const [error, setError] = useState<string | null>(null);

  const deptPositions = useMemo(
    () => store.positions.filter((p) => p.departmentId === departmentId),
    [store.positions, departmentId]
  );

  useEffect(() => {
    if (deptPositions.length > 0 && !deptPositions.some((p) => p.id === positionId)) {
      setPositionId(deptPositions[0].id);
    }
  }, [deptPositions, positionId]);

  const activeManagers = useMemo(
    () => store.allTenantEmployees.filter((e) => e.employmentStatus !== 'offboarded'),
    [store.allTenantEmployees]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!employeeNo.trim() || !fullName.trim() || !workEmail.trim()) {
      setError('Nomor karyawan, nama lengkap, dan email kerja wajib diisi.');
      return;
    }

    const res = store.addEmployee({
      employeeNo,
      fullName,
      workEmail,
      phone,
      joinDate,
      departmentId,
      positionId,
      locationId,
      managerId: managerId || undefined,
      shiftId,
      employmentStatus,
      contractEndDate: employmentStatus === 'permanent' ? undefined : contractEndDate,
    });

    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan data karyawan.');
      return;
    }
    if (res.employeeId) onCreated(res.employeeId);
  };

  return (
    <div className="max-w-[560px] space-y-5">
      <div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 type-label text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Kembali ke daftar karyawan
        </button>
        <h1 className="mt-2 type-title text-[var(--foreground)]">Tambah karyawan</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]"
      >
        {/* Topik 1: Identitas */}
        <div className="p-5 space-y-4">
          <h2 className="type-section text-[var(--foreground)]">Identitas karyawan</h2>
          <div>
            <label htmlFor="emp-no" className="block type-label text-[var(--foreground)] mb-1">
              Nomor karyawan
            </label>
            <input
              id="emp-no"
              value={employeeNo}
              onChange={(e) => setEmployeeNo(e.target.value)}
              placeholder="Contoh: MBN-2026-049"
              className={`${INPUT_CLASS} tabular-nums`}
              required
            />
          </div>
          <div>
            <label htmlFor="emp-name" className="block type-label text-[var(--foreground)] mb-1">
              Nama lengkap
            </label>
            <input
              id="emp-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Dimas Pratama Putra"
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label htmlFor="emp-email" className="block type-label text-[var(--foreground)] mb-1">
              Email kerja
            </label>
            <input
              id="emp-email"
              type="email"
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
              placeholder="dimas.pratama@majubersama.co.id"
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label htmlFor="emp-phone" className="block type-label text-[var(--foreground)] mb-1">
              Nomor telepon
            </label>
            <input
              id="emp-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812-3456-7890"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        {/* Topik 2: Penempatan & Jadwal */}
        <div className="p-5 space-y-4">
          <h2 className="type-section text-[var(--foreground)]">Penempatan dan jadwal</h2>
          <div>
            <label htmlFor="emp-dept" className="block type-label text-[var(--foreground)] mb-1">
              Departemen
            </label>
            <select
              id="emp-dept"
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
            <label htmlFor="emp-pos" className="block type-label text-[var(--foreground)] mb-1">
              Jabatan
            </label>
            <select
              id="emp-pos"
              value={positionId}
              onChange={(e) => setPositionId(e.target.value)}
              className={`${SELECT_CLASS} w-full`}
            >
              {(deptPositions.length > 0 ? deptPositions : store.positions).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="emp-loc" className="block type-label text-[var(--foreground)] mb-1">
              Lokasi kerja
            </label>
            <select
              id="emp-loc"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className={`${SELECT_CLASS} w-full`}
            >
              {store.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="emp-mgr" className="block type-label text-[var(--foreground)] mb-1">
              Atasan langsung (opsional)
            </label>
            <select
              id="emp-mgr"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              className={`${SELECT_CLASS} w-full`}
            >
              <option value="">Tidak ada (eskalasi ke HR)</option>
              {activeManagers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="emp-shift" className="block type-label text-[var(--foreground)] mb-1">
              Shift kerja
            </label>
            <select
              id="emp-shift"
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
              className={`${SELECT_CLASS} w-full`}
            >
              {store.shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatJam(s.startTime, false)}–{formatJam(s.endTime, false)} WIB)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Topik 3: Status & Kontrak */}
        <div className="p-5 space-y-4">
          <h2 className="type-section text-[var(--foreground)]">Status kerja dan kontrak</h2>
          <div>
            <label htmlFor="emp-join" className="block type-label text-[var(--foreground)] mb-1">
              Tanggal bergabung
            </label>
            <input
              id="emp-join"
              type="date"
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
              required
            />
          </div>
          <div>
            <label htmlFor="emp-status" className="block type-label text-[var(--foreground)] mb-1">
              Status kepegawaian
            </label>
            <select
              id="emp-status"
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value as Exclude<EmploymentStatus, 'offboarded'>)}
              className={`${SELECT_CLASS} w-full`}
            >
              <option value="permanent">Tetap (PKWTT)</option>
              <option value="contract">Kontrak (PKWT)</option>
              <option value="probation">Percobaan</option>
            </select>
          </div>
          {employmentStatus !== 'permanent' && (
            <div>
              <label htmlFor="emp-end" className="block type-label text-[var(--foreground)] mb-1">
                Tanggal berakhir kontrak
              </label>
              <input
                id="emp-end"
                type="date"
                value={contractEndDate}
                onChange={(e) => setContractEndDate(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="type-body font-semibold" style={{ color: 'var(--destructive)' }}>
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary">
              Simpan karyawan
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Batal
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Profil Karyawan (DESIGN.md 7.3 & PRD 7.1: header ringkas + 7 tab) */
function ProfilKaryawanView({
  store,
  employee,
  canGoBack,
  onBack,
}: {
  store: HrisStore;
  employee: Employee;
  canGoBack: boolean;
  onBack?: () => void;
}) {
  const [tab, setTab] = useState<ProfileTab>('ringkasan');
  const [offboardOpen, setOffboardOpen] = useState(false);
  const [offboardReason, setOffboardReason] = useState('');
  const [replacementManagerId, setReplacementManagerId] = useState('');
  const [offboardError, setOffboardError] = useState<string | null>(null);

  const dept = store.departments.find((d) => d.id === employee.departmentId);
  const pos = store.positions.find((p) => p.id === employee.positionId);
  const loc = store.locations.find((l) => l.id === employee.locationId);
  const shift = store.shifts.find((s) => s.id === employee.shiftId);
  const manager = store.allTenantEmployees.find((e) => e.id === employee.managerId);

  const subordinates = store.allTenantEmployees.filter(
    (e) => e.managerId === employee.id && e.employmentStatus !== 'offboarded'
  );
  const candidateManagers = store.allTenantEmployees.filter(
    (e) => e.id !== employee.id && e.employmentStatus !== 'offboarded'
  );

  const empAttendance = store.attendanceRecords.filter((r) => r.employeeId === employee.id);
  const empBalances = store.leaveBalances.filter((lb) => lb.employeeId === employee.id);
  const empLeaves = store.leaveRequests.filter((lr) => lr.employeeId === employee.id);
  const visibleDocuments = employee.documents.filter((d) => store.isHr || d.visibleToEmployee);

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: 'ringkasan', label: 'Ringkasan' },
    { id: 'pekerjaan', label: 'Pekerjaan' },
    ...(store.isHr || employee.id === store.activeUser.employeeId
      ? [
          { id: 'kontrak' as const, label: 'Kontrak' },
          { id: 'dokumen' as const, label: 'Dokumen' },
        ]
      : []),
    { id: 'kehadiran', label: 'Kehadiran' },
    { id: 'cuti', label: 'Cuti' },
    { id: 'histori', label: 'Histori' },
  ];

  const handleOffboard = () => {
    setOffboardError(null);
    if (!offboardReason.trim()) {
      setOffboardError('Isi alasan offboarding terlebih dahulu.');
      return;
    }
    const res = store.offboardEmployee(employee.id, offboardReason.trim(), replacementManagerId || undefined);
    if (!res.ok) {
      setOffboardError(res.error ?? 'Gagal memproses offboarding.');
      return;
    }
    setOffboardOpen(false);
    setOffboardReason('');
  };

  return (
    <div className="space-y-5">
      {canGoBack && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 type-label text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Kembali ke daftar karyawan
        </button>
      )}

      {/* Compact Header (DESIGN.md 7.3) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-title text-[var(--foreground)]">{employee.fullName}</h1>
            <StatusBadge status={employmentStatusToBadge(employee.employmentStatus)} />
          </div>
          <p className="mt-1 type-body text-[var(--muted-foreground)] tabular-nums">
            {employee.employeeNo} · {pos?.name ?? '—'} · {dept?.name ?? '—'}
          </p>
        </div>

        {store.isHr && employee.employmentStatus !== 'offboarded' && employee.id !== store.activeUser.employeeId && (
          <Button variant="destructive" onClick={() => setOffboardOpen(true)}>
            <UserX size={15} strokeWidth={1.75} aria-hidden="true" />
            Proses offboarding
          </Button>
        )}
      </div>

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Bagian profil karyawan"
        className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border)]"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] px-3.5 py-2 text-[14px] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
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

      {/* Tab Content */}
      <div className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] p-5">
        {tab === 'ringkasan' && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Nomor karyawan</dt>
              <dd className="mt-0.5 type-body font-semibold tabular-nums">{employee.employeeNo}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Email kerja</dt>
              <dd className="mt-0.5 type-body">{employee.workEmail}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Nomor telepon</dt>
              <dd className="mt-0.5 type-body tabular-nums">{employee.phone || '—'}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Tanggal bergabung</dt>
              <dd className="mt-0.5 type-body tabular-nums">{formatTanggal(employee.joinDate)}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Lokasi kerja</dt>
              <dd className="mt-0.5 type-body">{loc?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Atasan langsung</dt>
              <dd className="mt-0.5 type-body">{manager?.fullName ?? 'Tidak ada (langsung ke HR)'}</dd>
            </div>
          </dl>
        )}

        {tab === 'pekerjaan' && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Departemen</dt>
              <dd className="mt-0.5 type-body font-semibold">{dept?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Jabatan</dt>
              <dd className="mt-0.5 type-body font-semibold">
                {pos?.name ?? '—'} {pos?.grade ? `(Grade ${pos.grade})` : ''}
              </dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Jadwal shift aktif</dt>
              <dd className="mt-0.5 type-body tabular-nums">
                {shift
                  ? `${shift.name} (${formatJam(shift.startTime, false)}–${formatJam(shift.endTime, false)} WIB)`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="type-caption text-[var(--muted-foreground)]">Alamat lokasi kerja</dt>
              <dd className="mt-0.5 type-body">{loc?.address ?? '—'}</dd>
            </div>
            {subordinates.length > 0 && (
              <div className="sm:col-span-2 pt-2 border-t border-[var(--border)]">
                <dt className="type-caption text-[var(--muted-foreground)]">
                  Bawahan langsung ({subordinates.length})
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 type-body">
                  {subordinates.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => store.setSelectedEmployeeId(s.id)}
                      className="text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      {s.fullName}
                    </button>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        )}

        {tab === 'kontrak' && (
          employee.contracts.length === 0 ? (
            <p className="type-body text-[var(--muted-foreground)]">Belum ada data kontrak tercatat.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {employee.contracts.map((c) => (
                <li key={c.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="type-body font-semibold text-[var(--foreground)]">{c.type}</p>
                    <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                      Mulai {formatTanggal(c.startDate)}
                      {c.endDate ? ` · Berakhir ${formatTanggal(c.endDate)}` : ' · Tidak terbatas'}
                    </p>
                    {c.note && <p className="mt-0.5 type-caption text-[var(--muted-foreground)]">{c.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'dokumen' && (
          visibleDocuments.length === 0 ? (
            <p className="type-body text-[var(--muted-foreground)]">
              Belum ada dokumen yang diunggah untuk karyawan ini.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {visibleDocuments.map((doc) => (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="type-body font-semibold text-[var(--foreground)]">{doc.fileName}</p>
                    <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                      {doc.category} · {doc.fileSizeKb} KB · Diunggah {formatTanggal(doc.uploadedAt)}
                      {!doc.visibleToEmployee ? ' · Privat HR' : ''}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => store.pushToast(`Tautan unduh sementara dibuat untuk ${doc.fileName}`)}
                  >
                    <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                    Unduh
                  </Button>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'kehadiran' && (
          empAttendance.length === 0 ? (
            <p className="type-body text-[var(--muted-foreground)]">Belum ada catatan kehadiran.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {empAttendance.map((rec) => (
                <li key={rec.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="type-label tabular-nums">{formatTanggal(rec.workDate)}</span>
                    <div className="flex items-center gap-3">
                      <span className="type-caption tabular-nums text-[var(--muted-foreground)]">
                        {rec.workedMinutes > 0 ? formatDurasiMenit(rec.workedMinutes) : '—'}
                      </span>
                      <StatusBadge status={rec.status} />
                    </div>
                  </div>
                  <PitaWaktu
                    scheduledStart={rec.scheduledStart}
                    scheduledEnd={rec.scheduledEnd}
                    breakStart={rec.breakStart}
                    breakEnd={rec.breakEnd}
                    checkIn={rec.checkIn}
                    checkOut={rec.checkOut}
                    lateMinutes={rec.lateMinutes}
                    status={rec.status}
                  />
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'cuti' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6 border-b border-[var(--border)] pb-3">
              {empBalances.map((lb) => {
                const lt = store.leaveTypes.find((t) => t.id === lb.leaveTypeId);
                return (
                  <div key={lb.id}>
                    <p className="type-caption text-[var(--muted-foreground)]">{lt?.name ?? 'Cuti'}</p>
                    <p className="type-body font-semibold tabular-nums">
                      {getAvailableLeaveBalance(lb)} hari tersisa{' '}
                      <span className="font-normal text-[var(--muted-foreground)]">
                        ({lb.used} terpakai · {lb.pending} menunggu)
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
            {empLeaves.length === 0 ? (
              <p className="type-body text-[var(--muted-foreground)]">Belum ada pengajuan cuti.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {empLeaves.map((lr) => {
                  const lt = store.leaveTypes.find((t) => t.id === lr.leaveTypeId);
                  return (
                    <li key={lr.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="type-body font-semibold">
                          {lt?.name ?? 'Cuti'} · {lr.workingDays} hari kerja
                        </p>
                        <p className="type-caption text-[var(--muted-foreground)] tabular-nums">
                          {formatRentangTanggal(lr.startDate, lr.endDate)} — {lr.reason}
                        </p>
                      </div>
                      <StatusBadge status={lr.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {tab === 'histori' && (
          <ul className="divide-y divide-[var(--border)]">
            {employee.histories.map((h) => (
              <li key={h.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="type-body font-semibold text-[var(--foreground)]">{h.summary}</p>
                  <p className="type-caption text-[var(--muted-foreground)]">
                    {h.detail} · oleh {h.actorName}
                  </p>
                </div>
                <span className="type-caption tabular-nums text-[var(--muted-foreground)]">
                  {formatTanggal(h.effectiveDate)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Offboarding Confirmation Modal (SRS BR-05 & DESIGN.md 9) */}
      <Modal
        open={offboardOpen}
        onClose={() => setOffboardOpen(false)}
        title={`Nonaktifkan ${employee.fullName}?`}
        description="Akses akun akan dicabut, cuti menunggu dibatalkan, namun seluruh histori kepegawaian tetap tersimpan."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOffboardOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleOffboard}>
              Konfirmasi offboarding
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {subordinates.length > 0 && (
            <div>
              <label htmlFor="offboard-mgr" className="block type-label mb-1">
                Atasan pengganti ({subordinates.length} bawahan langsung)
              </label>
              <select
                id="offboard-mgr"
                value={replacementManagerId}
                onChange={(e) => setReplacementManagerId(e.target.value)}
                className={`${SELECT_CLASS} w-full`}
              >
                <option value="">Pilih atasan pengganti...</option>
                {candidateManagers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="offboard-reason" className="block type-label mb-1">
              Alasan offboarding
            </label>
            <input
              id="offboard-reason"
              value={offboardReason}
              onChange={(e) => setOffboardReason(e.target.value)}
              placeholder="Contoh: Mengundurkan diri efektif 22 Des 2026"
              className={INPUT_CLASS}
            />
          </div>
          {offboardError && (
            <p role="alert" className="type-body" style={{ color: 'var(--destructive)' }}>
              {offboardError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
