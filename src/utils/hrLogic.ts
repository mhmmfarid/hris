import type {
  ApprovalStatus,
  AttendanceCorrection,
  AttendanceRecord,
  Department,
  Employee,
  EmployeeStatus,
  LeaveRequest,
  LeaveType,
  WorkspaceAccount,
} from '../types/hr';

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
    errors.adminEmail = 'Masukkan alamat email Gmail atau kantor yang valid.';
  }
  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'Anda perlu menyetujui syarat layanan LokaHR.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateLoginCredentials(
  inputUsername: string,
  inputPassword: string,
  account: WorkspaceAccount,
  role: 'hr' | 'employee'
): { valid: boolean; error?: string } {
  const normalizedUser = inputUsername.trim().toLowerCase();
  const trimmedPass = inputPassword.trim();

  if (!normalizedUser || !trimmedPass) {
    return { valid: false, error: 'Username dan kata sandi wajib diisi.' };
  }

  if (role === 'employee') {
    const validEmployeeEmails = ['rizky.pratama@nusantaradigital.id', 'nadia.putri@nusantaradigital.id'];
    if (validEmployeeEmails.includes(normalizedUser) && trimmedPass.length >= 6) {
      return { valid: true };
    }
    if (normalizedUser === account.username.toLowerCase() && trimmedPass === account.tempPassword) {
      return { valid: true };
    }
    return {
      valid: false,
      error: 'Kredensial karyawan tidak cocok. Gunakan email karyawan terdaftar atau tombol isi otomatis.',
    };
  }

  if (normalizedUser === account.username.toLowerCase() && trimmedPass === account.tempPassword) {
    return { valid: true };
  }

  return {
    valid: false,
    error: 'Username atau kata sandi tidak sesuai dengan kredensial pada email Gmail.',
  };
}

export function calculateWorkingDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  let count = 0;
  const current = new Date(start);
  while (current <= end) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) {
      count += 1;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export interface LeaveInput {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  delegateName: string;
  remainingAnnualLeave: number;
}

export function validateLeaveRequest(input: LeaveInput): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.startDate) {
    errors.startDate = 'Tanggal mulai wajib dipilih.';
  }
  if (!input.endDate) {
    errors.endDate = 'Tanggal selesai wajib dipilih.';
  }
  const days = calculateWorkingDays(input.startDate, input.endDate);
  if (input.startDate && input.endDate && days <= 0) {
    errors.endDate = 'Rentang tanggal harus mencakup minimal 1 hari kerja dan tidak sebelum tanggal mulai.';
  }
  if (input.type === 'Cuti Tahunan' && days > input.remainingAnnualLeave) {
    errors.endDate = `Durasi (${days} hari kerja) melebihi sisa cuti tahunan (${input.remainingAnnualLeave} hari).`;
  }
  if (!input.reason.trim() || input.reason.trim().length < 8) {
    errors.reason = 'Mohon tuliskan alasan cuti minimal 8 karakter.';
  }
  if (!input.delegateName.trim()) {
    errors.delegateName = 'Tentukan rekan delegasi tugas selama cuti.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function applyLeaveDecision(
  leaves: LeaveRequest[],
  employees: Employee[],
  leaveId: string,
  decision: Extract<ApprovalStatus, 'Disetujui' | 'Ditolak'>,
  reviewerNote?: string
): { leaves: LeaveRequest[]; employees: Employee[] } {
  const target = leaves.find((item) => item.id === leaveId);
  if (!target || target.status !== 'Menunggu') {
    return { leaves, employees };
  }

  const nextLeaves = leaves.map((item) =>
    item.id === leaveId
      ? {
          ...item,
          status: decision,
          reviewerNote: reviewerNote?.trim() || (decision === 'Disetujui' ? 'Disetujui oleh HR' : 'Ditolak oleh HR'),
        }
      : item
  );

  const nextEmployees =
    decision === 'Disetujui'
      ? employees.map((emp) => {
          if (emp.id !== target.employeeId) return emp;
          if (target.type === 'Cuti Tahunan') {
            return { ...emp, annualLeaveUsed: emp.annualLeaveUsed + target.days };
          }
          if (target.type === 'Cuti Sakit') {
            return { ...emp, sickLeaveUsed: emp.sickLeaveUsed + target.days };
          }
          return emp;
        })
      : employees;

  return { leaves: nextLeaves, employees: nextEmployees };
}

export function calculateWorkDuration(checkIn: string | null, checkOut: string | null): string {
  if (!checkIn || !checkOut) return '—';
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if (
    Number.isNaN(inH) ||
    Number.isNaN(inM) ||
    Number.isNaN(outH) ||
    Number.isNaN(outM)
  ) {
    return '—';
  }
  const totalMinutes = outH * 60 + outM - (inH * 60 + inM);
  if (totalMinutes <= 0) return '—';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}j ${String(minutes).padStart(2, '0')}m`;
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
    if (calculateWorkDuration(requestedCheckIn, requestedCheckOut) === '—') {
      errors.requestedCheckOut = 'Jam pulang harus lebih akhir daripada jam masuk.';
    }
  }
  if (!reason.trim() || reason.trim().length < 8) {
    errors.reason = 'Tuliskan alasan koreksi minimal 8 karakter.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function applyAttendanceCorrectionDecision(
  records: AttendanceRecord[],
  corrections: AttendanceCorrection[],
  correctionId: string,
  decision: Extract<ApprovalStatus, 'Disetujui' | 'Ditolak'>,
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
          reviewerNote:
            reviewerNote?.trim() ||
            (decision === 'Disetujui'
              ? 'Koreksi jam disetujui & diperbarui'
              : 'Koreksi ditolak oleh HR'),
        }
      : item
  );

  const nextRecords = records.map((rec) => {
    if (rec.id !== target.attendanceId) return rec;
    if (decision === 'Disetujui') {
      return {
        ...rec,
        checkIn: target.requestedCheckIn,
        checkOut: target.requestedCheckOut,
        workDuration: calculateWorkDuration(target.requestedCheckIn, target.requestedCheckOut),
        status: 'Terkoreksi' as const,
        note: `Koreksi disetujui: ${target.reason}`,
      };
    }
    return {
      ...rec,
      status: rec.checkOut ? ('Terlambat' as const) : ('Tidak Lengkap' as const),
      note: `Pengajuan koreksi ditolak: ${reviewerNote?.trim() || 'Tidak sesuai bukti'}`,
    };
  });

  return { records: nextRecords, corrections: nextCorrections };
}

export function filterEmployees(
  employees: Employee[],
  search: string,
  department: Department | 'Semua',
  status: EmployeeStatus | 'Semua'
): Employee[] {
  const query = search.trim().toLowerCase();
  return employees.filter((emp) => {
    const matchesQuery =
      !query ||
      emp.name.toLowerCase().includes(query) ||
      emp.nip.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.roleTitle.toLowerCase().includes(query);
    const matchesDept = department === 'Semua' || emp.department === department;
    const matchesStatus = status === 'Semua' || emp.status === status;
    return matchesQuery && matchesDept && matchesStatus;
  });
}

export function computeHrMetrics(
  employees: Employee[],
  attendance: AttendanceRecord[],
  leaves: LeaveRequest[],
  corrections: AttendanceCorrection[]
) {
  const activeEmployees = employees.filter((e) => e.status !== 'Nonaktif').length;
  const latestDate = attendance.reduce(
    (max, rec) => (rec.date > max ? rec.date : max),
    attendance[0]?.date ?? ''
  );
  const todayLogs = attendance.filter((r) => r.date === latestDate);
  const presentToday = todayLogs.filter((r) => r.checkIn !== null).length;
  const attendanceRate =
    activeEmployees > 0 ? Math.min(100, Math.round((presentToday / activeEmployees) * 100)) : 0;
  const pendingLeaves = leaves.filter((l) => l.status === 'Menunggu').length;
  const pendingCorrections = corrections.filter((c) => c.status === 'Menunggu').length;

  return {
    totalEmployees: employees.length,
    activeEmployees,
    presentToday,
    attendanceRate,
    pendingLeaves,
    pendingCorrections,
  };
}
