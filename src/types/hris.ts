export type RoleCode = 'tenant_admin' | 'hr' | 'manager' | 'employee';

export type NavSection =
  | 'beranda'
  | 'karyawan'
  | 'organisasi'
  | 'kehadiran'
  | 'cuti'
  | 'persetujuan'
  | 'laporan'
  | 'pengaturan';

export type DataViewState = 'ready' | 'loading' | 'empty' | 'error';

export type StatusKind =
  | 'draft'
  | 'dibatalkan'
  | 'menunggu'
  | 'terlambat'
  | 'disetujui'
  | 'hadir'
  | 'ditolak'
  | 'alpa'
  | 'final'
  | 'tidak_lengkap'
  | 'cuti'
  | 'tetap'
  | 'kontrak'
  | 'percobaan'
  | 'nonaktif';

export type EmploymentStatus = 'permanent' | 'contract' | 'probation' | 'offboarded';

export type AttendanceStatus = 'hadir' | 'terlambat' | 'tidak_lengkap' | 'alpa' | 'cuti';

export type RequestStatus = 'menunggu' | 'disetujui' | 'ditolak' | 'dibatalkan';

export type PeriodStatus = 'draft' | 'final';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  address: string;
  industry: string;
  plan: 'starter' | 'business' | 'enterprise';
  planPriceIdr: number;
  employeeLimit: number;
  status: 'active' | 'trial' | 'suspended';
  setupSteps: {
    id: string;
    label: string;
    completed: boolean;
    targetSection: NavSection;
  }[];
}

export interface DemoUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  roles: RoleCode[];
  employeeId?: string;
  active: boolean;
  lastLoginAt: string;
}

export interface Department {
  id: string;
  tenantId: string;
  name: string;
  parentId?: string;
}

export interface Position {
  id: string;
  tenantId: string;
  name: string;
  departmentId: string;
  grade?: string;
}

export interface WorkLocation {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  timezone: string;
}

export interface EmployeeContract {
  id: string;
  type: 'PKWTT' | 'PKWT' | 'Percobaan';
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  note?: string;
}

export interface EmployeeDocument {
  id: string;
  category: 'KTP' | 'NPWP' | 'Kontrak Kerja' | 'BPJS' | 'Ijazah' | 'Lainnya';
  fileName: string;
  fileSizeKb: number;
  uploadedAt: string; // YYYY-MM-DD
  visibleToEmployee: boolean;
}

export interface EmployeeHistoryEntry {
  id: string;
  effectiveDate: string; // YYYY-MM-DD
  summary: string;
  detail: string;
  actorName: string;
}

export interface Employee {
  id: string;
  tenantId: string;
  employeeNo: string;
  fullName: string;
  workEmail: string;
  phone: string;
  joinDate: string; // YYYY-MM-DD
  departmentId: string;
  positionId: string;
  locationId: string;
  managerId?: string;
  shiftId: string;
  employmentStatus: EmploymentStatus;
  offboardDate?: string;
  offboardReason?: string;
  contracts: EmployeeContract[];
  documents: EmployeeDocument[];
  histories: EmployeeHistoryEntry[];
}

export interface ShiftSchedule {
  id: string;
  tenantId: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakStart: string; // HH:mm
  breakEnd: string; // HH:mm
  breakMinutes: number;
  lateToleranceMinutes: number;
  workingDays: number[]; // 1=Mon ... 7=Sun
}

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  employeeId: string;
  workDate: string; // YYYY-MM-DD
  shiftId: string;
  shiftName: string;
  scheduledStart: string; // HH:mm
  scheduledEnd: string; // HH:mm
  breakStart: string; // HH:mm
  breakEnd: string; // HH:mm
  breakMinutes: number;
  lateToleranceMinutes: number;
  checkIn?: string; // HH:mm
  checkOut?: string; // HH:mm
  lateMinutes: number;
  workedMinutes: number;
  status: AttendanceStatus;
  source?: 'web';
}

export interface AttendanceCorrection {
  id: string;
  tenantId: string;
  employeeId: string;
  workDate: string; // YYYY-MM-DD
  originalCheckIn?: string;
  originalCheckOut?: string;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  reason: string;
  attachmentName?: string;
  status: RequestStatus;
  submittedAt: string; // YYYY-MM-DD HH:mm
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
}

export interface AttendancePeriod {
  id: string;
  tenantId: string;
  label: string; // e.g. "Desember 2026"
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  lockedBy?: string;
  lockedAt?: string;
  reopenReason?: string;
}

export interface LeaveType {
  id: string;
  tenantId: string;
  name: string;
  defaultEntitlement: number;
  paid: boolean;
  requiresAttachment: boolean;
}

export interface LeaveBalance {
  id: string;
  tenantId: string;
  employeeId: string;
  leaveTypeId: string;
  periodYear: number;
  entitled: number;
  adjustment: number;
  used: number;
  pending: number;
}

export interface LeaveRequest {
  id: string;
  tenantId: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  workingDays: number;
  reason: string;
  attachmentName?: string;
  status: RequestStatus;
  submittedAt: string;
  approverId?: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
}

export interface Holiday {
  id: string;
  tenantId: string;
  date: string; // YYYY-MM-DD
  name: string;
}

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  actorName: string;
  actorRole: string;
  action: string;
  subject: string;
  detail: string;
  createdAt: string; // e.g. "22 Des 2026, 09.18 WIB"
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'default' | 'error';
}
