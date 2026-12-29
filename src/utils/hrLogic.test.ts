import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAttendanceCorrectionDecision,
  applyLeaveDecision,
  buildWorkspaceUrl,
  calculateWorkDuration,
  calculateWorkingDays,
  computeHrMetrics,
  filterEmployees,
  generateTempPassword,
  slugifySubdomain,
  validateAttendanceCorrection,
  validateLeaveRequest,
  validateLoginCredentials,
  validateRegistrationForm,
} from './hrLogic';
import type {
  AttendanceCorrection,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  WorkspaceAccount,
} from '../types/hr';

const sampleAccount: WorkspaceAccount = {
  companyName: 'PT Sinergi Karya',
  subdomain: 'sinergi-karya',
  workspaceUrl: 'https://sinergi-karya.lokahr.id',
  adminName: 'Rina Kusuma',
  adminEmail: 'rina.kusuma@gmail.com',
  companySize: '51–200 karyawan',
  industry: 'Teknologi & SaaS',
  username: 'rina.kusuma@gmail.com',
  tempPassword: generateTempPassword('sinergi-karya'),
  verificationCode: '482910',
  isActivated: true,
  activatedAt: '2026-12-28 09:05 WIB',
  registeredAt: '2026-12-28 09:00 WIB',
};

test('slugifySubdomain and buildWorkspaceUrl sanitize company names cleanly', () => {
  assert.equal(slugifySubdomain('PT Nusantara Digital!'), 'pt-nusantara-digital');
  assert.equal(buildWorkspaceUrl('Sinergi Karya'), 'https://sinergi-karya.lokahr.id');
});

test('validateRegistrationForm rejects invalid inputs and accepts valid data', () => {
  const invalid = validateRegistrationForm({
    companyName: 'PT',
    subdomain: 'a',
    adminName: 'Ri',
    adminEmail: 'bukan-email',
    companySize: '1–50 karyawan',
    industry: 'Teknologi',
    acceptedTerms: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.companyName);
  assert.ok(invalid.errors.adminEmail);
  assert.ok(invalid.errors.acceptedTerms);

  const valid = validateRegistrationForm({
    companyName: 'PT Sinergi Karya',
    subdomain: 'sinergi-karya',
    adminName: 'Rina Kusuma',
    adminEmail: 'rina.kusuma@gmail.com',
    companySize: '51–200 karyawan',
    industry: 'Teknologi',
    acceptedTerms: true,
  });
  assert.equal(valid.valid, true);
});

test('validateLoginCredentials checks generated workspace credentials accurately', () => {
  assert.equal(
    validateLoginCredentials('rina.kusuma@gmail.com', sampleAccount.tempPassword, sampleAccount, 'hr').valid,
    true
  );
  assert.equal(
    validateLoginCredentials('rina.kusuma@gmail.com', 'salah123', sampleAccount, 'hr').valid,
    false
  );
});

test('calculateWorkingDays skips weekends and validates leave quota', () => {
  // 2026-12-28 is Monday, 2027-01-01 is Friday -> 5 working days
  assert.equal(calculateWorkingDays('2026-12-28', '2027-01-01'), 5);
  // 2026-12-25 (Fri) to 2026-12-28 (Mon) -> 2 working days (skips Sat/Sun)
  assert.equal(calculateWorkingDays('2026-12-25', '2026-12-28'), 2);
  // End before start -> 0
  assert.equal(calculateWorkingDays('2026-12-30', '2026-12-28'), 0);

  const exceeds = validateLeaveRequest({
    type: 'Cuti Tahunan',
    startDate: '2026-12-28',
    endDate: '2027-01-01',
    reason: 'Keperluan keluarga di luar kota',
    delegateName: 'Nadia Putri',
    remainingAnnualLeave: 3,
  });
  assert.equal(exceeds.valid, false);
});

test('applyLeaveDecision approves leave and deducts annual quota', () => {
  const employees: Employee[] = [
    {
      id: 'emp-1',
      nip: 'LHR-001',
      name: 'Rizky Pratama',
      email: 'rizky@nusantara.id',
      roleTitle: 'Senior Engineer',
      department: 'Engineering',
      status: 'Aktif',
      shift: '09:00 – 18:00',
      location: 'Jakarta Selatan',
      joinDate: '2023-04-10',
      annualLeaveQuota: 12,
      annualLeaveUsed: 4,
      sickLeaveUsed: 1,
    },
  ];
  const leaves: LeaveRequest[] = [
    {
      id: 'lv-1',
      employeeId: 'emp-1',
      employeeName: 'Rizky Pratama',
      department: 'Engineering',
      type: 'Cuti Tahunan',
      startDate: '2027-01-05',
      endDate: '2027-01-06',
      days: 2,
      reason: 'Acara keluarga',
      delegateName: 'Nadia Putri',
      status: 'Menunggu',
      submittedAt: '2026-12-28 08:15',
    },
  ];

  const updated = applyLeaveDecision(leaves, employees, 'lv-1', 'Disetujui', 'Selamat berlibur');
  assert.equal(updated.leaves[0].status, 'Disetujui');
  assert.equal(updated.employees[0].annualLeaveUsed, 6);
});

test('calculateWorkDuration and applyAttendanceCorrectionDecision update log accurately', () => {
  assert.equal(calculateWorkDuration('08:50', '17:50'), '9j 00m');
  assert.equal(calculateWorkDuration('18:00', '09:00'), '—');

  const validCorrection = validateAttendanceCorrection('08:55', '17:45', 'Lupa tap pulang karena rapat klien');
  assert.equal(validCorrection.valid, true);

  const records: AttendanceRecord[] = [
    {
      id: 'att-1',
      employeeId: 'emp-1',
      employeeName: 'Rizky Pratama',
      department: 'Engineering',
      date: '2026-12-28',
      shiftStart: '09:00',
      shiftEnd: '18:00',
      checkIn: '09:05',
      checkOut: null,
      workDuration: '—',
      location: 'Kantor Pusat',
      status: 'Perlu Koreksi',
    },
  ];
  const corrections: AttendanceCorrection[] = [
    {
      id: 'cor-1',
      attendanceId: 'att-1',
      employeeId: 'emp-1',
      employeeName: 'Rizky Pratama',
      date: '2026-12-28',
      originalCheckIn: '09:05',
      originalCheckOut: null,
      requestedCheckIn: '08:55',
      requestedCheckOut: '18:05',
      reason: 'Lupa check-out setelah lembur rilis',
      status: 'Menunggu',
      submittedAt: '2026-12-28 19:10',
    },
  ];

  const res = applyAttendanceCorrectionDecision(records, corrections, 'cor-1', 'Disetujui');
  assert.equal(res.corrections[0].status, 'Disetujui');
  assert.equal(res.records[0].checkIn, '08:55');
  assert.equal(res.records[0].checkOut, '18:05');
  assert.equal(res.records[0].workDuration, '9j 10m');
  assert.equal(res.records[0].status, 'Terkoreksi');
});

test('filterEmployees and computeHrMetrics return accurate counts', () => {
  const employees: Employee[] = [
    {
      id: '1',
      nip: 'LHR-101',
      name: 'Nadia Putri',
      email: 'nadia@test.id',
      roleTitle: 'Product Designer',
      department: 'Produk',
      status: 'Aktif',
      shift: '09:00 – 18:00',
      location: 'Jakarta',
      joinDate: '2024-01-10',
      annualLeaveQuota: 12,
      annualLeaveUsed: 2,
      sickLeaveUsed: 0,
    },
    {
      id: '2',
      nip: 'LHR-102',
      name: 'Budi Santoso',
      email: 'budi@test.id',
      roleTitle: 'Ops Manager',
      department: 'Operasional',
      status: 'Cuti',
      shift: '08:30 – 17:30',
      location: 'Bandung',
      joinDate: '2022-08-01',
      annualLeaveQuota: 12,
      annualLeaveUsed: 5,
      sickLeaveUsed: 1,
    },
  ];
  assert.equal(filterEmployees(employees, 'nadia', 'Semua', 'Semua').length, 1);
  assert.equal(filterEmployees(employees, '', 'Operasional', 'Cuti').length, 1);

  const metrics = computeHrMetrics(employees, [], [], []);
  assert.equal(metrics.totalEmployees, 2);
  assert.equal(metrics.activeEmployees, 2);
  assert.equal(metrics.pendingLeaves, 0);
});
