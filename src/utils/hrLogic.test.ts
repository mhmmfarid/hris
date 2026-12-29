import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLeaveDecisionToBalances,
  buildCsv,
  calculateAttendanceMetrics,
  calculateAvailableLeave,
  calculateWorkingDays,
  canApproveRequest,
  checkTenantQuota,
  escapeCsvCell,
  hasLeaveOverlap,
  isPeriodLocked,
  tenantScope,
} from './hrLogic';
import {
  INITIAL_ATTENDANCE_PERIODS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVE_BALANCES,
  INITIAL_LEAVES,
  INITIAL_TENANTS,
} from '../data/seedData';

test('AT-08: Shift 09:00 tolerance 10 min marks 09:10 present (0m) and 09:11 late (11m)', () => {
  const onTime = calculateAttendanceMetrics('09:00', 60, 10, '09:10', '18:00');
  assert.equal(onTime.isLate, false);
  assert.equal(onTime.lateMinutes, 0);
  assert.equal(onTime.workedMinutes, 470);

  const late = calculateAttendanceMetrics('09:00', 60, 10, '09:11', '18:11');
  assert.equal(late.isLate, true);
  assert.equal(late.lateMinutes, 11);
  assert.equal(late.workedMinutes, 480);
});

test('AT-09: Overnight shift 22:00-06:00 computes duration across midnight', () => {
  const night = calculateAttendanceMetrics('22:00', 60, 10, '22:05', '06:05');
  assert.equal(night.isLate, false);
  assert.equal(night.workedMinutes, 420); // 8h - 1h break = 7h = 420m
});

test('AT-13: calculateWorkingDays skips weekends and company holidays', () => {
  // 2026-12-25 (Fri holiday) to 2026-12-28 (Mon) -> only Mon counts (1 day)
  assert.equal(calculateWorkingDays('2026-12-25', '2026-12-28', ['2026-12-25']), 1);
  // Without holiday: Fri + Mon = 2 days
  assert.equal(calculateWorkingDays('2026-12-25', '2026-12-28', []), 2);
});

test('BR-04 & FR-010: Leave balance available calculation, overlap, and approval transitions', () => {
  const bal = INITIAL_LEAVE_BALANCES[0]; // entitled 12, used 4, pending 2 => available 6
  assert.equal(calculateAvailableLeave(bal), 6);

  assert.equal(hasLeaveOverlap(INITIAL_LEAVES, 'emp-1', '2027-01-14', '2027-01-16'), true);
  assert.equal(hasLeaveOverlap(INITIAL_LEAVES, 'emp-1', '2027-02-01', '2027-02-02'), false);

  const req = INITIAL_LEAVES.find((l) => l.id === 'lv-103')!;
  const afterApprove = applyLeaveDecisionToBalances(INITIAL_LEAVE_BALANCES, req, 'Disetujui');
  const updatedBal = afterApprove.find((b) => b.id === bal.id)!;
  assert.equal(updatedBal.pending, 0);
  assert.equal(updatedBal.used, 6);
});

test('BR-06: Self-approval is strictly forbidden for all roles', () => {
  assert.equal(canApproveRequest('tenant_admin', 'emp-4', 'emp-4', null).allowed, false);
  assert.equal(canApproveRequest('manager', 'emp-3', 'emp-3', 'emp-4').allowed, false);
  assert.equal(canApproveRequest('manager', 'emp-3', 'emp-1', 'emp-3').allowed, true);
  assert.equal(canApproveRequest('manager', 'emp-3', 'emp-6', 'emp-4').allowed, false);
  assert.equal(canApproveRequest('hr', 'emp-6', 'emp-1', 'emp-3').allowed, true);
});

test('AT-11: isPeriodLocked blocks locked Final attendance periods', () => {
  const tenantPeriods = tenantScope(INITIAL_ATTENDANCE_PERIODS, 'tenant-nusantara');
  assert.equal(isPeriodLocked(tenantPeriods, '2026-11-15'), true);
  assert.equal(isPeriodLocked(tenantPeriods, '2026-12-29'), false);
});

test('AT-16: CSV export escapes formula injection prefixes (= + - @)', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+123'), "'+123");
  assert.equal(escapeCsvCell('-SUM(A1)'), "'-SUM(A1)");
  assert.equal(escapeCsvCell('@admin'), "'@admin");
  const csv = buildCsv(['Nama', 'Departemen'], [['=Evil', 'Engineering']]);
  assert.equal(csv, "Nama,Departemen\r\n'=Evil,Engineering");
});

test('NT-01/NT-03 & AT-19: Tenant isolation & quota check', () => {
  const t1Emps = tenantScope(INITIAL_EMPLOYEES, 'tenant-nusantara');
  const t2Emps = tenantScope(INITIAL_EMPLOYEES, 'tenant-karyamaju');
  assert.ok(t1Emps.every((e) => e.tenantId === 'tenant-nusantara'));
  assert.ok(t2Emps.every((e) => e.tenantId === 'tenant-karyamaju'));
  assert.equal(t1Emps.some((e) => e.id === 'emp-km-1'), false);

  const quota = checkTenantQuota({ ...INITIAL_TENANTS[1], employeeLimit: 3 }, t2Emps);
  assert.equal(quota.used, 3);
  assert.equal(quota.exceeded, true);
});
