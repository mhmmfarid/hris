import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type {
  AppNotification,
  AppScreen,
  AttendanceCorrection,
  AttendancePeriod,
  AttendanceRecord,
  AuditLogEntry,
  CompanyHoliday,
  Employee,
  EmployeeDocument,
  EmploymentStatus,
  LeaveBalance,
  LeaveRequest,
  LeaveTypeConfig,
  OrganizationDepartment,
  OrganizationLocation,
  OrganizationPosition,
  ShiftSchedule,
  SubscriptionPlan,
  Tenant,
  TenantStatus,
  UserInvitation,
  UserRole,
} from './types/hr';
import {
  INITIAL_ATTENDANCE,
  INITIAL_ATTENDANCE_PERIODS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CORRECTIONS,
  INITIAL_DEPARTMENTS,
  INITIAL_EMPLOYEES,
  INITIAL_HOLIDAYS,
  INITIAL_INVITATIONS,
  INITIAL_LEAVE_BALANCES,
  INITIAL_LEAVE_TYPES,
  INITIAL_LEAVES,
  INITIAL_LOCATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSITIONS,
  INITIAL_SHIFTS,
  INITIAL_TENANTS,
} from './data/seedData';
import {
  applyAttendanceCorrectionDecision,
  applyLeaveDecisionToBalances,
  buildWorkspaceUrl,
  calculateAttendanceMetrics,
  checkTenantQuota,
  generateTempPassword,
  generateVerificationCode,
  slugifySubdomain,
  tenantScope,
  type RegistrationInput,
} from './utils/hrLogic';
import { WorkspaceShell } from './components/WorkspaceShell';
import { LoginView } from './components/onboarding/LoginView';
import { RegisterView } from './components/onboarding/RegisterView';
import { DashboardView } from './components/workspace/DashboardView';
import { EmployeeManagementView } from './components/workspace/EmployeeManagementView';
import { OrganizationView } from './components/workspace/OrganizationView';
import { AttendanceView } from './components/workspace/AttendanceView';
import { LeaveView } from './components/workspace/LeaveView';
import { ApprovalsView } from './components/workspace/ApprovalsView';
import { ReportsView } from './components/workspace/ReportsView';
import { SettingsAuditView } from './components/workspace/SettingsAuditView';
import { PlatformAdminView } from './components/workspace/PlatformAdminView';

const STORAGE_KEY = 'lokahr_orange_saas_v2';

function nowStamp(): string {
  const d = new Date();
  return `29 Des 2026, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('login');
  const [activeTenantId, setActiveTenantId] = useState<string>(INITIAL_TENANTS[0].id);
  const [activeRole, setActiveRole] = useState<UserRole>('tenant_admin');

  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [departments, setDepartments] = useState<OrganizationDepartment[]>(INITIAL_DEPARTMENTS);
  const [positions, setPositions] = useState<OrganizationPosition[]>(INITIAL_POSITIONS);
  const [locations, setLocations] = useState<OrganizationLocation[]>(INITIAL_LOCATIONS);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [shifts, setShifts] = useState<ShiftSchedule[]>(INITIAL_SHIFTS);
  const [holidays, setHolidays] = useState<CompanyHoliday[]>(INITIAL_HOLIDAYS);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>(INITIAL_CORRECTIONS);
  const [periods, setPeriods] = useState<AttendancePeriod[]>(INITIAL_ATTENDANCE_PERIODS);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeConfig[]>(INITIAL_LEAVE_TYPES);
  const [balances, setBalances] = useState<LeaveBalance[]>(INITIAL_LEAVE_BALANCES);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(INITIAL_LEAVES);
  const [invitations, setInvitations] = useState<UserInvitation[]>(INITIAL_INVITATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.tenants) && parsed.tenants.length > 0) {
          setTenants(parsed.tenants);
          setDepartments(parsed.departments ?? INITIAL_DEPARTMENTS);
          setPositions(parsed.positions ?? INITIAL_POSITIONS);
          setLocations(parsed.locations ?? INITIAL_LOCATIONS);
          setEmployees(parsed.employees ?? INITIAL_EMPLOYEES);
          setShifts(parsed.shifts ?? INITIAL_SHIFTS);
          setHolidays(parsed.holidays ?? INITIAL_HOLIDAYS);
          setAttendance(parsed.attendance ?? INITIAL_ATTENDANCE);
          setCorrections(parsed.corrections ?? INITIAL_CORRECTIONS);
          setPeriods(parsed.periods ?? INITIAL_ATTENDANCE_PERIODS);
          setLeaveTypes(parsed.leaveTypes ?? INITIAL_LEAVE_TYPES);
          setBalances(parsed.balances ?? INITIAL_LEAVE_BALANCES);
          setLeaves(parsed.leaves ?? INITIAL_LEAVES);
          setInvitations(parsed.invitations ?? INITIAL_INVITATIONS);
          setAuditLogs(parsed.auditLogs ?? INITIAL_AUDIT_LOGS);
          setNotifications(parsed.notifications ?? INITIAL_NOTIFICATIONS);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tenants,
          departments,
          positions,
          locations,
          employees,
          shifts,
          holidays,
          attendance,
          corrections,
          periods,
          leaveTypes,
          balances,
          leaves,
          invitations,
          auditLogs,
          notifications,
        })
      );
    } catch {
      // ignore
    }
  }, [
    tenants,
    departments,
    positions,
    locations,
    employees,
    shifts,
    holidays,
    attendance,
    corrections,
    periods,
    leaveTypes,
    balances,
    leaves,
    invitations,
    auditLogs,
    notifications,
  ]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];

  // Strict tenant-scoped projections (NFR-03, BR-07)
  const tDepartments = tenantScope(departments, activeTenant.id);
  const tPositions = tenantScope(positions, activeTenant.id);
  const tLocations = tenantScope(locations, activeTenant.id);
  const tEmployees = tenantScope(employees, activeTenant.id);
  const tShifts = tenantScope(shifts, activeTenant.id);
  const tHolidays = tenantScope(holidays, activeTenant.id);
  const tAttendance = tenantScope(attendance, activeTenant.id);
  const tCorrections = tenantScope(corrections, activeTenant.id);
  const tPeriods = tenantScope(periods, activeTenant.id);
  const tLeaveTypes = tenantScope(leaveTypes, activeTenant.id);
  const tBalances = tenantScope(balances, activeTenant.id);
  const tLeaves = tenantScope(leaves, activeTenant.id);
  const tInvitations = tenantScope(invitations, activeTenant.id);
  const tAuditLogs = tenantScope(auditLogs, activeTenant.id);
  const tNotifications = tenantScope(notifications, activeTenant.id);

  // Resolve current logged-in employee profile for the active role in this tenant
  const currentUser: Employee | null =
    activeRole === 'platform_admin'
      ? null
      : tEmployees.find((e) => e.systemRole === activeRole && e.employmentStatus !== 'offboarded') ??
        tEmployees.find((e) => e.employmentStatus !== 'offboarded') ??
        null;

  const actorName =
    activeRole === 'platform_admin'
      ? 'Dimas Operator (Platform)'
      : currentUser?.name ?? activeTenant.adminName;

  const appendAudit = (
    action: string,
    subjectType: string,
    subjectId: string,
    summary: string,
    before?: string,
    after?: string,
    tenantIdOverride?: string
  ) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tenantId: tenantIdOverride ?? activeTenant.id,
      actorName,
      actorRole: activeRole,
      action,
      subjectType,
      subjectId,
      summary,
      before,
      after,
      ipAddress: '103.47.132.18',
      createdAt: nowStamp(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const pushNotification = (recipientRole: UserRole | 'all', title: string, message: string) => {
    const n: AppNotification = {
      id: `notif-${Date.now()}`,
      tenantId: activeTenant.id,
      recipientRole,
      title,
      message,
      read: false,
      createdAt: nowStamp(),
    };
    setNotifications((prev) => [n, ...prev]);
  };

  const handleLoginSuccess = (role: UserRole, tenantId: string, email: string) => {
    setActiveTenantId(tenantId);
    setActiveRole(role);
    setScreen(role === 'platform_admin' ? 'platform-admin' : 'dashboard');
    appendAudit('AUTH_LOGIN', 'User', email, `Login berhasil sebagai ${role}`, undefined, `role: ${role}`, tenantId);
    setNotice(`Selamat datang! Masuk sebagai ${role.replace('_', ' ').toUpperCase()}.`);
  };

  const handleRegisterTenant = (input: RegistrationInput) => {
    const slug = slugifySubdomain(input.subdomain);
    const newTenantId = `tenant-${Date.now()}`;
    const limit = input.companySize.includes('201')
      ? 500
      : input.companySize.includes('51')
      ? 200
      : 50;
    const plan: SubscriptionPlan = limit === 500 ? 'enterprise' : limit === 200 ? 'business' : 'starter';

    const newTenant: Tenant = {
      id: newTenantId,
      companyName: input.companyName.trim(),
      subdomain: slug,
      workspaceUrl: buildWorkspaceUrl(slug),
      industry: input.industry,
      companySize: input.companySize,
      timezone: 'Asia/Jakarta',
      plan,
      status: 'active',
      employeeLimit: limit,
      adminName: input.adminName.trim(),
      adminEmail: input.adminEmail.trim().toLowerCase(),
      tempPassword: generateTempPassword(slug),
      verificationCode: generateVerificationCode(input.adminEmail),
      isActivated: true,
      activatedAt: nowStamp(),
      registeredAt: nowStamp(),
    };

    const deptId = `dept-${Date.now()}`;
    const posId = `pos-${Date.now()}`;
    const locId = `loc-${Date.now()}`;
    const shiftId = `shift-${Date.now()}`;
    const empId = `emp-${Date.now()}`;
    const ltId = `lt-${Date.now()}`;

    setTenants((prev) => [newTenant, ...prev]);
    setDepartments((prev) => [...prev, { id: deptId, tenantId: newTenantId, name: 'SDM & Umum', code: 'HRD' }]);
    setPositions((prev) => [...prev, { id: posId, tenantId: newTenantId, name: 'Tenant Admin / HR Lead', departmentId: deptId, grade: 'M1' }]);
    setLocations((prev) => [...prev, { id: locId, tenantId: newTenantId, name: 'Kantor Pusat', address: 'Indonesia', timezone: 'Asia/Jakarta' }]);
    setShifts((prev) => [...prev, { id: shiftId, tenantId: newTenantId, name: 'Reguler (09:00 – 18:00)', startTime: '09:00', endTime: '18:00', breakMinutes: 60, lateToleranceMinutes: 10, workingDays: [1, 2, 3, 4, 5] }]);
    setLeaveTypes((prev) => [...prev, { id: ltId, tenantId: newTenantId, name: 'Cuti Tahunan', code: 'ANNUAL', defaultQuota: 12, requiresAttachment: false, isPaid: true }]);
    setPeriods((prev) => [...prev, { id: `per-${Date.now()}`, tenantId: newTenantId, label: 'Desember 2026', startDate: '2026-12-01', endDate: '2026-12-31', status: 'Draft' }]);
    setEmployees((prev) => [
      ...prev,
      {
        id: empId,
        tenantId: newTenantId,
        nip: 'ADM-001',
        name: newTenant.adminName,
        email: newTenant.adminEmail,
        phone: '0812-0000-0001',
        roleTitle: 'Tenant Admin / HR Lead',
        departmentId: deptId,
        departmentName: 'SDM & Umum',
        positionId: posId,
        locationId: locId,
        locationName: 'Kantor Pusat',
        managerId: null,
        employmentStatus: 'permanent',
        shiftId,
        shiftName: 'Reguler (09:00 – 18:00)',
        joinDate: '2026-12-29',
        systemRole: 'tenant_admin',
        contracts: [{ id: `ctr-${Date.now()}`, type: 'PKWTT', startDate: '2026-12-29', endDate: null, status: 'Aktif' }],
        documents: [],
        histories: [{ id: `hist-${Date.now()}`, effectiveDate: '2026-12-29', changeType: 'Bergabung', summary: 'Registrasi tenant baru & aktivasi Tenant Admin', actorName: 'Sistem' }],
      },
    ]);
    setBalances((prev) => [
      ...prev,
      { id: `lb-${Date.now()}`, tenantId: newTenantId, employeeId: empId, leaveTypeId: ltId, periodYear: 2026, entitled: 12, adjustment: 0, used: 0, pending: 0 },
    ]);

    setActiveTenantId(newTenantId);
    setActiveRole('tenant_admin');
    setScreen('dashboard');
    appendAudit('TENANT_CREATED', 'Tenant', newTenantId, `Tenant baru ${newTenant.companyName} dibuat dan diaktifkan`, undefined, `plan: ${plan}`, newTenantId);
    setNotice(`Tenant ${newTenant.companyName} berhasil dibuat & diaktifkan!`);
  };

  const handleSwitchRole = (nextRole: UserRole) => {
    setActiveRole(nextRole);
    if (nextRole === 'platform_admin') {
      setScreen('platform-admin');
    } else if (screen === 'platform-admin') {
      setScreen('dashboard');
    } else if (
      nextRole === 'employee' &&
      ['organization', 'approvals', 'reports', 'settings'].includes(screen)
    ) {
      setScreen('dashboard');
    } else if (nextRole === 'manager' && ['organization', 'settings'].includes(screen)) {
      setScreen('dashboard');
    }
    setNotice(`Berpindah ke peran demo: ${nextRole.replace('_', ' ').toUpperCase()}.`);
  };

  const handleSwitchTenant = (nextTenantId: string) => {
    const target = tenants.find((t) => t.id === nextTenantId);
    if (target?.status === 'suspended' && activeRole !== 'platform_admin') {
      setNotice('TENANT_SUSPENDED (403): Tenant ini sedang disuspend oleh Platform Admin.');
      return;
    }
    setActiveTenantId(nextTenantId);
    setScreen('dashboard');
    setNotice(`Berpindah konteks tenant ke ${target?.companyName ?? nextTenantId}.`);
  };

  // Attendance Check-In / Check-Out (FR-008)
  const handleCheckIn = () => {
    if (!currentUser) return;
    const todayStr = '2026-12-29';
    const onLeave = tLeaves.some(
      (l) =>
        l.employeeId === currentUser.id &&
        l.status === 'Disetujui' &&
        l.startDate <= todayStr &&
        l.endDate >= todayStr
    );
    if (onLeave) {
      setNotice('ON_LEAVE (409): Anda sedang dalam cuti yang disetujui hari ini.');
      return;
    }
    if (tAttendance.some((a) => a.employeeId === currentUser.id && a.workDate === todayStr && a.checkIn)) {
      setNotice('ALREADY_CHECKED_IN (409): Anda sudah melakukan Check-In hari ini.');
      return;
    }
    const shift = tShifts.find((s) => s.id === currentUser.shiftId) ?? tShifts[0];
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const calc = calculateAttendanceMetrics(
      shift?.startTime ?? '09:00',
      shift?.breakMinutes ?? 60,
      shift?.lateToleranceMinutes ?? 10,
      hhmm,
      null
    );
    const rec: AttendanceRecord = {
      id: `att-${Date.now()}`,
      tenantId: activeTenant.id,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      departmentName: currentUser.departmentName,
      workDate: todayStr,
      shiftName: shift?.name ?? currentUser.shiftName,
      shiftStart: shift?.startTime ?? '09:00',
      shiftEnd: shift?.endTime ?? '18:00',
      breakMinutes: shift?.breakMinutes ?? 60,
      lateToleranceMinutes: shift?.lateToleranceMinutes ?? 10,
      checkIn: hhmm,
      checkOut: null,
      lateMinutes: calc.lateMinutes,
      workedMinutes: 0,
      location: currentUser.locationName,
      status: calc.isLate ? 'late' : 'present',
      source: 'web',
    };
    setAttendance((prev) => [rec, ...prev]);
    setNotice(`Check-In tercatat pada ${hhmm} WIB${calc.isLate ? ` (Terlambat ${calc.lateMinutes} menit)` : ''}.`);
  };

  const handleCheckOut = () => {
    if (!currentUser) return;
    const todayStr = '2026-12-29';
    const now = new Date();
    const hhmm =
      now.getHours() >= 10
        ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        : '18:02';
    setAttendance((prev) =>
      prev.map((rec) => {
        if (rec.tenantId !== activeTenant.id || rec.employeeId !== currentUser.id || rec.workDate !== todayStr) {
          return rec;
        }
        const calc = calculateAttendanceMetrics(
          rec.shiftStart,
          rec.breakMinutes,
          rec.lateToleranceMinutes,
          rec.checkIn,
          hhmm
        );
        return {
          ...rec,
          checkOut: hhmm,
          workedMinutes: calc.workedMinutes,
          status: calc.isLate ? 'late' : 'present',
        };
      })
    );
    setNotice(`Check-Out tercatat pada ${hhmm} WIB.`);
  };

  // Organization CRUD (FR-004)
  const handleAddDepartment = (name: string, code: string) => {
    if (!name.trim() || !code.trim()) return { ok: false, error: 'Nama dan kode departemen wajib diisi.' };
    if (tDepartments.some((d) => d.name.toLowerCase() === name.trim().toLowerCase())) {
      return { ok: false, error: '409 CONFLICT: Nama departemen sudah ada di tenant ini.' };
    }
    const id = `dept-${Date.now()}`;
    setDepartments((prev) => [...prev, { id, tenantId: activeTenant.id, name: name.trim(), code: code.trim().toUpperCase() }]);
    appendAudit('DEPARTMENT_CREATED', 'Department', id, `Menambahkan departemen ${name.trim()}`);
    setNotice(`Departemen ${name.trim()} ditambahkan.`);
    return { ok: true };
  };

  const handleDeleteDepartment = (id: string) => {
    const inUse = tEmployees.some((e) => e.departmentId === id && e.employmentStatus !== 'offboarded');
    if (inUse) {
      return { ok: false, error: '409 IN_USE: Departemen masih memiliki karyawan aktif. Pindahkan karyawan terlebih dahulu.' };
    }
    const dept = tDepartments.find((d) => d.id === id);
    setDepartments((prev) => prev.filter((d) => d.id !== id));
    appendAudit('DEPARTMENT_DELETED', 'Department', id, `Menghapus departemen ${dept?.name ?? id}`);
    setNotice('Departemen berhasil dihapus.');
    return { ok: true };
  };

  // Employee CRUD & Offboarding (FR-005, FR-006, BR-05)
  const handleAddEmployee = (payload: {
    nip: string;
    name: string;
    email: string;
    phone: string;
    departmentId: string;
    positionId: string;
    locationId: string;
    managerId: string | null;
    shiftId: string;
    employmentStatus: EmploymentStatus;
    joinDate: string;
  }) => {
    const quota = checkTenantQuota(activeTenant, tEmployees);
    if (quota.exceeded) {
      return { ok: false, error: `409 QUOTA_EXCEEDED: Kuota paket ${activeTenant.plan.toUpperCase()} (${quota.limit} karyawan aktif) telah penuh.` };
    }
    if (tEmployees.some((e) => e.nip.toLowerCase() === payload.nip.toLowerCase())) {
      return { ok: false, error: '409 CONFLICT: NIP sudah digunakan oleh karyawan lain di tenant ini.' };
    }
    const dept = tDepartments.find((d) => d.id === payload.departmentId);
    const pos = tPositions.find((p) => p.id === payload.positionId);
    const loc = tLocations.find((l) => l.id === payload.locationId);
    const shift = tShifts.find((s) => s.id === payload.shiftId);
    const id = `emp-${Date.now()}`;
    const created: Employee = {
      id,
      tenantId: activeTenant.id,
      nip: payload.nip,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      roleTitle: pos?.name ?? 'Staf',
      departmentId: payload.departmentId,
      departmentName: dept?.name ?? 'Umum',
      positionId: payload.positionId,
      locationId: payload.locationId,
      locationName: loc?.name ?? 'Kantor Pusat',
      managerId: payload.managerId,
      employmentStatus: payload.employmentStatus,
      shiftId: payload.shiftId,
      shiftName: shift?.name ?? 'Reguler (09:00 – 18:00)',
      joinDate: payload.joinDate,
      systemRole: 'employee',
      contracts: [
        {
          id: `ctr-${Date.now()}`,
          type: payload.employmentStatus === 'permanent' ? 'PKWTT' : payload.employmentStatus === 'contract' ? 'PKWT' : 'Probation',
          startDate: payload.joinDate,
          endDate: payload.employmentStatus === 'permanent' ? null : '2027-12-29',
          status: 'Aktif',
        },
      ],
      documents: [],
      histories: [
        {
          id: `hist-${Date.now()}`,
          effectiveDate: payload.joinDate,
          changeType: 'Bergabung',
          summary: `Bergabung sebagai ${pos?.name ?? 'Staf'} di ${dept?.name ?? 'Umum'}`,
          actorName,
        },
      ],
    };
    setEmployees((prev) => [created, ...prev]);
    // Seed annual leave balance
    const annualLt = tLeaveTypes[0];
    if (annualLt) {
      setBalances((prev) => [
        ...prev,
        {
          id: `lb-${Date.now()}`,
          tenantId: activeTenant.id,
          employeeId: id,
          leaveTypeId: annualLt.id,
          periodYear: 2026,
          entitled: annualLt.defaultQuota,
          adjustment: 0,
          used: 0,
          pending: 0,
        },
      ]);
    }
    appendAudit('EMPLOYEE_CREATED', 'Employee', id, `Menambahkan karyawan baru ${created.name} (${created.nip})`);
    setNotice(`${created.name} berhasil ditambahkan ke direktori.`);
    return { ok: true };
  };

  const handleUpdateEmployeeJob = (
    employeeId: string,
    patch: { departmentId: string; positionId: string; employmentStatus: EmploymentStatus; effectiveDate: string }
  ) => {
    const dept = tDepartments.find((d) => d.id === patch.departmentId);
    const pos = tPositions.find((p) => p.id === patch.positionId);
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id !== employeeId) return emp;
        return {
          ...emp,
          departmentId: patch.departmentId,
          departmentName: dept?.name ?? emp.departmentName,
          positionId: patch.positionId,
          roleTitle: pos?.name ?? emp.roleTitle,
          employmentStatus: patch.employmentStatus,
          histories: [
            {
              id: `hist-${Date.now()}`,
              effectiveDate: patch.effectiveDate,
              changeType: 'Mutasi Departemen',
              summary: `Diperbarui ke ${pos?.name ?? emp.roleTitle} (${dept?.name ?? emp.departmentName}, status: ${patch.employmentStatus})`,
              actorName,
            },
            ...emp.histories,
          ],
        };
      })
    );
    appendAudit('EMPLOYEE_JOB_UPDATED', 'Employee', employeeId, `Memperbarui jabatan/status efektif ${patch.effectiveDate}`);
    setNotice('Perubahan pekerjaan disimpan dan tercatat di Histori.');
  };

  const handleAddDocument = (employeeId: string, doc: Omit<EmployeeDocument, 'id' | 'uploadedAt'>) => {
    const newDoc: EmployeeDocument = { ...doc, id: `doc-${Date.now()}`, uploadedAt: '29 Des 2026' };
    setEmployees((prev) =>
      prev.map((e) => (e.id === employeeId ? { ...e, documents: [newDoc, ...e.documents] } : e))
    );
    appendAudit('DOCUMENT_UPLOADED', 'EmployeeDocument', newDoc.id, `Mengunggah dokumen privat ${newDoc.name}`);
    setNotice(`Dokumen ${newDoc.name} berhasil diunggah ke penyimpanan privat.`);
  };

  const handleOffboardEmployee = (employeeId: string, replacementManagerId: string | null) => {
    const target = tEmployees.find((e) => e.id === employeeId);
    if (!target) return;
    // BR-05: status offboarded, cancel pending/future leaves, reassign direct reports, keep history
    setEmployees((prev) =>
      prev.map((e) => {
        if (e.id === employeeId) {
          return {
            ...e,
            employmentStatus: 'offboarded',
            offboardDate: '2026-12-29',
            histories: [
              {
                id: `hist-${Date.now()}`,
                effectiveDate: '2026-12-29',
                changeType: 'Offboarding',
                summary: 'Offboarding diproses: sesi dicabut, cuti pending dibatalkan, histori tetap disimpan.',
                actorName,
              },
              ...e.histories,
            ],
          };
        }
        if (replacementManagerId && e.managerId === employeeId) {
          return { ...e, managerId: replacementManagerId };
        }
        return e;
      })
    );
    setLeaves((prev) =>
      prev.map((l) =>
        l.employeeId === employeeId && (l.status === 'Menunggu' || (l.status === 'Disetujui' && l.startDate > '2026-12-29'))
          ? { ...l, status: 'Dibatalkan', reviewerNote: 'Dibatalkan otomatis karena offboarding (BR-05).' }
          : l
      )
    );
    appendAudit('EMPLOYEE_OFFBOARDED', 'Employee', employeeId, `Offboarding ${target.name} selesai`, `status: ${target.employmentStatus}`, 'status: offboarded');
    setNotice(`Offboarding ${target.name} selesai diproses (BR-05).`);
  };

  // Approvals & Leave Handlers
  const handleSubmitLeave = (payload: {
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    delegateName: string;
  }) => {
    if (!currentUser) return;
    const lt = tLeaveTypes.find((t) => t.id === payload.leaveTypeId);
    const req: LeaveRequest = {
      id: `lv-${Date.now()}`,
      tenantId: activeTenant.id,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      departmentName: currentUser.departmentName,
      leaveTypeId: payload.leaveTypeId,
      leaveTypeName: lt?.name ?? 'Cuti Tahunan',
      startDate: payload.startDate,
      endDate: payload.endDate,
      days: payload.days,
      reason: payload.reason,
      delegateName: payload.delegateName,
      status: 'Menunggu',
      approverId: currentUser.managerId,
      submittedAt: nowStamp(),
    };
    setLeaves((prev) => [req, ...prev]);
    // Reserve pending balance (FR-010)
    setBalances((prev) =>
      prev.map((b) =>
        b.employeeId === currentUser.id && b.leaveTypeId === payload.leaveTypeId
          ? { ...b, pending: b.pending + payload.days }
          : b
      )
    );
    pushNotification('manager', 'Pengajuan Cuti Baru', `${currentUser.name} mengajukan ${req.leaveTypeName} (${req.days} hari kerja).`);
    setNotice(`Pengajuan ${req.leaveTypeName} (${req.days} hari kerja) berhasil dikirim & saldo direservasi.`);
  };

  const handleCancelLeave = (leaveId: string) => {
    const req = tLeaves.find((l) => l.id === leaveId);
    if (!req) return;
    setBalances((prev) => applyLeaveDecisionToBalances(prev, req, 'Dibatalkan'));
    setLeaves((prev) =>
      prev.map((l) => (l.id === leaveId ? { ...l, status: 'Dibatalkan' } : l))
    );
    appendAudit('LEAVE_CANCELLED', 'LeaveRequest', leaveId, `Pembatalan cuti ${req.employeeName} (${req.days} hari)`);
    setNotice('Pengajuan cuti dibatalkan dan saldo dipulihkan.');
  };

  const handleDecideLeave = (leaveId: string, decision: 'Disetujui' | 'Ditolak', note: string) => {
    const req = tLeaves.find((l) => l.id === leaveId);
    if (!req || req.status !== 'Menunggu') return;
    setBalances((prev) => applyLeaveDecisionToBalances(prev, req, decision));
    setLeaves((prev) =>
      prev.map((l) =>
        l.id === leaveId
          ? { ...l, status: decision, reviewerName: actorName, reviewerNote: note || `${decision} oleh ${actorName}` }
          : l
      )
    );
    appendAudit(
      decision === 'Disetujui' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      'LeaveRequest',
      leaveId,
      `${decision} cuti ${req.employeeName} (${req.days} hari)`,
      'status: Menunggu',
      `status: ${decision}`
    );
    pushNotification('employee', `Cuti ${decision}`, `Pengajuan ${req.leaveTypeName} Anda telah ${decision.toLowerCase()} oleh ${actorName}.`);
    setNotice(`Permohonan cuti ${req.employeeName} telah ${decision.toLowerCase()}.`);
  };

  const handleDecideCorrection = (correctionId: string, decision: 'Disetujui' | 'Ditolak', note: string) => {
    const res = applyAttendanceCorrectionDecision(attendance, corrections, correctionId, decision, actorName, note);
    setAttendance(res.records);
    setCorrections(res.corrections);
    appendAudit(
      decision === 'Disetujui' ? 'CORRECTION_APPROVED' : 'CORRECTION_REJECTED',
      'AttendanceCorrection',
      correctionId,
      `${decision} koreksi absensi`,
      'status: Menunggu',
      `status: ${decision}`
    );
    setNotice(`Koreksi absensi telah ${decision.toLowerCase()}.`);
  };

  const pendingApprovalsCount =
    tLeaves.filter((l) => l.status === 'Menunggu').length +
    tCorrections.filter((c) => c.status === 'Menunggu').length;

  const toast = notice ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-md bg-[#1E1B24] text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 flex items-center gap-3 text-xs font-semibold"
    >
      <span className="w-6 h-6 rounded-full bg-[#16845B] text-white flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
      </span>
      <span className="flex-1">{notice}</span>
      <button type="button" onClick={() => setNotice(null)} className="text-slate-300 hover:text-white cursor-pointer">
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  if (screen === 'login') {
    return (
      <>
        <LoginView
          tenants={tenants}
          activeTenantId={activeTenant.id}
          onSelectTenant={setActiveTenantId}
          onLoginSuccess={handleLoginSuccess}
          onNavigate={setScreen}
        />
        {toast}
      </>
    );
  }

  if (screen === 'register') {
    return (
      <>
        <RegisterView onCompleteRegistration={handleRegisterTenant} onNavigate={setScreen} />
        {toast}
      </>
    );
  }

  const pageTitles: Record<AppScreen, string> = {
    login: 'Login',
    register: 'Daftar Tenant',
    'gmail-activation': 'Aktivasi',
    'account-active': 'Akun Aktif',
    'gmail-credentials': 'Kredensial',
    dashboard: 'Beranda',
    employees: activeRole === 'employee' ? 'Profil Saya' : activeRole === 'manager' ? 'Tim Saya' : 'Karyawan (PIM)',
    organization: 'Organisasi',
    attendance: 'Kehadiran & Shift',
    leave: 'Cuti & Saldo',
    approvals: 'Persetujuan',
    reports: 'Laporan & Ekspor',
    settings: 'Pengaturan & Audit Log',
    'platform-admin': 'Platform Admin SaaS',
  };

  return (
    <>
      <WorkspaceShell
        currentScreen={screen}
        activeRole={activeRole}
        tenants={tenants}
        activeTenant={activeTenant}
        currentUser={currentUser}
        notifications={tNotifications}
        pendingApprovalsCount={pendingApprovalsCount}
        pageTitle={pageTitles[screen]}
        onNavigate={setScreen}
        onSwitchTenant={handleSwitchTenant}
        onSwitchRole={handleSwitchRole}
        onMarkNotificationRead={(id) =>
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
        }
        onLogout={() => {
          setScreen('login');
          setNotice('Anda telah keluar dari sesi.');
        }}
      >
        {screen === 'dashboard' && (
          <DashboardView
            activeRole={activeRole}
            activeTenant={activeTenant}
            currentUser={currentUser}
            employees={tEmployees}
            departments={tDepartments}
            attendance={tAttendance}
            leaves={tLeaves}
            corrections={tCorrections}
            balances={tBalances}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onNavigate={setScreen}
          />
        )}

        {screen === 'employees' && (
          <EmployeeManagementView
            activeRole={activeRole}
            activeTenant={activeTenant}
            currentUser={currentUser}
            employees={tEmployees}
            departments={tDepartments}
            positions={tPositions}
            locations={tLocations}
            shifts={tShifts}
            attendance={tAttendance}
            leaves={tLeaves}
            onAddEmployee={handleAddEmployee}
            onUpdateEmployeeJob={handleUpdateEmployeeJob}
            onAddDocument={handleAddDocument}
            onOffboardEmployee={handleOffboardEmployee}
          />
        )}

        {screen === 'organization' && (
          <OrganizationView
            departments={tDepartments}
            positions={tPositions}
            locations={tLocations}
            employees={tEmployees}
            onAddDepartment={handleAddDepartment}
            onDeleteDepartment={handleDeleteDepartment}
            onAddPosition={(name, departmentId, grade) => {
              if (!name.trim()) return { ok: false, error: 'Nama jabatan wajib diisi.' };
              const id = `pos-${Date.now()}`;
              setPositions((prev) => [...prev, { id, tenantId: activeTenant.id, name: name.trim(), departmentId, grade: grade || 'L3' }]);
              setNotice(`Jabatan ${name.trim()} ditambahkan.`);
              return { ok: true };
            }}
            onAddLocation={(name, address, timezone) => {
              if (!name.trim()) return { ok: false, error: 'Nama lokasi wajib diisi.' };
              const id = `loc-${Date.now()}`;
              setLocations((prev) => [...prev, { id, tenantId: activeTenant.id, name: name.trim(), address: address.trim(), timezone }]);
              setNotice(`Lokasi ${name.trim()} ditambahkan.`);
              return { ok: true };
            }}
          />
        )}

        {screen === 'attendance' && (
          <AttendanceView
            activeRole={activeRole}
            currentUser={currentUser}
            employees={tEmployees}
            records={tAttendance}
            corrections={tCorrections}
            shifts={tShifts}
            holidays={tHolidays}
            periods={tPeriods}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onSubmitCorrection={(payload) => {
              const target = tAttendance.find((a) => a.id === payload.attendanceId);
              if (!target || !currentUser) return { ok: false, error: 'Record tidak ditemukan.' };
              if (tCorrections.some((c) => c.employeeId === currentUser.id && c.workDate === target.workDate && c.status === 'Menunggu')) {
                return { ok: false, error: '409 CONFLICT: Sudah ada koreksi berstatus Menunggu untuk tanggal tersebut.' };
              }
              const cor: AttendanceCorrection = {
                id: `cor-${Date.now()}`,
                tenantId: activeTenant.id,
                attendanceId: target.id,
                employeeId: currentUser.id,
                employeeName: currentUser.name,
                workDate: target.workDate,
                originalCheckIn: target.checkIn,
                originalCheckOut: target.checkOut,
                requestedCheckIn: payload.requestedCheckIn,
                requestedCheckOut: payload.requestedCheckOut,
                reason: payload.reason,
                status: 'Menunggu',
                approverId: currentUser.managerId,
                submittedAt: nowStamp(),
              };
              setCorrections((prev) => [cor, ...prev]);
              setNotice('Pengajuan koreksi kehadiran berhasil dikirim.');
              return { ok: true };
            }}
            onAddShift={(shift) => {
              setShifts((prev) => [...prev, { ...shift, id: `shift-${Date.now()}`, tenantId: activeTenant.id }]);
              setNotice(`Shift ${shift.name} ditambahkan.`);
            }}
            onAddHoliday={(date, name) => {
              setHolidays((prev) => [...prev, { id: `hol-${Date.now()}`, tenantId: activeTenant.id, date, name }]);
              setNotice(`Hari libur ${name} (${date}) ditambahkan.`);
            }}
            onLockPeriod={(periodId) => {
              const period = tPeriods.find((p) => p.id === periodId);
              if (!period) return { ok: false, error: 'Periode tidak ditemukan.' };
              const hasPending = tCorrections.some(
                (c) => c.status === 'Menunggu' && c.workDate >= period.startDate && c.workDate <= period.endDate
              );
              if (hasPending) {
                return { ok: false, error: '409 CONFLICT: Tidak dapat mengunci periode karena masih ada koreksi berstatus Menunggu.' };
              }
              setPeriods((prev) =>
                prev.map((p) =>
                  p.id === periodId ? { ...p, status: 'Final', lockedBy: actorName, lockedAt: nowStamp() } : p
                )
              );
              appendAudit('PERIOD_LOCKED', 'AttendancePeriod', periodId, `Mengunci periode ${period.label}`, 'status: Draft', 'status: Final');
              setNotice(`Periode ${period.label} berhasil dikunci (Final).`);
              return { ok: true };
            }}
            onReopenPeriod={(periodId, reason) => {
              const period = tPeriods.find((p) => p.id === periodId);
              setPeriods((prev) =>
                prev.map((p) => (p.id === periodId ? { ...p, status: 'Draft', reopenReason: reason } : p))
              );
              appendAudit('PERIOD_REOPENED', 'AttendancePeriod', periodId, `Membuka kembali periode ${period?.label}: ${reason}`, 'status: Final', 'status: Draft');
              setNotice(`Periode ${period?.label} dibuka kembali.`);
            }}
          />
        )}

        {screen === 'leave' && (
          <LeaveView
            activeRole={activeRole}
            currentUser={currentUser}
            employees={tEmployees}
            leaveTypes={tLeaveTypes}
            balances={tBalances}
            leaves={tLeaves}
            holidays={tHolidays}
            onSubmitLeave={handleSubmitLeave}
            onCancelLeave={handleCancelLeave}
            onAdjustBalance={(employeeId, leaveTypeId, delta, reason) => {
              setBalances((prev) =>
                prev.map((b) =>
                  b.employeeId === employeeId && b.leaveTypeId === leaveTypeId
                    ? { ...b, adjustment: b.adjustment + delta }
                    : b
                )
              );
              appendAudit('LEAVE_BALANCE_ADJUSTED', 'LeaveBalance', employeeId, `Penyesuaian saldo (${delta > 0 ? `+${delta}` : delta} hari): ${reason}`);
              setNotice('Penyesuaian saldo cuti diterapkan & dicatat di Audit Log.');
            }}
          />
        )}

        {screen === 'approvals' && (
          <ApprovalsView
            activeRole={activeRole}
            currentUser={currentUser}
            employees={tEmployees}
            leaves={tLeaves}
            corrections={tCorrections}
            onDecideLeave={handleDecideLeave}
            onDecideCorrection={handleDecideCorrection}
          />
        )}

        {screen === 'reports' && (
          <ReportsView
            activeTenant={activeTenant}
            departments={tDepartments}
            employees={tEmployees}
            attendance={tAttendance}
            leaves={tLeaves}
            onExportLogged={(reportType, rowCount) => {
              appendAudit('REPORT_EXPORTED', 'Export', reportType, `Ekspor CSV laporan ${reportType} (${rowCount} baris)`);
              setNotice(`Ekspor CSV ${reportType} (${rowCount} baris) selesai diunduh.`);
            }}
          />
        )}

        {screen === 'settings' && (
          <SettingsAuditView
            activeRole={activeRole}
            activeTenant={activeTenant}
            employees={tEmployees}
            invitations={tInvitations}
            auditLogs={tAuditLogs}
            onInviteUser={(email, role) => {
              const inv: UserInvitation = {
                id: `inv-${Date.now()}`,
                tenantId: activeTenant.id,
                email,
                roles: [role],
                status: 'Menunggu',
                expiresAt: '01 Jan 2027 (72 jam)',
                invitedBy: actorName,
              };
              setInvitations((prev) => [inv, ...prev]);
              appendAudit('USER_INVITED', 'Invitation', inv.id, `Mengundang ${email} sebagai ${role}`);
              setNotice(`Undangan sekali pakai (72 jam) dikirim ke ${email}.`);
            }}
            onChangeEmployeeRole={(employeeId, newRole) => {
              const target = tEmployees.find((e) => e.id === employeeId);
              if (!target) return { ok: false, error: 'Karyawan tidak ditemukan.' };
              const adminCount = tEmployees.filter(
                (e) => e.systemRole === 'tenant_admin' && e.employmentStatus !== 'offboarded'
              ).length;
              if (target.systemRole === 'tenant_admin' && newRole !== 'tenant_admin' && adminCount <= 1) {
                return { ok: false, error: '409 LAST_ADMIN: Tenant harus memiliki minimal satu Tenant Admin aktif (AT-03).' };
              }
              setEmployees((prev) =>
                prev.map((e) => (e.id === employeeId ? { ...e, systemRole: newRole } : e))
              );
              appendAudit('ROLE_CHANGED', 'Membership', employeeId, `Mengubah role ${target.name}`, `role: ${target.systemRole}`, `role: ${newRole}`);
              setNotice(`Role ${target.name} diubah menjadi ${newRole}.`);
              return { ok: true };
            }}
          />
        )}

        {screen === 'platform-admin' && (
          <PlatformAdminView
            tenants={tenants}
            allEmployees={employees}
            onUpdateTenantSubscription={(tenantId, patch) => {
              setTenants((prev) =>
                prev.map((t) => (t.id === tenantId ? { ...t, ...patch } : t))
              );
              appendAudit(
                'TENANT_SUBSCRIPTION_UPDATED',
                'Tenant',
                tenantId,
                `Platform Admin mengubah paket/status tenant`,
                undefined,
                `plan: ${patch.plan}, status: ${patch.status}, limit: ${patch.employeeLimit}`,
                tenantId
              );
              setNotice(`Status/paket tenant berhasil diperbarui (${patch.plan.toUpperCase()} • ${patch.status}).`);
            }}
          />
        )}
      </WorkspaceShell>
      {toast}
    </>
  );
}
