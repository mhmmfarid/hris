import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type {
  AppScreen,
  AttendanceCorrection,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  LeaveType,
  PortalRole,
  WorkspaceAccount,
} from './types/hr';
import {
  INITIAL_ATTENDANCE,
  INITIAL_CORRECTIONS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVES,
  INITIAL_WORKSPACE,
  WEEKLY_ATTENDANCE_STATS,
} from './data/seedData';
import {
  applyAttendanceCorrectionDecision,
  applyLeaveDecision,
  buildWorkspaceUrl,
  calculateWorkDuration,
  generateTempPassword,
  generateVerificationCode,
  slugifySubdomain,
  type RegistrationInput,
} from './utils/hrLogic';
import { WorkspaceShell } from './components/WorkspaceShell';
import { RegisterView } from './components/onboarding/RegisterView';
import { GmailView } from './components/onboarding/GmailView';
import { AccountActivatedView } from './components/onboarding/AccountActivatedView';
import { LoginView } from './components/onboarding/LoginView';
import { HrDashboardView } from './components/workspace/HrDashboardView';
import { EmployeeDashboardView } from './components/workspace/EmployeeDashboardView';
import { LeaveRequestsView } from './components/workspace/LeaveRequestsView';
import { EmployeeManagementView } from './components/workspace/EmployeeManagementView';
import { AttendanceDetailView } from './components/workspace/AttendanceDetailView';

const STORAGE_KEY = 'lokahr_prototype_state_v1';

interface PersistedState {
  workspace: WorkspaceAccount;
  employees: Employee[];
  leaves: LeaveRequest[];
  attendance: AttendanceRecord[];
  corrections: AttendanceCorrection[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.workspace && Array.isArray(parsed.employees) && Array.isArray(parsed.leaves)) {
        return {
          workspace: parsed.workspace,
          employees: parsed.employees,
          leaves: parsed.leaves,
          attendance: Array.isArray(parsed.attendance) ? parsed.attendance : INITIAL_ATTENDANCE,
          corrections: Array.isArray(parsed.corrections) ? parsed.corrections : INITIAL_CORRECTIONS,
        };
      }
    }
  } catch {
    // Fallback to clean deterministic seed data
  }
  return {
    workspace: INITIAL_WORKSPACE,
    employees: INITIAL_EMPLOYEES,
    leaves: INITIAL_LEAVES,
    attendance: INITIAL_ATTENDANCE,
    corrections: INITIAL_CORRECTIONS,
  };
}

function getInitialScreen(): AppScreen {
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return 'hr-dashboard';
  }
  const viewParam = params.get('view') as AppScreen | null;
  const validScreens: AppScreen[] = [
    'register',
    'gmail-activation',
    'account-active',
    'gmail-credentials',
    'login',
    'hr-dashboard',
    'employee-dashboard',
    'leave-requests',
    'employee-management',
    'attendance-detail',
  ];
  if (viewParam && validScreens.includes(viewParam)) {
    return viewParam;
  }
  return 'hr-dashboard';
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [screen, setScreen] = useState<AppScreen>(() => getInitialScreen());
  const [portalRole, setPortalRole] = useState<PortalRole>('hr');

  const [workspace, setWorkspace] = useState<WorkspaceAccount>(initial.workspace);
  const [employees, setEmployees] = useState<Employee[]>(initial.employees);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(initial.leaves);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initial.attendance);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>(initial.corrections);

  const [selectedAttendanceId, setSelectedAttendanceId] = useState<string | null>(null);
  const [addEmployeeTrigger, setAddEmployeeTrigger] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stateToSave: PersistedState = {
        workspace,
        employees,
        leaves,
        attendance,
        corrections,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [workspace, employees, leaves, attendance, corrections]);

  const showNotice = (message: string) => {
    setNotice(message);
  };

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const hrUser =
    employees.find((e) => e.department === 'SDM') ||
    employees[0];
  const employeeUser = employees.find((e) => e.id === 'emp-1') || employees[0];
  const activeUser: Employee =
    portalRole === 'hr'
      ? { ...hrUser, name: workspace.adminName, email: workspace.adminEmail }
      : employeeUser;

  // Onboarding handlers
  const handleCompleteRegistration = (data: RegistrationInput) => {
    const cleanSubdomain = slugifySubdomain(data.subdomain);
    const nowTime = new Date();
    const timeLabel = `${String(nowTime.getHours()).padStart(2, '0')}:${String(
      nowTime.getMinutes()
    ).padStart(2, '0')} WIB`;
    const newAccount: WorkspaceAccount = {
      companyName: data.companyName.trim(),
      subdomain: cleanSubdomain,
      workspaceUrl: buildWorkspaceUrl(cleanSubdomain),
      adminName: data.adminName.trim(),
      adminEmail: data.adminEmail.trim().toLowerCase(),
      companySize: data.companySize,
      industry: data.industry,
      username: data.adminEmail.trim().toLowerCase(),
      tempPassword: generateTempPassword(cleanSubdomain),
      verificationCode: generateVerificationCode(data.adminEmail.trim().toLowerCase()),
      isActivated: false,
      activatedAt: null,
      registeredAt: `28 Des 2026, ${timeLabel}`,
    };
    setWorkspace(newAccount);
    setScreen('gmail-activation');
    showNotice(`Email aktivasi berhasil dikirim ke ${newAccount.adminEmail}.`);
  };

  const handleActivateAccount = () => {
    const now = new Date();
    const activatedStamp = `28 Des 2026, ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} WIB`;
    setWorkspace((prev) => ({
      ...prev,
      isActivated: true,
      activatedAt: prev.activatedAt || activatedStamp,
    }));
    setScreen('account-active');
    showNotice('Akun ruang kerja telah aktif. Email #2 berisi kredensial login telah dikirim ke Gmail.');
  };

  const handleLoginSuccess = (role: PortalRole) => {
    setPortalRole(role);
    setScreen(role === 'hr' ? 'hr-dashboard' : 'employee-dashboard');
    showNotice(
      role === 'hr'
        ? `Berhasil masuk ke Beranda HR — ${workspace.companyName}.`
        : `Berhasil masuk ke Portal Karyawan sebagai ${employeeUser.name}.`
    );
  };

  const handleSwitchRole = (role: PortalRole) => {
    setPortalRole(role);
    setScreen(role === 'employee' ? 'employee-dashboard' : 'hr-dashboard');
  };

  // Leave handlers
  const handleSubmitLeave = (payload: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    delegateName: string;
  }) => {
    const newLeave: LeaveRequest = {
      id: `lv-${Date.now()}`,
      employeeId: activeUser.id,
      employeeName: activeUser.name,
      department: activeUser.department,
      type: payload.type,
      startDate: payload.startDate,
      endDate: payload.endDate,
      days: payload.days,
      reason: payload.reason,
      delegateName: payload.delegateName,
      status: 'Menunggu',
      submittedAt: '28 Des 2026, Baru saja',
    };
    setLeaves((prev) => [newLeave, ...prev]);
    showNotice(`Pengajuan ${payload.type} (${payload.days} hari kerja) berhasil dikirim.`);
  };

  const handleCancelLeave = (leaveId: string) => {
    setLeaves((prev) => prev.filter((item) => item.id !== leaveId));
    showNotice('Pengajuan cuti berhasil dibatalkan.');
  };

  const handleApproveLeave = (leaveId: string, note?: string) => {
    const updated = applyLeaveDecision(leaves, employees, leaveId, 'Disetujui', note);
    setLeaves(updated.leaves);
    setEmployees(updated.employees);
    showNotice('Pengajuan cuti telah disetujui dan kuota cuti diperbarui.');
  };

  const handleRejectLeave = (leaveId: string, note?: string) => {
    const updated = applyLeaveDecision(leaves, employees, leaveId, 'Ditolak', note);
    setLeaves(updated.leaves);
    setEmployees(updated.employees);
    showNotice('Pengajuan cuti telah ditolak.');
  };

  // Employee Directory handlers
  const handleAddEmployee = (
    payload: Omit<Employee, 'id' | 'nip' | 'annualLeaveUsed' | 'sickLeaveUsed'>
  ) => {
    const nextNumber = String(employees.length + 1).padStart(3, '0');
    const created: Employee = {
      ...payload,
      id: `emp-${Date.now()}`,
      nip: `LHR-2026-${nextNumber}`,
      annualLeaveUsed: 0,
      sickLeaveUsed: 0,
    };
    setEmployees((prev) => [created, ...prev]);
    showNotice(`${created.name} berhasil ditambahkan ke direktori karyawan.`);
  };

  const handleUpdateEmployee = (employeeId: string, patch: Partial<Employee>) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === employeeId ? { ...emp, ...patch } : emp))
    );
  };

  // Attendance & Correction handlers
  const handleEmployeeCheckIn = (location: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const existingToday = attendance.find(
      (a) => a.employeeId === employeeUser.id && a.date === '2026-12-28'
    );
    if (existingToday) {
      setAttendance((prev) =>
        prev.map((rec) =>
          rec.id === existingToday.id
            ? { ...rec, checkIn: hhmm, location, status: 'Tepat Waktu' }
            : rec
        )
      );
    } else {
      const newRec: AttendanceRecord = {
        id: `att-${Date.now()}`,
        employeeId: employeeUser.id,
        employeeName: employeeUser.name,
        department: employeeUser.department,
        date: '2026-12-28',
        shiftStart: '09:00',
        shiftEnd: '18:00',
        checkIn: hhmm,
        checkOut: null,
        workDuration: '—',
        location,
        status: 'Tepat Waktu',
        note: 'Presensi masuk dicatat dari Portal Karyawan.',
      };
      setAttendance((prev) => [newRec, ...prev]);
    }
    showNotice(`Check-In tercatat pada pukul ${hhmm} WIB.`);
  };

  const handleEmployeeCheckOut = () => {
    const now = new Date();
    const currentH = now.getHours();
    const currentM = now.getMinutes();
    const checkOutTime =
      currentH >= 10
        ? `${String(currentH).padStart(2, '0')}:${String(currentM).padStart(2, '0')}`
        : '18:02';

    setAttendance((prev) =>
      prev.map((rec) => {
        if (rec.employeeId !== employeeUser.id || rec.date !== '2026-12-28') return rec;
        const duration = calculateWorkDuration(rec.checkIn, checkOutTime);
        return {
          ...rec,
          checkOut: checkOutTime,
          workDuration: duration,
          note: 'Presensi pulang dicatat dari Portal Karyawan.',
        };
      })
    );
    showNotice(`Check-Out tercatat pada pukul ${checkOutTime} WIB.`);
  };

  const handleSubmitCorrection = (payload: {
    attendanceId: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
  }) => {
    const targetRecord = attendance.find((a) => a.id === payload.attendanceId);
    if (!targetRecord) return;

    const newCorrection: AttendanceCorrection = {
      id: `cor-${Date.now()}`,
      attendanceId: targetRecord.id,
      employeeId: targetRecord.employeeId,
      employeeName: targetRecord.employeeName,
      date: targetRecord.date,
      originalCheckIn: targetRecord.checkIn,
      originalCheckOut: targetRecord.checkOut,
      requestedCheckIn: payload.requestedCheckIn,
      requestedCheckOut: payload.requestedCheckOut,
      reason: payload.reason,
      status: 'Menunggu',
      submittedAt: '28 Des 2026, Baru saja',
    };

    setCorrections((prev) => [newCorrection, ...prev]);
    setAttendance((prev) =>
      prev.map((rec) =>
        rec.id === targetRecord.id
          ? {
              ...rec,
              status: 'Perlu Koreksi',
              note: 'Pengajuan koreksi menunggu tinjauan HR.',
            }
          : rec
      )
    );
    showNotice('Pengajuan koreksi absensi berhasil dikirim ke HR.');
  };

  const handleApproveCorrection = (correctionId: string, note?: string) => {
    const updated = applyAttendanceCorrectionDecision(
      attendance,
      corrections,
      correctionId,
      'Disetujui',
      note
    );
    setAttendance(updated.records);
    setCorrections(updated.corrections);
    showNotice('Koreksi absensi disetujui dan catatan jam kerja telah diperbarui.');
  };

  const handleRejectCorrection = (correctionId: string, note?: string) => {
    const updated = applyAttendanceCorrectionDecision(
      attendance,
      corrections,
      correctionId,
      'Ditolak',
      note
    );
    setAttendance(updated.records);
    setCorrections(updated.corrections);
    showNotice('Pengajuan koreksi absensi ditolak.');
  };

  const handleInspectAttendance = (attendanceId: string) => {
    setSelectedAttendanceId(attendanceId);
    setScreen('attendance-detail');
  };

  const pendingLeavesCount = leaves.filter((l) => l.status === 'Menunggu').length;
  const pendingCorrectionsCount = corrections.filter((c) => c.status === 'Menunggu').length;

  const toastBanner = notice ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-md bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-800 flex items-center gap-3 text-sm"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <span className="flex-1">{notice}</span>
      <button
        type="button"
        onClick={() => setNotice(null)}
        aria-label="Tutup notifikasi"
        className="text-slate-400 hover:text-white cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  // Render Onboarding / Gmail / Login screens
  if (screen === 'register') {
    return (
      <>
        <RegisterView
          onCompleteRegistration={handleCompleteRegistration}
          onNavigate={setScreen}
        />
        {toastBanner}
      </>
    );
  }

  if (screen === 'gmail-activation') {
    return (
      <>
        <GmailView
          mode="activation"
          workspace={workspace}
          onActivateAccount={handleActivateAccount}
          onOpenLogin={() => setScreen('login')}
          onNavigate={setScreen}
        />
        {toastBanner}
      </>
    );
  }

  if (screen === 'account-active') {
    return (
      <>
        <AccountActivatedView workspace={workspace} onNavigate={setScreen} />
        {toastBanner}
      </>
    );
  }

  if (screen === 'gmail-credentials') {
    return (
      <>
        <GmailView
          mode="credentials"
          workspace={workspace}
          onActivateAccount={handleActivateAccount}
          onOpenLogin={() => setScreen('login')}
          onNavigate={setScreen}
        />
        {toastBanner}
      </>
    );
  }

  if (screen === 'login') {
    return (
      <>
        <LoginView
          workspace={workspace}
          onLoginSuccess={handleLoginSuccess}
          onNavigate={setScreen}
        />
        {toastBanner}
      </>
    );
  }

  // Render Workspace App Screens inside WorkspaceShell
  const breadcrumbMap: Record<
    Extract<
      AppScreen,
      | 'hr-dashboard'
      | 'employee-dashboard'
      | 'leave-requests'
      | 'employee-management'
      | 'attendance-detail'
    >,
    string
  > = {
    'hr-dashboard': 'Beranda HR',
    'employee-dashboard': 'Beranda Karyawan',
    'leave-requests': 'Pengajuan Cuti',
    'employee-management': 'Manajemen Karyawan',
    'attendance-detail': 'Detail & Koreksi Absensi',
  };

  const primaryAction =
    screen === 'hr-dashboard'
      ? {
          label: 'Tambah Karyawan',
          onClick: () => {
            setScreen('employee-management');
            setAddEmployeeTrigger((n) => n + 1);
          },
        }
      : screen === 'employee-dashboard'
      ? {
          label: 'Ajukan Cuti',
          onClick: () => setScreen('leave-requests'),
        }
      : undefined;

  return (
    <>
      <WorkspaceShell
        currentScreen={screen}
        portalRole={portalRole}
        workspace={workspace}
        currentUser={activeUser}
        pendingLeavesCount={pendingLeavesCount}
        pendingCorrectionsCount={pendingCorrectionsCount}
        breadcrumb={breadcrumbMap[screen]}
        primaryAction={primaryAction}
        onNavigate={setScreen}
        onSwitchRole={handleSwitchRole}
      >
        {screen === 'hr-dashboard' && (
          <HrDashboardView
            adminName={workspace.adminName}
            employees={employees}
            attendance={attendance}
            leaves={leaves}
            corrections={corrections}
            weeklyStats={WEEKLY_ATTENDANCE_STATS}
            onApproveLeave={handleApproveLeave}
            onRejectLeave={handleRejectLeave}
            onApproveCorrection={handleApproveCorrection}
            onRejectCorrection={handleRejectCorrection}
            onInspectAttendance={handleInspectAttendance}
            onNavigate={setScreen}
          />
        )}

        {screen === 'employee-dashboard' && (
          <EmployeeDashboardView
            employee={employeeUser}
            attendance={attendance}
            leaves={leaves}
            onCheckIn={handleEmployeeCheckIn}
            onCheckOut={handleEmployeeCheckOut}
            onInspectAttendance={handleInspectAttendance}
            onNavigate={setScreen}
          />
        )}

        {screen === 'leave-requests' && (
          <LeaveRequestsView
            portalRole={portalRole}
            currentEmployee={activeUser}
            employees={employees}
            leaves={leaves}
            onSubmitLeave={handleSubmitLeave}
            onCancelLeave={handleCancelLeave}
            onApproveLeave={handleApproveLeave}
            onRejectLeave={handleRejectLeave}
          />
        )}

        {screen === 'employee-management' && (
          <EmployeeManagementView
            employees={employees}
            openAddModalTrigger={addEmployeeTrigger}
            onAddEmployee={handleAddEmployee}
            onUpdateEmployee={handleUpdateEmployee}
          />
        )}

        {screen === 'attendance-detail' && (
          <AttendanceDetailView
            portalRole={portalRole}
            currentEmployee={activeUser}
            records={attendance}
            corrections={corrections}
            initialSelectedId={selectedAttendanceId}
            onSubmitCorrection={handleSubmitCorrection}
            onApproveCorrection={handleApproveCorrection}
            onRejectCorrection={handleRejectCorrection}
          />
        )}
      </WorkspaceShell>
      {toastBanner}
    </>
  );
}
