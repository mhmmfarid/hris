import { useCallback, useEffect, useMemo, useState } from 'react';
import { createInitialSeedData, TODAY_ISO, type HrisDataState } from '../data/seedData';
import { formatJam, formatRentangTanggal } from '../lib/format';
import {
  calculateAttendanceMetrics,
  canDecideRequest,
  canLockAttendancePeriod,
  filterByTenant,
  validateLeaveSubmission,
} from '../lib/hrisRules';
import type {
  AttendanceRecord,
  AuditLogEntry,
  DataViewState,
  DemoUser,
  Employee,
  EmploymentStatus,
  NavSection,
  RoleCode,
  ToastMessage,
} from '../types/hris';

const STORAGE_KEY = 'kerjarapi_hris_state_v1';
const THEME_KEY = 'kerjarapi_hris_theme';

interface PersistedBundle {
  data: HrisDataState;
  activeTenantId: string;
  activeUserId: string;
}

function loadInitialBundle(): PersistedBundle {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedBundle;
      if (parsed?.data?.tenants?.length && parsed.activeTenantId && parsed.activeUserId) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed data if storage is unavailable or corrupt
  }
  const seed = createInitialSeedData();
  return {
    data: seed,
    activeTenantId: 't-maju',
    activeUserId: 'u-rina',
  };
}

function readQueryViewState(): DataViewState {
  if (typeof window === 'undefined') return 'ready';
  const params = new URLSearchParams(window.location.search);
  const vs = params.get('viewState');
  if (vs === 'loading' || vs === 'empty' || vs === 'error') return vs;
  return 'ready';
}

export function useHrisStore() {
  const [bundle, setBundle] = useState<PersistedBundle>(loadInitialBundle);
  const [activeSection, setActiveSection] = useState<NavSection>('beranda');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [selectedApprovalKey, setSelectedApprovalKey] = useState<string | null>(null);
  const [viewState, setViewState] = useState<DataViewState>(readQueryViewState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
    } catch {
      // Ignore quota errors
    }
  }, [bundle]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  const pushToast = useCallback((text: string, variant: 'default' | 'error' = 'default') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeTenant = useMemo(
    () => bundle.data.tenants.find((t) => t.id === bundle.activeTenantId) ?? bundle.data.tenants[0],
    [bundle]
  );

  const tenantUsers = useMemo(
    () => filterByTenant(bundle.data.users, activeTenant.id),
    [bundle.data.users, activeTenant.id]
  );

  const activeUser: DemoUser = useMemo(
    () => tenantUsers.find((u) => u.id === bundle.activeUserId) ?? tenantUsers[0],
    [tenantUsers, bundle.activeUserId]
  );

  const isAdmin = activeUser.roles.includes('tenant_admin');
  const isHr = activeUser.roles.includes('hr') || isAdmin;
  const isManager = activeUser.roles.includes('manager');

  // Tenant-scoped slices (SRS NFR-03 strict tenant isolation)
  const departments = useMemo(
    () => filterByTenant(bundle.data.departments, activeTenant.id),
    [bundle.data.departments, activeTenant.id]
  );
  const positions = useMemo(
    () => filterByTenant(bundle.data.positions, activeTenant.id),
    [bundle.data.positions, activeTenant.id]
  );
  const locations = useMemo(
    () => filterByTenant(bundle.data.locations, activeTenant.id),
    [bundle.data.locations, activeTenant.id]
  );
  const shifts = useMemo(
    () => filterByTenant(bundle.data.shifts, activeTenant.id),
    [bundle.data.shifts, activeTenant.id]
  );
  const allTenantEmployees = useMemo(
    () => filterByTenant(bundle.data.employees, activeTenant.id),
    [bundle.data.employees, activeTenant.id]
  );
  const attendanceRecords = useMemo(
    () => filterByTenant(bundle.data.attendanceRecords, activeTenant.id),
    [bundle.data.attendanceRecords, activeTenant.id]
  );
  const attendanceCorrections = useMemo(
    () => filterByTenant(bundle.data.attendanceCorrections, activeTenant.id),
    [bundle.data.attendanceCorrections, activeTenant.id]
  );
  const attendancePeriods = useMemo(
    () => filterByTenant(bundle.data.attendancePeriods, activeTenant.id),
    [bundle.data.attendancePeriods, activeTenant.id]
  );
  const leaveTypes = useMemo(
    () => filterByTenant(bundle.data.leaveTypes, activeTenant.id),
    [bundle.data.leaveTypes, activeTenant.id]
  );
  const leaveBalances = useMemo(
    () => filterByTenant(bundle.data.leaveBalances, activeTenant.id),
    [bundle.data.leaveBalances, activeTenant.id]
  );
  const leaveRequests = useMemo(
    () => filterByTenant(bundle.data.leaveRequests, activeTenant.id),
    [bundle.data.leaveRequests, activeTenant.id]
  );
  const holidays = useMemo(
    () => filterByTenant(bundle.data.holidays, activeTenant.id),
    [bundle.data.holidays, activeTenant.id]
  );
  const auditLogs = useMemo(
    () => filterByTenant(bundle.data.auditLogs, activeTenant.id),
    [bundle.data.auditLogs, activeTenant.id]
  );

  // Role-scoped visible employees per PRD 2.1
  const visibleEmployees = useMemo(() => {
    if (isHr) return allTenantEmployees;
    if (isManager) {
      return allTenantEmployees.filter(
        (e) => e.managerId === activeUser.employeeId || e.id === activeUser.employeeId
      );
    }
    return allTenantEmployees.filter((e) => e.id === activeUser.employeeId);
  }, [allTenantEmployees, isHr, isManager, activeUser.employeeId]);

  const appendAudit = (
    data: HrisDataState,
    tenantId: string,
    actor: DemoUser,
    action: string,
    subject: string,
    detail: string
  ): AuditLogEntry[] => {
    const roleLabel = actor.roles.includes('tenant_admin')
      ? 'Tenant Admin'
      : actor.roles.includes('hr')
        ? 'HR'
        : actor.roles.includes('manager')
          ? 'Manager'
          : 'Karyawan';
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tenantId,
      actorName: actor.name,
      actorRole: roleLabel,
      action,
      subject,
      detail,
      createdAt: '22 Des 2026, baru saja',
    };
    return [entry, ...data.auditLogs];
  };

  const clearListFilterParams = () => {
    const params = new URLSearchParams(window.location.search);
    params.delete('q');
    params.delete('dept');
    params.delete('status');
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  };

  // Switch active tenant with short realistic skeleton transition
  const switchTenant = useCallback((tenantId: string) => {
    clearListFilterParams();
    setViewState('loading');
    setBundle((prev) => {
      const nextUsers = filterByTenant(prev.data.users, tenantId);
      return {
        ...prev,
        activeTenantId: tenantId,
        activeUserId: nextUsers[0]?.id ?? prev.activeUserId,
      };
    });
    setSelectedEmployeeId(null);
    setSelectedApprovalKey(null);
    setActiveSection('beranda');
    window.setTimeout(() => setViewState('ready'), 260);
  }, []);

  const switchUser = useCallback((userId: string) => {
    clearListFilterParams();
    setBundle((prev) => ({ ...prev, activeUserId: userId }));
    setSelectedEmployeeId(null);
    setSelectedApprovalKey(null);
    setActiveSection('beranda');
  }, []);

  const triggerReload = useCallback(() => {
    setViewState('loading');
    window.setTimeout(() => setViewState('ready'), 300);
  }, []);

  const resetDemoData = useCallback(() => {
    const seed = createInitialSeedData();
    setBundle({
      data: seed,
      activeTenantId: 't-maju',
      activeUserId: 'u-rina',
    });
    setSelectedEmployeeId(null);
    setSelectedApprovalKey(null);
    setActiveSection('beranda');
    pushToast('Data contoh dikembalikan ke kondisi awal');
  }, [pushToast]);

  // --- CHECK-IN / CHECK-OUT (SRS FR-008) ---
  const performCheckIn = useCallback(
    (customTimeHHmm?: string): { ok: boolean; message?: string } => {
      const emp = allTenantEmployees.find((e) => e.id === activeUser.employeeId);
      if (!emp || emp.employmentStatus === 'offboarded') {
        return { ok: false, message: 'Akun tidak terhubung ke profil karyawan aktif.' };
      }

      const existing = attendanceRecords.find(
        (r) => r.employeeId === emp.id && r.workDate === TODAY_ISO
      );
      if (existing?.status === 'cuti') {
        return { ok: false, message: 'Tidak dapat check-in karena Anda sedang cuti yang disetujui.' };
      }
      if (existing?.checkIn) {
        return { ok: false, message: 'Anda sudah melakukan check-in hari ini.' };
      }

      const shift = shifts.find((s) => s.id === emp.shiftId);
      if (!shift) {
        return { ok: false, message: 'Belum ada jadwal shift untuk hari ini.' };
      }

      const nowTime = customTimeHHmm ?? '08:54';
      const metrics = calculateAttendanceMetrics(shift, nowTime, undefined);
      const newRecord: AttendanceRecord = {
        id: `att-${emp.id}-${TODAY_ISO}`,
        tenantId: activeTenant.id,
        employeeId: emp.id,
        workDate: TODAY_ISO,
        shiftId: shift.id,
        shiftName: shift.name,
        scheduledStart: shift.startTime,
        scheduledEnd: shift.endTime,
        breakStart: shift.breakStart,
        breakEnd: shift.breakEnd,
        breakMinutes: shift.breakMinutes,
        lateToleranceMinutes: shift.lateToleranceMinutes,
        checkIn: nowTime,
        lateMinutes: metrics.lateMinutes,
        workedMinutes: 0,
        status: metrics.lateMinutes > 0 ? 'terlambat' : 'hadir',
        source: 'web',
      };

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          attendanceRecords: [newRecord, ...prev.data.attendanceRecords],
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Check-in kehadiran',
            `${emp.fullName} (${TODAY_ISO})`,
            `Check-in tercatat pukul ${formatJam(nowTime)}`
          ),
        },
      }));
      pushToast(`Check-in tercatat pukul ${formatJam(nowTime)}`);
      return { ok: true };
    },
    [allTenantEmployees, activeUser, attendanceRecords, shifts, activeTenant.id, pushToast]
  );

  const performCheckOut = useCallback(
    (customTimeHHmm?: string): { ok: boolean; message?: string } => {
      const emp = allTenantEmployees.find((e) => e.id === activeUser.employeeId);
      if (!emp) return { ok: false, message: 'Profil karyawan tidak ditemukan.' };

      const existing = attendanceRecords.find(
        (r) => r.employeeId === emp.id && r.workDate === TODAY_ISO
      );
      if (!existing || !existing.checkIn) {
        return { ok: false, message: 'Anda belum melakukan check-in hari ini.' };
      }
      if (existing.checkOut) {
        return { ok: false, message: 'Check-out hari ini sudah tercatat.' };
      }

      const outTime = customTimeHHmm ?? '17:06';
      const metrics = calculateAttendanceMetrics(
        {
          startTime: existing.scheduledStart,
          endTime: existing.scheduledEnd,
          breakMinutes: existing.breakMinutes,
          lateToleranceMinutes: existing.lateToleranceMinutes,
        },
        existing.checkIn,
        outTime
      );

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          attendanceRecords: prev.data.attendanceRecords.map((r) =>
            r.id === existing.id
              ? {
                  ...r,
                  checkOut: outTime,
                  lateMinutes: metrics.lateMinutes,
                  workedMinutes: metrics.workedMinutes,
                  status: metrics.status,
                }
              : r
          ),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Check-out kehadiran',
            `${emp.fullName} (${TODAY_ISO})`,
            `Check-out tercatat pukul ${formatJam(outTime)}`
          ),
        },
      }));
      pushToast(`Check-out tercatat pukul ${formatJam(outTime)}`);
      return { ok: true };
    },
    [allTenantEmployees, activeUser, attendanceRecords, activeTenant.id, pushToast]
  );

  // --- EMPLOYEE CRUD & OFFBOARDING (SRS FR-005 / BR-05) ---
  const addEmployee = useCallback(
    (input: {
      employeeNo: string;
      fullName: string;
      workEmail: string;
      phone: string;
      joinDate: string;
      departmentId: string;
      positionId: string;
      locationId: string;
      managerId?: string;
      shiftId: string;
      employmentStatus: Exclude<EmploymentStatus, 'offboarded'>;
      contractEndDate?: string;
    }): { ok: boolean; error?: string; employeeId?: string } => {
      const activeCount = allTenantEmployees.filter((e) => e.employmentStatus !== 'offboarded').length;
      if (activeCount >= activeTenant.employeeLimit) {
        return {
          ok: false,
          error: `Kuota paket ${activeTenant.plan} (${activeTenant.employeeLimit} karyawan aktif) sudah penuh.`,
        };
      }

      const duplicateNo = allTenantEmployees.some(
        (e) => e.employeeNo.trim().toLowerCase() === input.employeeNo.trim().toLowerCase()
      );
      if (duplicateNo) {
        return {
          ok: false,
          error: `Nomor karyawan ${input.employeeNo} sudah digunakan di perusahaan ini.`,
        };
      }

      const newId = `e-${Date.now()}`;
      const newEmployee: Employee = {
        id: newId,
        tenantId: activeTenant.id,
        employeeNo: input.employeeNo.trim(),
        fullName: input.fullName.trim(),
        workEmail: input.workEmail.trim(),
        phone: input.phone.trim(),
        joinDate: input.joinDate,
        departmentId: input.departmentId,
        positionId: input.positionId,
        locationId: input.locationId,
        managerId: input.managerId || undefined,
        shiftId: input.shiftId,
        employmentStatus: input.employmentStatus,
        contracts: [
          {
            id: `c-${Date.now()}`,
            type:
              input.employmentStatus === 'permanent'
                ? 'PKWTT'
                : input.employmentStatus === 'contract'
                  ? 'PKWT'
                  : 'Percobaan',
            startDate: input.joinDate,
            endDate: input.contractEndDate || undefined,
          },
        ],
        documents: [],
        histories: [
          {
            id: `h-${Date.now()}`,
            effectiveDate: input.joinDate,
            summary: 'Profil karyawan dibuat',
            detail: `Nomor karyawan ${input.employeeNo.trim()}`,
            actorName: activeUser.name,
          },
        ],
      };

      const defaultAnnualLeave = leaveTypes.find((lt) =>
        lt.name.toLowerCase().includes('tahunan')
      );

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          employees: [newEmployee, ...prev.data.employees],
          leaveBalances: defaultAnnualLeave
            ? [
                ...prev.data.leaveBalances,
                {
                  id: `lb-${newId}`,
                  tenantId: activeTenant.id,
                  employeeId: newId,
                  leaveTypeId: defaultAnnualLeave.id,
                  periodYear: 2026,
                  entitled: defaultAnnualLeave.defaultEntitlement,
                  adjustment: 0,
                  used: 0,
                  pending: 0,
                },
              ]
            : prev.data.leaveBalances,
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Tambah karyawan',
            `${newEmployee.fullName} (${newEmployee.employeeNo})`,
            'Profil baru ditambahkan beserta saldo cuti tahunan.'
          ),
        },
      }));
      pushToast('Karyawan ditambahkan');
      return { ok: true, employeeId: newId };
    },
    [allTenantEmployees, activeTenant, activeUser, leaveTypes, pushToast]
  );

  const offboardEmployee = useCallback(
    (employeeId: string, reason: string, replacementManagerId?: string): { ok: boolean; error?: string } => {
      const target = allTenantEmployees.find((e) => e.id === employeeId);
      if (!target) return { ok: false, error: 'Karyawan tidak ditemukan.' };

      const subordinates = allTenantEmployees.filter(
        (e) => e.managerId === employeeId && e.employmentStatus !== 'offboarded'
      );
      if (subordinates.length > 0 && !replacementManagerId) {
        return {
          ok: false,
          error: `Karyawan ini memiliki ${subordinates.length} bawahan langsung. Pilih atasan pengganti terlebih dahulu.`,
        };
      }

      setBundle((prev) => {
        // Cancel pending leave requests & release reserved balance (SRS BR-05)
        const pendingLeaves = prev.data.leaveRequests.filter(
          (lr) => lr.tenantId === activeTenant.id && lr.employeeId === employeeId && lr.status === 'menunggu'
        );

        const updatedBalances = prev.data.leaveBalances.map((lb) => {
          const cancelledDays = pendingLeaves
            .filter((pl) => pl.employeeId === lb.employeeId && pl.leaveTypeId === lb.leaveTypeId)
            .reduce((sum, pl) => sum + pl.workingDays, 0);
          return cancelledDays > 0
            ? { ...lb, pending: Math.max(0, lb.pending - cancelledDays) }
            : lb;
        });

        return {
          ...prev,
          data: {
            ...prev.data,
            employees: prev.data.employees.map((e) => {
              if (e.id === employeeId) {
                return {
                  ...e,
                  employmentStatus: 'offboarded',
                  offboardDate: TODAY_ISO,
                  offboardReason: reason,
                  histories: [
                    {
                      id: `h-off-${Date.now()}`,
                      effectiveDate: TODAY_ISO,
                      summary: 'Offboarding selesai',
                      detail: reason,
                      actorName: activeUser.name,
                    },
                    ...e.histories,
                  ],
                };
              }
              if (replacementManagerId && e.managerId === employeeId) {
                return { ...e, managerId: replacementManagerId };
              }
              return e;
            }),
            leaveRequests: prev.data.leaveRequests.map((lr) =>
              lr.employeeId === employeeId && lr.status === 'menunggu'
                ? { ...lr, status: 'dibatalkan', decisionNote: 'Dibatalkan otomatis saat offboarding.' }
                : lr
            ),
            leaveBalances: updatedBalances,
            users: prev.data.users.map((u) =>
              u.employeeId === employeeId ? { ...u, active: false } : u
            ),
            auditLogs: appendAudit(
              prev.data,
              activeTenant.id,
              activeUser,
              'Offboarding karyawan',
              `${target.fullName} (${target.employeeNo})`,
              `Status diubah ke Nonaktif. Alasan: ${reason}`
            ),
          },
        };
      });

      pushToast(`Offboarding ${target.fullName} selesai`);
      return { ok: true };
    },
    [allTenantEmployees, activeTenant.id, activeUser, pushToast]
  );

  // --- LEAVE REQUEST & APPROVAL (SRS FR-010 / FR-011) ---
  const submitLeaveRequest = useCallback(
    (input: {
      leaveTypeId: string;
      startDate: string;
      endDate: string;
      reason: string;
    }): { ok: boolean; error?: string } => {
      const empId = activeUser.employeeId;
      if (!empId) return { ok: false, error: 'Akun tidak terhubung ke profil karyawan.' };
      const emp = allTenantEmployees.find((e) => e.id === empId);
      if (!emp) return { ok: false, error: 'Profil karyawan tidak ditemukan.' };

      const balance = leaveBalances.find(
        (lb) => lb.employeeId === empId && lb.leaveTypeId === input.leaveTypeId
      );
      if (!balance) {
        return { ok: false, error: 'Saldo untuk jenis cuti ini belum diatur oleh HR.' };
      }

      const myExisting = leaveRequests.filter((lr) => lr.employeeId === empId);
      const check = validateLeaveSubmission({
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason,
        holidayDates: holidays.map((h) => h.date),
        balance,
        existingRequests: myExisting,
      });

      if (!check.valid) {
        return { ok: false, error: check.message };
      }

      const newReq = {
        id: `lr-${Date.now()}`,
        tenantId: activeTenant.id,
        employeeId: empId,
        leaveTypeId: input.leaveTypeId,
        startDate: input.startDate,
        endDate: input.endDate,
        workingDays: check.workingDays,
        reason: input.reason.trim(),
        status: 'menunggu' as const,
        submittedAt: '22 Des 2026, baru saja',
        approverId: emp.managerId,
      };

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          leaveRequests: [newReq, ...prev.data.leaveRequests],
          leaveBalances: prev.data.leaveBalances.map((lb) =>
            lb.id === balance.id ? { ...lb, pending: lb.pending + check.workingDays } : lb
          ),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Pengajuan cuti',
            `${emp.fullName} (${formatRentangTanggal(input.startDate, input.endDate)})`,
            `Reservasi ${check.workingDays} hari kerja.`
          ),
        },
      }));
      pushToast('Cuti diajukan');
      return { ok: true };
    },
    [activeUser, allTenantEmployees, leaveBalances, leaveRequests, holidays, activeTenant.id, pushToast]
  );

  const cancelLeaveRequest = useCallback(
    (leaveRequestId: string) => {
      const req = leaveRequests.find((lr) => lr.id === leaveRequestId);
      if (!req || (req.status !== 'menunggu' && req.status !== 'disetujui')) return;

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          leaveRequests: prev.data.leaveRequests.map((lr) =>
            lr.id === leaveRequestId ? { ...lr, status: 'dibatalkan' } : lr
          ),
          leaveBalances: prev.data.leaveBalances.map((lb) => {
            if (lb.employeeId === req.employeeId && lb.leaveTypeId === req.leaveTypeId) {
              if (req.status === 'menunggu') {
                return { ...lb, pending: Math.max(0, lb.pending - req.workingDays) };
              }
              return { ...lb, used: Math.max(0, lb.used - req.workingDays) };
            }
            return lb;
          }),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Pembatalan cuti',
            formatRentangTanggal(req.startDate, req.endDate),
            `Saldo ${req.workingDays} hari dikembalikan.`
          ),
        },
      }));
      pushToast('Pengajuan cuti dibatalkan');
    },
    [leaveRequests, activeTenant.id, activeUser, pushToast]
  );

  const decideLeaveRequest = useCallback(
    (leaveRequestId: string, decision: 'disetujui' | 'ditolak', note?: string): { ok: boolean; error?: string } => {
      const req = leaveRequests.find((lr) => lr.id === leaveRequestId);
      if (!req) return { ok: false, error: 'Pengajuan cuti tidak ditemukan.' };
      if (req.status !== 'menunggu') return { ok: false, error: 'Pengajuan ini sudah diputuskan sebelumnya.' };

      const requester = allTenantEmployees.find((e) => e.id === req.employeeId);
      const authCheck = canDecideRequest({
        actorRoles: activeUser.roles,
        actorEmployeeId: activeUser.employeeId,
        requesterEmployeeId: req.employeeId,
        requesterManagerId: requester?.managerId,
      });
      if (!authCheck.allowed) {
        return { ok: false, error: authCheck.reason };
      }

      if (decision === 'ditolak' && !note?.trim()) {
        return { ok: false, error: 'Catatan penolakan wajib diisi.' };
      }

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          leaveRequests: prev.data.leaveRequests.map((lr) =>
            lr.id === leaveRequestId
              ? {
                  ...lr,
                  status: decision,
                  decidedBy: activeUser.name,
                  decidedAt: '22 Des 2026, baru saja',
                  decisionNote: note?.trim() || undefined,
                }
              : lr
          ),
          leaveBalances: prev.data.leaveBalances.map((lb) => {
            if (lb.employeeId === req.employeeId && lb.leaveTypeId === req.leaveTypeId) {
              if (decision === 'disetujui') {
                return {
                  ...lb,
                  pending: Math.max(0, lb.pending - req.workingDays),
                  used: lb.used + req.workingDays,
                };
              }
              return {
                ...lb,
                pending: Math.max(0, lb.pending - req.workingDays),
              };
            }
            return lb;
          }),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            decision === 'disetujui' ? 'Persetujuan cuti' : 'Penolakan cuti',
            `${requester?.fullName ?? 'Karyawan'} (${formatRentangTanggal(req.startDate, req.endDate)})`,
            decision === 'disetujui'
              ? `Disetujui (${req.workingDays} hari kerja).`
              : `Ditolak: ${note?.trim()}. Reservasi saldo dilepas.`
          ),
        },
      }));
      pushToast(decision === 'disetujui' ? 'Cuti disetujui' : 'Cuti ditolak');
      return { ok: true };
    },
    [leaveRequests, allTenantEmployees, activeUser, activeTenant.id, pushToast]
  );

  // --- ATTENDANCE CORRECTION & PERIOD LOCK (SRS FR-009) ---
  const submitAttendanceCorrection = useCallback(
    (input: {
      workDate: string;
      requestedCheckIn?: string;
      requestedCheckOut?: string;
      reason: string;
    }): { ok: boolean; error?: string } => {
      const empId = activeUser.employeeId;
      if (!empId) return { ok: false, error: 'Akun tidak terhubung ke karyawan.' };

      const lockedPeriod = attendancePeriods.find(
        (p) => p.status === 'final' && input.workDate >= p.startDate && input.workDate <= p.endDate
      );
      if (lockedPeriod) {
        return {
          ok: false,
          error: `Periode ${lockedPeriod.label} sudah Final dan tidak dapat dikoreksi.`,
        };
      }

      if (!input.requestedCheckIn && !input.requestedCheckOut) {
        return { ok: false, error: 'Isi minimal satu waktu usulan (masuk atau pulang).' };
      }
      if (input.requestedCheckIn && input.requestedCheckOut && input.requestedCheckOut <= input.requestedCheckIn) {
        return { ok: false, error: 'Jam pulang harus lebih akhir daripada jam masuk.' };
      }
      if (!input.reason.trim()) {
        return { ok: false, error: 'Alasan koreksi wajib diisi.' };
      }

      const duplicate = attendanceCorrections.some(
        (c) => c.employeeId === empId && c.workDate === input.workDate && c.status === 'menunggu'
      );
      if (duplicate) {
        return { ok: false, error: 'Sudah ada koreksi menunggu untuk tanggal tersebut.' };
      }

      const orig = attendanceRecords.find(
        (r) => r.employeeId === empId && r.workDate === input.workDate
      );

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          attendanceCorrections: [
            {
              id: `cor-${Date.now()}`,
              tenantId: activeTenant.id,
              employeeId: empId,
              workDate: input.workDate,
              originalCheckIn: orig?.checkIn,
              originalCheckOut: orig?.checkOut,
              requestedCheckIn: input.requestedCheckIn || orig?.checkIn,
              requestedCheckOut: input.requestedCheckOut || orig?.checkOut,
              reason: input.reason.trim(),
              status: 'menunggu',
              submittedAt: '22 Des 2026, baru saja',
            },
            ...prev.data.attendanceCorrections,
          ],
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Pengajuan koreksi kehadiran',
            `${activeUser.name} (${input.workDate})`,
            input.reason.trim()
          ),
        },
      }));
      pushToast('Koreksi kehadiran diajukan');
      return { ok: true };
    },
    [activeUser, attendancePeriods, attendanceCorrections, attendanceRecords, activeTenant.id, pushToast]
  );

  const decideCorrection = useCallback(
    (correctionId: string, decision: 'disetujui' | 'ditolak', note?: string): { ok: boolean; error?: string } => {
      const cor = attendanceCorrections.find((c) => c.id === correctionId);
      if (!cor) return { ok: false, error: 'Pengajuan koreksi tidak ditemukan.' };
      if (cor.status !== 'menunggu') return { ok: false, error: 'Koreksi ini sudah diputuskan.' };

      const requester = allTenantEmployees.find((e) => e.id === cor.employeeId);
      const authCheck = canDecideRequest({
        actorRoles: activeUser.roles,
        actorEmployeeId: activeUser.employeeId,
        requesterEmployeeId: cor.employeeId,
        requesterManagerId: requester?.managerId,
      });
      if (!authCheck.allowed) {
        return { ok: false, error: authCheck.reason };
      }
      if (decision === 'ditolak' && !note?.trim()) {
        return { ok: false, error: 'Catatan penolakan wajib diisi.' };
      }

      setBundle((prev) => {
        let updatedRecords = prev.data.attendanceRecords;
        if (decision === 'disetujui') {
          const existing = prev.data.attendanceRecords.find(
            (r) => r.tenantId === activeTenant.id && r.employeeId === cor.employeeId && r.workDate === cor.workDate
          );
          if (existing) {
            const metrics = calculateAttendanceMetrics(
              {
                startTime: existing.scheduledStart,
                endTime: existing.scheduledEnd,
                breakMinutes: existing.breakMinutes,
                lateToleranceMinutes: existing.lateToleranceMinutes,
              },
              cor.requestedCheckIn ?? existing.checkIn,
              cor.requestedCheckOut ?? existing.checkOut
            );
            updatedRecords = prev.data.attendanceRecords.map((r) =>
              r.id === existing.id
                ? {
                    ...r,
                    checkIn: cor.requestedCheckIn ?? r.checkIn,
                    checkOut: cor.requestedCheckOut ?? r.checkOut,
                    lateMinutes: metrics.lateMinutes,
                    workedMinutes: metrics.workedMinutes,
                    status: metrics.status,
                  }
                : r
            );
          }
        }

        return {
          ...prev,
          data: {
            ...prev.data,
            attendanceRecords: updatedRecords,
            attendanceCorrections: prev.data.attendanceCorrections.map((c) =>
              c.id === correctionId
                ? {
                    ...c,
                    status: decision,
                    decidedBy: activeUser.name,
                    decidedAt: '22 Des 2026, baru saja',
                    decisionNote: note?.trim() || undefined,
                  }
                : c
            ),
            auditLogs: appendAudit(
              prev.data,
              activeTenant.id,
              activeUser,
              decision === 'disetujui' ? 'Persetujuan koreksi kehadiran' : 'Penolakan koreksi kehadiran',
              `${requester?.fullName ?? 'Karyawan'} (${cor.workDate})`,
              decision === 'disetujui'
                ? 'Kehadiran dihitung ulang sesuai usulan.'
                : `Ditolak: ${note?.trim()}`
            ),
          },
        };
      });

      pushToast(decision === 'disetujui' ? 'Koreksi disetujui' : 'Koreksi ditolak');
      return { ok: true };
    },
    [attendanceCorrections, allTenantEmployees, activeUser, activeTenant.id, pushToast]
  );

  const togglePeriodLock = useCallback(
    (periodId: string, reopenReason?: string): { ok: boolean; error?: string } => {
      const period = attendancePeriods.find((p) => p.id === periodId);
      if (!period) return { ok: false, error: 'Periode tidak ditemukan.' };

      if (period.status === 'draft') {
        const pendingCount = attendanceCorrections.filter(
          (c) => c.status === 'menunggu' && c.workDate >= period.startDate && c.workDate <= period.endDate
        ).length;
        const lockCheck = canLockAttendancePeriod(pendingCount);
        if (!lockCheck.allowed) {
          return { ok: false, error: lockCheck.message };
        }
      } else if (!reopenReason?.trim()) {
        return { ok: false, error: 'Alasan membuka kembali periode wajib diisi.' };
      }

      const nextStatus = period.status === 'draft' ? 'final' : 'draft';
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          attendancePeriods: prev.data.attendancePeriods.map((p) =>
            p.id === periodId
              ? {
                  ...p,
                  status: nextStatus,
                  lockedBy: nextStatus === 'final' ? activeUser.name : undefined,
                  lockedAt: nextStatus === 'final' ? '22 Des 2026, baru saja' : undefined,
                  reopenReason: nextStatus === 'draft' ? reopenReason?.trim() : undefined,
                }
              : p
          ),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            nextStatus === 'final' ? 'Kunci periode kehadiran' : 'Buka kembali periode kehadiran',
            period.label,
            nextStatus === 'final'
              ? 'Periode dikunci menjadi Final.'
              : `Dibuka kembali. Alasan: ${reopenReason?.trim()}`
          ),
        },
      }));
      pushToast(nextStatus === 'final' ? `Periode ${period.label} dikunci` : `Periode ${period.label} dibuka kembali`);
      return { ok: true };
    },
    [attendancePeriods, attendanceCorrections, activeTenant.id, activeUser, pushToast]
  );

  // --- ORGANIZATION CRUD (SRS FR-004) ---
  const addDepartment = useCallback(
    (name: string): { ok: boolean; error?: string } => {
      const clean = name.trim();
      if (!clean) return { ok: false, error: 'Nama departemen wajib diisi.' };
      if (departments.some((d) => d.name.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: `Departemen "${clean}" sudah ada.` };
      }
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          departments: [...prev.data.departments, { id: `d-${Date.now()}`, tenantId: activeTenant.id, name: clean }],
          auditLogs: appendAudit(prev.data, activeTenant.id, activeUser, 'Tambah departemen', clean, 'Departemen baru ditambahkan.'),
        },
      }));
      pushToast('Departemen ditambahkan');
      return { ok: true };
    },
    [departments, activeTenant.id, activeUser, pushToast]
  );

  const deleteDepartment = useCallback(
    (departmentId: string): { ok: boolean; error?: string } => {
      const inUseCount = allTenantEmployees.filter(
        (e) => e.departmentId === departmentId && e.employmentStatus !== 'offboarded'
      ).length;
      if (inUseCount > 0) {
        return {
          ok: false,
          error: `Departemen masih memiliki ${inUseCount} karyawan aktif. Pindahkan karyawan terlebih dahulu.`,
        };
      }
      const target = departments.find((d) => d.id === departmentId);
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          departments: prev.data.departments.filter((d) => d.id !== departmentId),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Hapus departemen',
            target?.name ?? departmentId,
            'Departemen kosong dihapus.'
          ),
        },
      }));
      pushToast('Departemen dihapus');
      return { ok: true };
    },
    [allTenantEmployees, departments, activeTenant.id, activeUser, pushToast]
  );

  const addPosition = useCallback(
    (name: string, departmentId: string, grade: string): { ok: boolean; error?: string } => {
      const clean = name.trim();
      if (!clean || !departmentId) return { ok: false, error: 'Nama jabatan dan departemen wajib diisi.' };
      if (positions.some((p) => p.departmentId === departmentId && p.name.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: 'Jabatan dengan nama tersebut sudah ada di departemen ini.' };
      }
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          positions: [
            ...prev.data.positions,
            { id: `p-${Date.now()}`, tenantId: activeTenant.id, name: clean, departmentId, grade: grade.trim() || undefined },
          ],
          auditLogs: appendAudit(prev.data, activeTenant.id, activeUser, 'Tambah jabatan', clean, `Grade ${grade || '—'}`),
        },
      }));
      pushToast('Jabatan ditambahkan');
      return { ok: true };
    },
    [positions, activeTenant.id, activeUser, pushToast]
  );

  const addLocation = useCallback(
    (name: string, address: string, timezone: string): { ok: boolean; error?: string } => {
      const clean = name.trim();
      if (!clean || !address.trim()) return { ok: false, error: 'Nama lokasi dan alamat wajib diisi.' };
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          locations: [
            ...prev.data.locations,
            { id: `l-${Date.now()}`, tenantId: activeTenant.id, name: clean, address: address.trim(), timezone },
          ],
          auditLogs: appendAudit(prev.data, activeTenant.id, activeUser, 'Tambah lokasi kerja', clean, timezone),
        },
      }));
      pushToast('Lokasi kerja ditambahkan');
      return { ok: true };
    },
    [activeTenant.id, activeUser, pushToast]
  );

  // --- SETTINGS: ROLE UPDATE WITH LAST_ADMIN PROTECTION (SRS AT-03) ---
  const updateUserRoles = useCallback(
    (userId: string, nextRoles: RoleCode[]): { ok: boolean; error?: string } => {
      if (nextRoles.length === 0) {
        return { ok: false, error: 'Pengguna harus memiliki minimal satu peran.' };
      }
      const target = tenantUsers.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Pengguna tidak ditemukan.' };

      const activeAdmins = tenantUsers.filter((u) => u.active && u.roles.includes('tenant_admin'));
      if (
        target.roles.includes('tenant_admin') &&
        !nextRoles.includes('tenant_admin') &&
        activeAdmins.length <= 1
      ) {
        return {
          ok: false,
          error: 'Perusahaan harus memiliki minimal satu Tenant Admin aktif (LAST_ADMIN).',
        };
      }

      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          users: prev.data.users.map((u) => (u.id === userId ? { ...u, roles: nextRoles } : u)),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Ubah peran pengguna',
            target.name,
            `Peran: ${target.roles.join(', ')} → ${nextRoles.join(', ')}`
          ),
        },
      }));
      pushToast(`Peran ${target.name} diperbarui`);
      return { ok: true };
    },
    [tenantUsers, activeTenant.id, activeUser, pushToast]
  );

  const updateCompanyProfile = useCallback(
    (name: string, address: string, timezone: string) => {
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          tenants: prev.data.tenants.map((t) =>
            t.id === activeTenant.id ? { ...t, name: name.trim(), address: address.trim(), timezone } : t
          ),
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Perbarui profil perusahaan',
            name.trim(),
            `Zona waktu ${timezone}`
          ),
        },
      }));
      pushToast('Profil perusahaan disimpan');
    },
    [activeTenant.id, activeUser, pushToast]
  );

  const logReportExport = useCallback(
    (reportType: string, rowCount: number) => {
      setBundle((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          auditLogs: appendAudit(
            prev.data,
            activeTenant.id,
            activeUser,
            'Ekspor laporan CSV',
            reportType,
            `${rowCount} baris diekspor sesuai filter aktif.`
          ),
        },
      }));
      pushToast(`Laporan ${reportType.toLowerCase()} diunduh (CSV)`);
    },
    [activeTenant.id, activeUser, pushToast]
  );

  const openApprovalItem = useCallback((approvalKey: string) => {
    setSelectedApprovalKey(approvalKey);
    setActiveSection('persetujuan');
  }, []);

  const openEmployeeProfile = useCallback((employeeId: string) => {
    setSelectedEmployeeId(employeeId);
    setActiveSection('karyawan');
  }, []);

  return {
    tenants: bundle.data.tenants,
    activeTenant,
    tenantUsers,
    activeUser,
    isAdmin,
    isHr,
    isManager,
    activeSection,
    setActiveSection,
    selectedEmployeeId,
    setSelectedEmployeeId,
    selectedApprovalKey,
    setSelectedApprovalKey,
    viewState,
    setViewState,
    darkMode,
    setDarkMode,
    toasts,
    dismissToast,
    pushToast,
    departments,
    positions,
    locations,
    shifts,
    allTenantEmployees,
    visibleEmployees,
    attendanceRecords,
    attendanceCorrections,
    attendancePeriods,
    leaveTypes,
    leaveBalances,
    leaveRequests,
    holidays,
    auditLogs,
    switchTenant,
    switchUser,
    triggerReload,
    resetDemoData,
    performCheckIn,
    performCheckOut,
    addEmployee,
    offboardEmployee,
    submitLeaveRequest,
    cancelLeaveRequest,
    decideLeaveRequest,
    submitAttendanceCorrection,
    decideCorrection,
    togglePeriodLock,
    addDepartment,
    deleteDepartment,
    addPosition,
    addLocation,
    updateUserRoles,
    updateCompanyProfile,
    logReportExport,
    openApprovalItem,
    openEmployeeProfile,
  };
}

export type HrisStore = ReturnType<typeof useHrisStore>;
