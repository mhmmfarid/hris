import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  calculateAttendanceMetrics,
  calculateWorkingDays,
  canDecideRequest,
  canLockAttendancePeriod,
  escapeCsvCell,
  filterByTenant,
  getAvailableLeaveBalance,
  validateLeaveSubmission,
} from './hrisRules';
import { formatJam, formatRentangTanggal, formatRupiah, formatTanggal } from './format';

test('AT-08: shift 09.00 toleransi 10 menit membedakan hadir dan terlambat', () => {
  const shift = {
    startTime: '09:00',
    endTime: '17:00',
    breakMinutes: 60,
    lateToleranceMinutes: 10,
  };

  const onTime = calculateAttendanceMetrics(shift, '09:10', '17:00');
  assert.equal(onTime.status, 'hadir');
  assert.equal(onTime.lateMinutes, 0);
  assert.equal(onTime.workedMinutes, 410);

  const late = calculateAttendanceMetrics(shift, '09:11', '17:05');
  assert.equal(late.status, 'terlambat');
  assert.equal(late.lateMinutes, 11);
  assert.equal(late.workedMinutes, 414);
});

test('AT-09: shift lintas tengah malam 22.00–06.00 menghitung durasi dengan benar', () => {
  const nightShift = {
    startTime: '22:00',
    endTime: '06:00',
    breakMinutes: 60,
    lateToleranceMinutes: 10,
  };

  const res = calculateAttendanceMetrics(nightShift, '22:04', '06:05');
  assert.equal(res.status, 'hadir');
  assert.equal(res.lateMinutes, 0);
  assert.equal(res.workedMinutes, 421); // 8 jam 1 mnt - 60 mnt istirahat
});

test('AT-13: hitung hari kerja Jumat–Senin tanpa akhir pekan dan hari libur', () => {
  // 25 Des 2026 = Jumat (libur Natal), 26 Sab, 27 Min, 28 Sen
  const withoutHoliday = calculateWorkingDays('2026-12-18', '2026-12-21', []);
  assert.equal(withoutHoliday, 2); // Jumat 18 + Senin 21

  const withHoliday = calculateWorkingDays('2026-12-24', '2026-12-28', ['2026-12-25']);
  assert.equal(withHoliday, 2); // Kamis 24 + Senin 28 (Jumat 25 libur)
});

test('AT-12: saldo 2 hari, ajukan 3 hari ditolak dengan pesan lugas DESIGN.md', () => {
  const balance = { entitled: 12, adjustment: 0, used: 9, pending: 1 };
  assert.equal(getAvailableLeaveBalance(balance), 2);

  const res = validateLeaveSubmission({
    startDate: '2026-12-28',
    endDate: '2026-12-30',
    reason: 'Keperluan keluarga',
    holidayDates: [],
    balance,
    existingRequests: [],
  });

  assert.equal(res.valid, false);
  if (!res.valid) {
    assert.equal(res.code, 'INSUFFICIENT_BALANCE');
    assert.equal(res.message, 'Saldo tidak cukup. Sisa 2 hari, diminta 3 hari.');
  }
});

test('FR-010: menolak tanggal cuti tumpang tindih dengan pengajuan aktif', () => {
  const res = validateLeaveSubmission({
    startDate: '2026-12-24',
    endDate: '2026-12-24',
    reason: 'Urusan pribadi',
    holidayDates: [],
    balance: { entitled: 12, adjustment: 0, used: 0, pending: 0 },
    existingRequests: [
      { startDate: '2026-12-23', endDate: '2026-12-25', status: 'menunggu' },
    ],
  });
  assert.equal(res.valid, false);
  if (!res.valid) {
    assert.equal(res.code, 'LEAVE_OVERLAP');
  }
});

test('BR-06: self-approval dilarang untuk semua role termasuk HR dan Tenant Admin', () => {
  const selfDecision = canDecideRequest({
    actorRoles: ['tenant_admin', 'hr'],
    actorEmployeeId: 'emp-1',
    requesterEmployeeId: 'emp-1',
  });
  assert.equal(selfDecision.allowed, false);

  const managerForSubordinate = canDecideRequest({
    actorRoles: ['manager'],
    actorEmployeeId: 'emp-mgr',
    requesterEmployeeId: 'emp-staff',
    requesterManagerId: 'emp-mgr',
  });
  assert.equal(managerForSubordinate.allowed, true);

  const managerOutsideTeam = canDecideRequest({
    actorRoles: ['manager'],
    actorEmployeeId: 'emp-mgr',
    requesterEmployeeId: 'emp-other',
    requesterManagerId: 'emp-mgr-2',
  });
  assert.equal(managerOutsideTeam.allowed, false);
});

test('FR-009: periode tidak bisa dikunci jika masih ada koreksi menunggu', () => {
  assert.equal(canLockAttendancePeriod(2).allowed, false);
  assert.equal(canLockAttendancePeriod(0).allowed, true);
});

test('AT-16: sel CSV diawali = + - @ di-escape untuk cegah CSV injection', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(escapeCsvCell('+6281234'), "'+6281234");
  assert.equal(escapeCsvCell('@evil'), "'@evil");
  assert.equal(escapeCsvCell('Sari, Wulandari'), '"Sari, Wulandari"');

  const csv = buildCsvContent(['Nama', 'Catatan'], [['=CMD()', 'Normal']]);
  assert.equal(csv, "Nama,Catatan\r\n'=CMD(),Normal");
});

test('NT-03: isolasi tenant hanya mengembalikan data milik tenant aktif', () => {
  const rows = [
    { id: '1', tenantId: 'tenant-a' },
    { id: '2', tenantId: 'tenant-b' },
    { id: '3', tenantId: 'tenant-a' },
  ];
  const scoped = filterByTenant(rows, 'tenant-a');
  assert.deepEqual(
    scoped.map((r) => r.id),
    ['1', '3']
  );
});

test('Format Indonesia sesuai DESIGN.md bagian 4', () => {
  assert.equal(formatTanggal('2026-12-22'), '22 Des 2026');
  assert.equal(formatRentangTanggal('2026-12-24', '2026-12-26'), '24–26 Des 2026');
  assert.equal(formatJam('09:00'), '09.00 WIB');
  assert.equal(formatRupiah(499000), 'Rp499.000');
});
