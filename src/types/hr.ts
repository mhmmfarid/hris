export type AppScreen =
  | 'register'
  | 'gmail-activation'
  | 'account-active'
  | 'gmail-credentials'
  | 'login'
  | 'hr-dashboard'
  | 'employee-dashboard'
  | 'leave-requests'
  | 'employee-management'
  | 'attendance-detail';

export type PortalRole = 'hr' | 'employee';

export type EmployeeStatus = 'Aktif' | 'Cuti' | 'Nonaktif';

export type Department =
  | 'Engineering'
  | 'Produk'
  | 'Operasional'
  | 'Pemasaran'
  | 'Keuangan'
  | 'SDM';

export interface WorkspaceAccount {
  companyName: string;
  subdomain: string;
  workspaceUrl: string;
  adminName: string;
  adminEmail: string;
  companySize: string;
  industry: string;
  username: string;
  tempPassword: string;
  verificationCode: string;
  isActivated: boolean;
  activatedAt: string | null;
  registeredAt: string;
}

export interface Employee {
  id: string;
  nip: string;
  name: string;
  email: string;
  roleTitle: string;
  department: Department;
  status: EmployeeStatus;
  shift: string;
  location: string;
  joinDate: string;
  annualLeaveQuota: number;
  annualLeaveUsed: number;
  sickLeaveUsed: number;
  avatarUrl?: string;
}

export type LeaveType = 'Cuti Tahunan' | 'Cuti Sakit' | 'Izin Khusus';
export type ApprovalStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: Department;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  delegateName: string;
  status: ApprovalStatus;
  submittedAt: string;
  reviewerNote?: string;
}

export type AttendanceStatus =
  | 'Tepat Waktu'
  | 'Terlambat'
  | 'Tidak Lengkap'
  | 'Perlu Koreksi'
  | 'Terkoreksi';

export interface AttendanceCorrection {
  id: string;
  attendanceId: string;
  employeeId: string;
  employeeName: string;
  date: string;
  originalCheckIn: string | null;
  originalCheckOut: string | null;
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: string;
  status: ApprovalStatus;
  submittedAt: string;
  reviewerNote?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: Department;
  date: string;
  shiftStart: string;
  shiftEnd: string;
  checkIn: string | null;
  checkOut: string | null;
  workDuration: string;
  location: string;
  status: AttendanceStatus;
  note?: string;
}

export interface WeeklyAttendanceStat {
  day: string;
  dateLabel: string;
  present: number;
  late: number;
  leave: number;
}
