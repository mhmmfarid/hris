import { useState, type FormEvent } from 'react';
import { Check, Clock, MapPin, Search, X } from 'lucide-react';
import type {
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceStatus,
  Employee,
  PortalRole,
} from '../../types/hr';
import { validateAttendanceCorrection } from '../../utils/hrLogic';

interface AttendanceDetailViewProps {
  portalRole: PortalRole;
  currentEmployee: Employee;
  records: AttendanceRecord[];
  corrections: AttendanceCorrection[];
  initialSelectedId: string | null;
  onSubmitCorrection: (payload: {
    attendanceId: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
  }) => void;
  onApproveCorrection: (correctionId: string, note?: string) => void;
  onRejectCorrection: (correctionId: string, note?: string) => void;
}

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  'Tepat Waktu': 'text-emerald-700 font-semibold',
  Terkoreksi: 'text-blue-700 font-semibold',
  Terlambat: 'text-amber-700 font-semibold',
  'Perlu Koreksi': 'text-amber-700 font-semibold',
  'Tidak Lengkap': 'text-red-700 font-semibold',
};

export function AttendanceDetailView({
  portalRole,
  currentEmployee,
  records,
  corrections,
  initialSelectedId,
  onSubmitCorrection,
  onApproveCorrection,
  onRejectCorrection,
}: AttendanceDetailViewProps) {
  const scopedRecords =
    portalRole === 'hr'
      ? records
      : records.filter((r) => r.employeeId === currentEmployee.id);

  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'Semua'>('Semua');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId && scopedRecords.some((r) => r.id === initialSelectedId)
      ? initialSelectedId
      : scopedRecords[0]?.id || ''
  );

  // Correction submission form state
  const [requestedIn, setRequestedIn] = useState('08:55');
  const [requestedOut, setRequestedOut] = useState('18:00');
  const [reason, setReason] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [hrNote, setHrNote] = useState('');

  const filteredRecords = scopedRecords.filter((rec) => {
    const matchesStatus = statusFilter === 'Semua' || rec.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      rec.employeeName.toLowerCase().includes(q) ||
      rec.date.includes(q) ||
      rec.location.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const selectedRecord =
    filteredRecords.find((r) => r.id === selectedId) || filteredRecords[0] || null;

  const activeCorrection = selectedRecord
    ? corrections.find(
        (c) => c.attendanceId === selectedRecord.id && c.status === 'Menunggu'
      ) || corrections.find((c) => c.attendanceId === selectedRecord.id)
    : undefined;

  const handleSelectRecord = (rec: AttendanceRecord) => {
    setSelectedId(rec.id);
    setRequestedIn(rec.checkIn || rec.shiftStart);
    setRequestedOut(rec.checkOut || rec.shiftEnd);
    setReason('');
    setFormErrors({});
    setHrNote('');
  };

  const handleCorrectionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    const check = validateAttendanceCorrection(requestedIn, requestedOut, reason);
    if (!check.valid) {
      setFormErrors(check.errors);
      return;
    }
    setFormErrors({});
    onSubmitCorrection({
      attendanceId: selectedRecord.id,
      requestedCheckIn: requestedIn,
      requestedCheckOut: requestedOut,
      reason: reason.trim(),
    });
    setReason('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Detail & Koreksi Absensi</h1>
        <p className="text-sm text-slate-600 mt-1">
          Periksa catatan jam masuk-pulang harian, ajukan koreksi presensi, dan proses persetujuan HR.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter status absensi"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full self-start"
        >
          {(
            ['Semua', 'Perlu Koreksi', 'Tidak Lengkap', 'Terlambat', 'Tepat Waktu', 'Terkoreksi'] as const
          ).map((status) => (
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

        <div className="relative w-full lg:w-64">
          <label htmlFor="att-search" className="sr-only">
            Cari log absensi
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="att-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari karyawan atau tanggal..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 outline-none"
          />
        </div>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Daftar Log Absensi</span>
            <span className="font-mono tabular-nums">{filteredRecords.length} catatan</span>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada catatan absensi pada filter ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredRecords.map((rec) => {
                const isSelected = selectedRecord?.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => handleSelectRecord(rec)}
                    className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {rec.employeeName}
                      </p>
                      <span className={`text-xs whitespace-nowrap ${STATUS_STYLE[rec.status]}`}>
                        {rec.status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        {rec.date} · {rec.department}
                      </span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {rec.checkIn || '—'} – {rec.checkOut || '—'} ({rec.workDuration})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Detail & Correction Panel */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!selectedRecord ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Pilih salah satu baris log absensi di sebelah kiri untuk melihat detailnya.
            </div>
          ) : (
            <>
              <div className="pb-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedRecord.employeeName}</h2>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {selectedRecord.date} · {selectedRecord.department} · Shift{' '}
                    {selectedRecord.shiftStart} – {selectedRecord.shiftEnd}
                  </p>
                </div>
                <span className={`text-xs ${STATUS_STYLE[selectedRecord.status]}`}>
                  {selectedRecord.status}
                </span>
              </div>

              {/* Recorded Timestamps */}
              <div className="grid grid-cols-3 gap-4 py-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Jam Masuk Tercatat</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {selectedRecord.checkIn || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jam Pulang Tercatat</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {selectedRecord.checkOut || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Durasi Kerja</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {selectedRecord.workDuration}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Lokasi presensi: {selectedRecord.location}</span>
                </p>
                {selectedRecord.note && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Catatan sistem: {selectedRecord.note}</span>
                  </p>
                )}
              </div>

              {/* Active Correction Review Block (if correction exists) */}
              {activeCorrection && (
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Pengajuan Koreksi Absensi</h3>
                    <span
                      className={`text-xs font-semibold ${
                        activeCorrection.status === 'Menunggu'
                          ? 'text-amber-700'
                          : activeCorrection.status === 'Disetujui'
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {activeCorrection.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-slate-500">Jam Tercatat Sebelumnya</p>
                      <p className="font-mono font-medium text-slate-700 mt-1 tabular-nums">
                        {activeCorrection.originalCheckIn || '—'} –{' '}
                        {activeCorrection.originalCheckOut || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Usulan Jam Koreksi</p>
                      <p className="font-mono font-semibold text-blue-700 mt-1 tabular-nums">
                        {activeCorrection.requestedCheckIn} – {activeCorrection.requestedCheckOut}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-medium text-slate-900">Alasan:</span> {activeCorrection.reason}
                  </p>

                  {activeCorrection.reviewerNote && (
                    <p className="text-xs text-slate-500">
                      Catatan HR: {activeCorrection.reviewerNote}
                    </p>
                  )}

                  {portalRole === 'hr' && activeCorrection.status === 'Menunggu' && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <input
                        type="text"
                        aria-label="Catatan keputusan koreksi HR"
                        value={hrNote}
                        onChange={(e) => setHrNote(e.target.value)}
                        placeholder="Catatan keputusan HR (opsional)..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApproveCorrection(activeCorrection.id, hrNote)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Setujui Koreksi
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectCorrection(activeCorrection.id, hrNote)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Tolak Koreksi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Submit New Correction Form (when no pending correction exists) */}
              {(!activeCorrection || activeCorrection.status !== 'Menunggu') && (
                <form
                  onSubmit={handleCorrectionSubmit}
                  noValidate
                  className="pt-4 border-t border-slate-200 space-y-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Ajukan Koreksi Jam Kerja</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Perbarui jam masuk/pulang jika lupa melakukan presensi atau sedang dinas luar.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cor-in" className="block text-xs font-medium text-slate-700 mb-1">
                        Jam Masuk Seharusnya
                      </label>
                      <input
                        id="cor-in"
                        type="time"
                        value={requestedIn}
                        onChange={(e) => setRequestedIn(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                      />
                      {formErrors.requestedCheckIn && (
                        <p className="text-xs text-red-700 mt-1">{formErrors.requestedCheckIn}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="cor-out" className="block text-xs font-medium text-slate-700 mb-1">
                        Jam Pulang Seharusnya
                      </label>
                      <input
                        id="cor-out"
                        type="time"
                        value={requestedOut}
                        onChange={(e) => setRequestedOut(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                      />
                      {formErrors.requestedCheckOut && (
                        <p className="text-xs text-red-700 mt-1">{formErrors.requestedCheckOut}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cor-reason" className="block text-xs font-medium text-slate-700 mb-1">
                      Alasan Koreksi
                    </label>
                    <textarea
                      id="cor-reason"
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Contoh: Lupa check-out karena rapat luar kantor bersama klien."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                    />
                    {formErrors.reason && (
                      <p className="text-xs text-red-700 mt-1">{formErrors.reason}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                  >
                    Kirim Pengajuan Koreksi
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
