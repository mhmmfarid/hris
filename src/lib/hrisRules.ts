import type {
  AttendanceStatus,
  EmploymentStatus,
  LeaveBalance,
  LeaveRequest,
  RoleCode,
  ShiftSchedule,
  StatusKind,
} from '../types/hris';
import { parseIsoDate } from './format';

/** Convert "HH:mm" to minutes since 00:00 */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Convert minutes since 00:00 (wrapping > 1440) to "HH:mm" */
export function minutesToTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Returns true when shift crosses midnight (e.g., 22:00–06:00 per SRS FR-007 / AT-09) */
export function isOvernightShift(startTime: string, endTime: string): boolean {
  return timeToMinutes(endTime) < timeToMinutes(startTime);
}

/** Normalize a timestamp on a shift axis (adds 1440 for overnight post-midnight times) */
export function normalizeToShiftTimeline(
  hhmm: string,
  shiftStartTime: string,
  overnight: boolean
): number {
  const mins = timeToMinutes(hhmm);
  if (!overnight) return mins;
  const startMins = timeToMinutes(shiftStartTime);
  // Times significantly earlier than shift start belong to next calendar day (e.g., 06:05 on a 22:00 shift)
  if (mins < startMins - 180) {
    return mins + 1440;
  }
  return mins;
}

/**
 * Calculate attendance status, lateness, and worked minutes per SRS FR-008 & AT-08 / AT-09.
 * - If checkIn > start + tolerance => lateMinutes = checkIn - start; else 0.
 * - workedMinutes = max(0, checkOut - checkIn - breakMinutes)
 */
export function calculateAttendanceMetrics(
  shift: Pick<ShiftSchedule, 'startTime' | 'endTime' | 'breakMinutes' | 'lateToleranceMinutes'>,
  checkIn?: string,
  checkOut?: string
): {
  lateMinutes: number;
  workedMinutes: number;
  status: AttendanceStatus;
} {
  if (!checkIn) {
    return { lateMinutes: 0, workedMinutes: 0, status: 'alpa' };
  }

  const overnight = isOvernightShift(shift.startTime, shift.endTime);
  const startMin = timeToMinutes(shift.startTime);
  const checkInMin = normalizeToShiftTimeline(checkIn, shift.startTime, overnight);

  const lateMinutes =
    checkInMin > startMin + shift.lateToleranceMinutes
      ? checkInMin - startMin
      : 0;

  if (!checkOut) {
    return {
      lateMinutes,
      workedMinutes: 0,
      status: lateMinutes > 0 ? 'terlambat' : 'tidak_lengkap',
    };
  }

  const checkOutMin = normalizeToShiftTimeline(checkOut, shift.startTime, overnight);
  const rawWorked = checkOutMin - checkInMin;
  // Only deduct break if employee worked at least 4 hours (240 minutes)
  const deductedBreak = rawWorked >= 240 ? shift.breakMinutes : 0;
  const workedMinutes = Math.max(0, rawWorked - deductedBreak);

  return {
    lateMinutes,
    workedMinutes,
    status: lateMinutes > 0 ? 'terlambat' : 'hadir',
  };
}

/**
 * Calculate working days between startDate and endDate inclusive,
 * excluding non-working days (default Mon–Fri = [1,2,3,4,5]) and tenant holidays (SRS FR-010 / AT-13).
 */
export function calculateWorkingDays(
  startDateIso: string,
  endDateIso: string,
  holidayDates: string[],
  workingDaysOfWeek: number[] = [1, 2, 3, 4, 5]
): number {
  if (!startDateIso || !endDateIso) return 0;
  const start = parseIsoDate(startDateIso);
  const end = parseIsoDate(endDateIso);
  if (end < start) return 0;

  const holidaySet = new Set(holidayDates);
  let count = 0;
  const cursor = new Date(start.getTime());

  while (cursor <= end) {
    // JS getDay(): 0=Sun..6=Sat -> ISO day 1=Mon..7=Sun
    const jsDay = cursor.getDay();
    const isoDay = jsDay === 0 ? 7 : jsDay;
    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;

    if (workingDaysOfWeek.includes(isoDay) && !holidaySet.has(key)) {
      count += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

/** Available leave balance per SRS FR-010: entitled + adjustment - used - pending */
export function getAvailableLeaveBalance(balance: Pick<LeaveBalance, 'entitled' | 'adjustment' | 'used' | 'pending'>): number {
  return Math.max(0, balance.entitled + balance.adjustment - balance.used - balance.pending);
}

/** Validate leave request against balance, cross-year split, working days, and overlaps (SRS FR-010 / AT-12) */
export function validateLeaveSubmission(params: {
  startDate: string;
  endDate: string;
  reason: string;
  holidayDates: string[];
  balance: Pick<LeaveBalance, 'entitled' | 'adjustment' | 'used' | 'pending'>;
  existingRequests: Pick<LeaveRequest, 'startDate' | 'endDate' | 'status'>[];
}): { valid: true; workingDays: number } | { valid: false; code: string; message: string } {
  const { startDate, endDate, reason, holidayDates, balance, existingRequests } = params;

  if (!startDate || !endDate) {
    return { valid: false, code: 'REQUIRED_DATES', message: 'Pilih tanggal mulai dan selesai cuti.' };
  }
  if (endDate < startDate) {
    return {
      valid: false,
      code: 'INVALID_RANGE',
      message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
    };
  }
  if (startDate.slice(0, 4) !== endDate.slice(0, 4)) {
    return {
      valid: false,
      code: 'CROSS_YEAR',
      message: 'Cuti lintas tahun harus diajukan terpisah untuk tiap tahun kalender.',
    };
  }
  if (!reason.trim()) {
    return { valid: false, code: 'REQUIRED_REASON', message: 'Isi alasan pengajuan cuti.' };
  }

  const workingDays = calculateWorkingDays(startDate, endDate, holidayDates);
  if (workingDays <= 0) {
    return {
      valid: false,
      code: 'ZERO_WORKING_DAYS',
      message: 'Rentang tanggal tidak mengandung hari kerja aktif.',
    };
  }

  const available = getAvailableLeaveBalance(balance);
  if (workingDays > available) {
    return {
      valid: false,
      code: 'INSUFFICIENT_BALANCE',
      message: `Saldo tidak cukup. Sisa ${available} hari, diminta ${workingDays} hari.`,
    };
  }

  const overlaps = existingRequests.some(
    (req) =>
      (req.status === 'menunggu' || req.status === 'disetujui') &&
      req.startDate <= endDate &&
      req.endDate >= startDate
  );
  if (overlaps) {
    return {
      valid: false,
      code: 'LEAVE_OVERLAP',
      message: 'Tanggal cuti bertumpang tindih dengan pengajuan lain yang masih menunggu atau disetujui.',
    };
  }

  return { valid: true, workingDays };
}

/** Check if an attendance period can be locked (SRS FR-009: blocked if pending corrections exist) */
export function canLockAttendancePeriod(pendingCorrectionsCount: number): {
  allowed: boolean;
  message?: string;
} {
  if (pendingCorrectionsCount > 0) {
    return {
      allowed: false,
      message: `Masih ada ${pendingCorrectionsCount} koreksi kehadiran yang menunggu keputusan pada periode ini.`,
    };
  }
  return { allowed: true };
}

/** Prevent self-approval for all roles (SRS BR-06) */
export function canDecideRequest(params: {
  actorRoles: RoleCode[];
  actorEmployeeId?: string;
  requesterEmployeeId: string;
  requesterManagerId?: string;
}): { allowed: boolean; reason?: string } {
  const { actorRoles, actorEmployeeId, requesterEmployeeId, requesterManagerId } = params;
  if (actorEmployeeId && actorEmployeeId === requesterEmployeeId) {
    return {
      allowed: false,
      reason: 'Pengajuan milik sendiri tidak dapat diputuskan oleh pemohon.',
    };
  }
  if (actorRoles.includes('tenant_admin') || actorRoles.includes('hr')) {
    return { allowed: true };
  }
  if (actorRoles.includes('manager') && actorEmployeeId && requesterManagerId === actorEmployeeId) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Anda tidak memiliki kewenangan untuk memutuskan pengajuan ini.',
  };
}

/** Escape CSV formula injection characters (=, +, -, @) per SRS FR-012 & AT-16 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function buildCsvContent(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

/** Filter any tenant-scoped array strictly by active tenantId (SRS NFR-03 / BR-07) */
export function filterByTenant<T extends { tenantId: string }>(items: T[], tenantId: string): T[] {
  return items.filter((item) => item.tenantId === tenantId);
}

/** Map internal EmploymentStatus to StatusBadge StatusKind */
export function employmentStatusToBadge(status: EmploymentStatus): StatusKind {
  switch (status) {
    case 'permanent':
      return 'tetap';
    case 'contract':
      return 'kontrak';
    case 'probation':
      return 'percobaan';
    case 'offboarded':
      return 'nonaktif';
  }
}

export function employmentStatusLabel(status: EmploymentStatus): string {
  switch (status) {
    case 'permanent':
      return 'Tetap';
    case 'contract':
      return 'Kontrak';
    case 'probation':
      return 'Percobaan';
    case 'offboarded':
      return 'Nonaktif';
  }
}
