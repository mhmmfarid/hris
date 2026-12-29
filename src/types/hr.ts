export type AppScreen =
  | 'login'
  | 'register'
  | 'gmail-activation'
  | 'account-active'
  | 'gmail-credentials'
  | 'dashboard'
  | 'employees'
  | 'organization'
  | 'attendance'
  | 'leave'
  | 'approvals'
  | 'reports'
  | 'settings'
  | 'platform-admin';

export type UserRole =
  | 'tenant_admin'
  | 'hr'
  | 'manager'
  | 'employee'
  | 'platform_admin';

export type SubscriptionPlan = 'starter' | 'business' | 'enterprise';
export type TenantStatus = 'trial' | 'active' | 'suspended' | 'cancelled';

export interface Tenant {
  id: string;
  companyName: string;
  subdomain: string;
  workspaceUrl: string;
  industry: string;
  companySize: string;
  timezone: string;
  plan: SubscriptionPlan;
  status: TenantStatus;
  employeeLimit: number;
  adminName: string;
  adminEmail: string;
  tempPassword: string;
  verificationCode: string;
  isActivated: boolean;
  activatedAt: string | null;
  registeredAt: string;
}

export interface OrganizationDepartment {
  id: string;
  tenantId: string;
  name: string;
  parentId?: string | null;
  code: string;
}

export interface OrganizationPosition {
  id: string;
  tenantId: string;
  name: string;
  departmentId: string;
  grade: string;
}

export interface OrganizationLocation {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  timezone: string;
}

export type EmploymentStatus = 'probation' | 'contract' | 'permanent' | 'offboarded';

export interface EmployeeContract {
  id: string;
  type: 'PKWT' | 'PKWTT' | 'Probation' | 'Internship';
  startDate: string;
  endDate: string | null;
  status: 'Aktif' | 'Berakhir';
}

export interface EmployeeDocument {
  id: string;
  name: string;
  category: 'Kontrak' | 'Identitas' | 'NPWP/BPJS' | 'Sertifikat' | 'Lainnya';
  fileType: 'PDF' | 'JPG' | 'PNG';
  sizeKb: number;
  visibleToEmployee: boolean;
  uploadedAt: string;
}

export interface EmployeeHistoryEntry {
  id: string;
  effectiveDate: string;
  changeType: 'Bergabung' | 'Mutasi Departemen' | 'Promosi Jabatan' | 'Perubahan Status' | 'Offboarding';
  summary: string;
  actorName: string;
}

export interface Employee {
  id: string;
  tenantId: string;
  nip: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  departmentId: string;
  departmentName: string;
  positionId: string;
  locationId: string;
  locationName: string;
  managerId: string | null;
  employmentStatus: EmploymentStatus;
  shiftId: string;
  shiftName: string;
  joinDate: string;
  offboardDate?: string | null;
  avatarUrl?: string;
  systemRole: Exclude<UserRole, 'platform_admin'>;
  contracts: EmployeeContract[];
  documents: EmployeeDocument[];
  histories: EmployeeHistoryEntry[];
}

export interface ShiftSchedule {
  id: string;
  tenantId: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  lateToleranceMinutes: number;
  workingDays: number[]; // 1=Mon .. 5=Fri, 6=Sat, 0=Sun
  isOvernight?: boolean;
}

export interface CompanyHoliday {
  id: string;
  tenantId: string;
  date: string;
  name: string;
}

export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'incomplete'
  | 'absent'
  | 'leave'
  | 'corrected';

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  workDate: string;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  breakMinutes: number;
  lateToleranceMinutes: number;
  checkIn: string | null;
  checkOut: string | null;
  lateMinutes: number;
  workedMinutes: number;
  location: string;
  status: AttendanceStatus;
  source: 'web' | 'correction';
  note?: string;
}

export type ApprovalStatus = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Dibatalkan';

export interface AttendanceCorrection {
  id: string;
  tenantId: string;
  attendanceId: string;
  employeeId: string;
  employeeName: string;
  workDate: string;
  originalCheckIn: string | null;
  originalCheckOut: string | null;
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: string;
  status: ApprovalStatus;
  approverId: string | null;
  submittedAt: string;
  reviewerName?: string;
  reviewerNote?: string;
}

export interface AttendancePeriod {
  id: string;
  tenantId: string;
  label: string;
  startDate: string;
  endDate: string;
  status: 'Draft' | 'Final';
  lockedBy?: string;
  lockedAt?: string;
  reopenReason?: string;
}

export interface LeaveTypeConfig {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  defaultQuota: number;
  requiresAttachment: boolean;
  isPaid: boolean;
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

export interface LeaveLedgerEntry {
  id: string;
  tenantId: string;
  employeeId: string;
  leaveTypeId: string;
  delta: number;
  reason: string;
  actorName: string;
  createdAt: string;
}

export interface LeaveRequest {
  id: string;
  tenantId: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  delegateName: string;
  status: ApprovalStatus;
  approverId: string | null;
  submittedAt: string;
  reviewerName?: string;
  reviewerNote?: string;
}

export interface UserInvitation {
  id: string;
  tenantId: string;
  email: string;
  roles: Exclude<UserRole, 'platform_admin'>[];
  status: 'Menunggu' | 'Diterima' | 'Kedaluwarsa';
  expiresAt: string;
  invitedBy: string;
}

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  subjectType: string;
  subjectId: string;
  summary: string;
  before?: string;
  after?: string;
  ipAddress: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  tenantId: string;
  recipientRole: UserRole | 'all';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface WeeklyAttendanceStat {
  day: string;
  dateLabel: string;
  present: number;
  late: number;
  leave: number;
}
