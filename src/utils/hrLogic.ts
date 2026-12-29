import type {
  ApprovalStatus,
  AttendanceCorrection,
  AttendancePeriod,
  AttendanceRecord,
  Employee,
  EmploymentStatus,
  LeaveBalance,
  LeaveRequest,
  Tenant,
  UserRole,
} from '../types/hr';

export function tenantScope<T extends { tenantId: string }>(items: T[], tenantId: string): T[] {
  return items.filter((item) => item.tenantId === tenantId);
}

export function slugifySubdomain(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

export function buildWorkspaceUrl(subdomain: string): string {
  const clean = slugifySubdomain(subdomain) || 'perusahaan';
  return `https://${clean}.lokahr.id`;
}

export function generateTempPassword(subdomain: string): string {
  const clean = slugifySubdomain(subdomain).replace(/-/g, '') || 'loka';
  const prefix = clean.slice(0, 4).toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 9000;
  }
  const digits = String(1000 + hash).slice(0, 4);
  return `Loka#${prefix}${digits}`;
}

export function generateVerificationCode(email: string): string {
  let sum = 137;
  for (let i = 0; i < email.length; i++) {
    sum = (sum * 17 + email.charCodeAt(i)) % 900000;
  }
  return String(100000 + sum).slice(0, 6);
}

export interface RegistrationInput {
  companyName: string;
  subdomain: string;
  adminName: string;
  adminEmail: string;
  companySize: string;
  industry: string;
  acceptedTerms: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateRegistrationForm(input: RegistrationInput): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.companyName.trim() || input.companyName.trim().length < 3) {
    errors.companyName = 'Nama perusahaan minimal 3 karakter.';
  }
  const slug = slugifySubdomain(input.subdomain);
  if (!slug || slug.length < 3) {
    errors.subdomain = 'URL ruang kerja minimal 3 karakter huruf atau angka.';
  }
  if (!input.adminName.trim() || input.adminName.trim().length < 3) {
    errors.adminName = 'Nama lengkap admin HR wajib diisi.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(input.adminEmail.trim())) {
    errors.adminEmail = 'Masukkan alamat email yang valid.';
  }
  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'Anda perlu menyetujui syarat layanan LokaHR.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function calculateAttendanceMetrics(
  shiftStart: string,
  breakMinutes: number,
  lateToleranceMinutes: number,
  checkIn: string | null,
  checkOut: string | null
): { lateMinutes: number; workedMinutes: number; isLate: boolean } {
  if (!checkIn) {
    return { lateMinutes: 0, workedMinutes: 0, isLate: false };
  }
  const startM = parseTimeToMinutes(shiftStart);
  const inM = parseTimeToMinutes(checkIn);
  let lateMinutes = 0;
  if (startM >= 0 && inM >= 0) {
    const diff = inM - startM;
    if (diff > lateToleranceMinutes) {
      lateMinutes = diff;
    }
  }
  let workedMinutes = 0;
  if (checkOut) {
    let outM = parseTimeToMinutes(checkOut);
    if (outM >= 0 && inM >= 0) {
      // Handle overnight shift (AT-09)
      if (outM < inM) {
        outM += 24 * 60;
      }
      workedMinutes = Math.max(0, outM - inM - breakMinutes);
    }
  }
  return { lateMinutes, workedMinutes, isLate: lateMinutes > 0 };
}

export function formatMinutes(totalMinutes: number): string {
  if (!totalMinutes || totalMinutes <= 0) return '—';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}j ${String(m).padStart(2, '0')}m`;
}

export function calculateWorkingDays(
  startDate: string,
  endDate: string,
  holidayDates: string[] = []
): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  const holidaySet = new Set(holidayDates);
  let count = 0;
  const current = new Date(start);
  while (current <= end) {
    const day = current.getDay();
    const iso = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(
      current.getDate()
    ).padStart(2, '0')}`;
    if (day !== 0 && day !== 6 && !holidaySet.has(iso)) {
      count += 1;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export function calculateAvailableLeave(balance: LeaveBalance): number {
  return Math.max(0, balance.entitled + balance.adjustment - balance.used - balance.pending);
}

export function hasLeaveOverlap(
  leaves: LeaveRequest[],
  employeeId: string,
  startDate: string,
  endDate: string
): boolean {
  return leaves.some(
    (l) =>
      l.employeeId === employeeId &&
      (l.status === 'Menunggu' || l.status === 'Disetujui') &&
      l.startDate <= endDate &&
      l.endDate >= startDate
  );
}

export function canApproveRequest(
  actorRole: UserRole,
  actorEmployeeId: string | null,
  requesterId: string,
  requesterManagerId: string | null
): { allowed: boolean; reason?: string } {
  // BR-06: Self-approval dilarang untuk semua role
  if (actorEmployeeId && actorEmployeeId === requesterId) {
    return { allowed: false, reason: 'Self-approval tidak diperbolehkan (BR-06).' };
  }
  if (actorRole === 'tenant_admin' || actorRole === 'hr') {
    return { allowed: true };
  }
  if (actorRole === 'manager') {
    if (actorEmployeeId && requesterManagerId === actorEmployeeId) {
      return { allowed: true };
    }
    return { allowed: false, reason: 'Manager hanya dapat memutuskan pengajuan bawahan langsung.' };
  }
  return { allowed: false, reason: 'Role Anda tidak memiliki kewenangan persetujuan.' };
}

export function isPeriodLocked(periods: AttendancePeriod[], workDate: string): boolean {
  return periods.some(
    (p) => p.status === 'Final' && workDate >= p.startDate && workDate <= p.endDate
  );
}

export function checkTenantQuota(tenant: Tenant, tenantEmployees: Employee[]): {
  used: number;
  limit: number;
  exceeded: boolean;
} {
  const used = tenantEmployees.filter((e) => e.employmentStatus !== 'offboarded').length;
  return {
    used,
    limit: tenant.employeeLimit,
    exceeded: used >= tenant.employeeLimit,
  };
}

export function getExpiringContracts(
  employees: Employee[],
  referenceDate = '2026-12-29',
  daysThreshold = 30
): { employee: Employee; endDate: string; contractType: string; daysRemaining: number }[] {
  const ref = new Date(`${referenceDate}T00:00:00`).getTime();
  const results: { employee: Employee; endDate: string; contractType: string; daysRemaining: number }[] = [];
  for (const emp of employees) {
    if (emp.employmentStatus === 'offboarded') continue;
    for (const c of emp.contracts) {
      if (c.status === 'Aktif' && c.endDate) {
        const end = new Date(`${c.endDate}T00:00:00`).getTime();
        const diffDays = Math.ceil((end - ref) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays <= daysThreshold) {
          results.push({
            employee: emp,
            endDate: c.endDate,
            contractType: c.type,
            daysRemaining: diffDays,
          });
        }
      }
    }
  }
  return results.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  // AT-16: Prevent CSV formula injection
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function filterEmployees(
  employees: Employee[],
  search: string,
  departmentId: string,
  status: EmploymentStatus | 'all'
): Employee[] {
  const query = search.trim().toLowerCase();
  return employees.filter((emp) => {
    const matchesQuery =
      !query ||
      emp.name.toLowerCase().includes(query) ||
      emp.nip.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.roleTitle.toLowerCase().includes(query);
    const matchesDept = departmentId === 'all' || emp.departmentId === departmentId;
    const matchesStatus = status === 'all' || emp.employmentStatus === status;
    return matchesQuery && matchesDept && matchesStatus;
  });
}

export function applyLeaveDecisionToBalances(
  balances: LeaveBalance[],
  request: LeaveRequest,
  decision: Extract<ApprovalStatus, 'Disetujui' | 'Ditolak' | 'Dibatalkan'>
): LeaveBalance[] {
  return balances.map((bal) => {
    if (bal.employeeId !== request.employeeId || bal.leaveTypeId !== request.leaveTypeId) {
      return bal;
    }
    if (decision === 'Disetujui') {
      return {
        ...bal,
        pending: Math.max(0, bal.pending - request.days),
        used: bal.used + request.days,
      };
    }
    if (decision === 'Ditolak') {
      return {
        ...bal,
        pending: Math.max(0, bal.pending - request.days),
      };
    }
    // Dibatalkan
    if (request.status === 'Menunggu') {
      return {
        ...bal,
        pending: Math.max(0, bal.pending - request.days),
      };
    }
    if (request.status === 'Disetujui') {
      return {
        ...bal,
        used: Math.max(0, bal.used - request.days),
      };
    }
    return bal;
  });
}

export function applyAttendanceCorrectionDecision(
  records: AttendanceRecord[],
  corrections: AttendanceCorrection[],
  correctionId: string,
  decision: Extract<ApprovalStatus, 'Disetujui' | 'Ditolak'>,
  reviewerName: string,
  reviewerNote?: string
): { records: AttendanceRecord[]; corrections: AttendanceCorrection[] } {
  const target = corrections.find((c) => c.id === correctionId);
  if (!target || target.status !== 'Menunggu') {
    return { records, corrections };
  }

  const nextCorrections = corrections.map((item) =>
    item.id === correctionId
      ? {
          ...item,
          status: decision,
          reviewerName,
          reviewerNote:
            reviewerNote?.trim() ||
            (decision === 'Disetujui' ? 'Koreksi disetujui & dihitung ulang.' : 'Koreksi ditolak.'),
        }
      : item
  );

  const nextRecords = records.map((rec) => {
    if (rec.id !== target.attendanceId) return rec;
    if (decision === 'Disetujui') {
      const calc = calculateAttendanceMetrics(
        rec.shiftStart,
        rec.breakMinutes,
        rec.lateToleranceMinutes,
        target.requestedCheckIn,
        target.requestedCheckOut
      );
      return {
        ...rec,
        checkIn: target.requestedCheckIn,
        checkOut: target.requestedCheckOut,
        lateMinutes: calc.lateMinutes,
        workedMinutes: calc.workedMinutes,
        status: 'corrected' as const,
        source: 'correction' as const,
        note: `Koreksi disetujui (${reviewerName}): ${target.reason}`,
      };
    }
    return {
      ...rec,
      note: `Koreksi ditolak (${reviewerName}): ${reviewerNote?.trim() || 'Tidak sesuai bukti'}`,
    };
  });

  return { records: nextRecords, corrections: nextCorrections };
}

export function validateAttendanceCorrection(
  requestedCheckIn: string,
  requestedCheckOut: string,
  reason: string
): ValidationResult {
  const errors: Record<string, string> = {};
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!timePattern.test(requestedCheckIn)) {
    errors.requestedCheckIn = 'Format jam masuk harus HH:MM (contoh 08:55).';
  }
  if (!timePattern.test(requestedCheckOut)) {
    errors.requestedCheckOut = 'Format jam pulang harus HH:MM (contoh 17:30).';
  }
  if (timePattern.test(requestedCheckIn) && timePattern.test(requestedCheckOut)) {
    if (parseTimeToMinutes(requestedCheckOut) <= parseTimeToMinutes(requestedCheckIn)) {
      errors.requestedCheckOut = 'Jam pulang harus lebih akhir daripada jam masuk.';
    }
  }
  if (!reason.trim() || reason.trim().length < 8) {
    errors.reason = 'Tuliskan alasan koreksi minimal 8 karakter.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
