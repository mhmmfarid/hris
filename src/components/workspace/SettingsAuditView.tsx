import { useState, type FormEvent } from 'react';
import { History, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import type {
  AuditLogEntry,
  Employee,
  Tenant,
  UserInvitation,
  UserRole,
} from '../../types/hr';
import { StatusBadge } from '../StatusBadge';

interface SettingsAuditViewProps {
  activeRole: UserRole;
  activeTenant: Tenant;
  employees: Employee[];
  invitations: UserInvitation[];
  auditLogs: AuditLogEntry[];
  onInviteUser: (email: string, role: Exclude<UserRole, 'platform_admin'>) => void;
  onChangeEmployeeRole: (
    employeeId: string,
    newRole: Exclude<UserRole, 'platform_admin'>
  ) => { ok: boolean; error?: string };
}

export function SettingsAuditView({
  activeRole,
  activeTenant,
  employees,
  invitations,
  auditLogs,
  onInviteUser,
  onChangeEmployeeRole,
}: SettingsAuditViewProps) {
  const isTenantAdmin = activeRole === 'tenant_admin';
  const [tab, setTab] = useState<'users' | 'audit'>('users');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<UserRole, 'platform_admin'>>('employee');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [auditFilter, setAuditFilter] = useState('');

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.includes('@')) return;
    onInviteUser(inviteEmail.trim().toLowerCase(), inviteRole);
    setInviteEmail('');
  };

  const filteredLogs = auditLogs.filter(
    (log) =>
      !auditFilter.trim() ||
      log.action.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.summary.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.actorName.toLowerCase().includes(auditFilter.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="oxd-card px-5 pt-4">
        <div className="pb-3">
          <h2 className="text-lg font-bold text-[#1E1B24]">Pengaturan Tenant, RBAC & Audit Log</h2>
          <p className="text-xs text-[#625B6E]">
            {activeTenant.companyName} • Paket {activeTenant.plan.toUpperCase()} • Kuota {activeTenant.employeeLimit} karyawan.
          </p>
        </div>
        <div className="flex items-center gap-2 border-t border-[#EFE4EC] pt-2">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              tab === 'users'
                ? 'border-[#E60F6B] text-[#E60F6B]'
                : 'border-transparent text-[#625B6E] hover:text-[#1E1B24]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Undangan & Hak Akses (RBAC)
          </button>
          {isTenantAdmin && (
            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                tab === 'audit'
                  ? 'border-[#E60F6B] text-[#E60F6B]'
                  : 'border-transparent text-[#625B6E] hover:text-[#1E1B24]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Audit Log Append-Only ({auditLogs.length})
            </button>
          )}
        </div>
      </div>

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          {/* Invite User Form (US-03) */}
          <section className="oxd-card p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#E60F6B]" />
              <h3 className="text-sm font-bold text-[#1E1B24]">Undang Pengguna (Token 72 Jam)</h3>
            </div>
            {!isTenantAdmin ? (
              <p className="p-3 rounded-xl bg-[#FDF4E6] border border-[#F4D9AC] text-[#9E6510] font-semibold">
                Hanya Tenant Admin yang dapat mengundang pengguna atau mengubah role (US-03).
              </p>
            ) : (
              <form onSubmit={handleInvite} className="space-y-3">
                <div>
                  <label className="block font-bold mb-1">Email Pengguna</label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="nama@perusahaan.id"
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Role Awal</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as Exclude<UserRole, 'platform_admin'>)}
                    className="w-full px-3 py-2 border border-[#E2D6DF] rounded-xl bg-white"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="hr">HR</option>
                    <option value="tenant_admin">Tenant Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-white bg-[#E60F6B] hover:bg-[#C40B5B] transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Kirim Undangan
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-[#EFE4EC] space-y-2">
              <p className="font-bold text-[#625B6E]">Undangan Terkirim</p>
              {invitations.map((inv) => (
                <div key={inv.id} className="p-2.5 rounded-xl bg-[#FAF7FA] border border-[#EFE4EC] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#1E1B24] truncate">{inv.email}</p>
                    <p className="text-[11px] text-[#625B6E]">{inv.roles.join(', ')} • {inv.expiresAt}</p>
                  </div>
                  <StatusBadge status={inv.status} />
                </div>
              ))}
            </div>
          </section>

          {/* Role Management Table (FR-003, AT-03) */}
          <section className="lg:col-span-2 oxd-card overflow-hidden">
            <div className="p-4 border-b border-[#EFE4EC]">
              <h3 className="text-sm font-bold text-[#1E1B24]">Manajemen Role Anggota Tenant</h3>
              <p className="text-[11px] text-[#625B6E]">
                Minimal satu Tenant Admin aktif harus dipertahankan (409 LAST_ADMIN).
              </p>
              {roleError && (
                <p className="mt-2 p-2.5 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-[#D64545] font-semibold">
                  {roleError}
                </p>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                    <th className="py-3 px-4">Nama</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role Sistem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE4EC]">
                  {employees
                    .filter((e) => e.employmentStatus !== 'offboarded')
                    .map((emp) => (
                      <tr key={emp.id} className="hover:bg-[#FDEBF3]/30">
                        <td className="py-3 px-4 font-bold text-[#1E1B24]">{emp.name}</td>
                        <td className="py-3 px-4 text-[#625B6E]">{emp.email}</td>
                        <td className="py-3 px-4">
                          <select
                            disabled={!isTenantAdmin}
                            value={emp.systemRole}
                            onChange={(e) => {
                              const res = onChangeEmployeeRole(
                                emp.id,
                                e.target.value as Exclude<UserRole, 'platform_admin'>
                              );
                              setRoleError(res.ok ? null : res.error ?? 'Gagal mengubah role.');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#E2D6DF] bg-white font-semibold disabled:opacity-60"
                          >
                            <option value="tenant_admin">Tenant Admin</option>
                            <option value="hr">HR</option>
                            <option value="manager">Manager</option>
                            <option value="employee">Employee</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'audit' && isTenantAdmin && (
        <section className="oxd-card overflow-hidden text-xs">
          <div className="p-4 border-b border-[#EFE4EC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#1E1B24]">Audit Log (Append-Only • FR-013)</h3>
              <p className="text-[11px] text-[#625B6E]">
                Mencatat setiap peristiwa kritis beserta metadata before/after tanpa opsi ubah/hapus.
              </p>
            </div>
            <input
              type="search"
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              placeholder="Filter aksi atau aktor..."
              className="px-3.5 py-2 rounded-full bg-[#F7F2F6] outline-none border border-transparent focus:border-[#E60F6B]"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Aktor</th>
                  <th className="py-3 px-4">Aksi</th>
                  <th className="py-3 px-4">Ringkasan & Before/After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EC]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3 px-4 font-mono text-[#625B6E] whitespace-nowrap">{log.createdAt}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#1E1B24]">{log.actorName}</p>
                      <p className="text-[10px] font-mono text-[#625B6E]">{log.actorRole} • {log.ipAddress}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-[#FDEBF3] text-[#C40B5B] font-mono font-bold text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1E1B24]">{log.summary}</p>
                      {(log.before || log.after) && (
                        <p className="text-[11px] font-mono text-[#625B6E] mt-0.5">
                          {log.before ? `Before: ${log.before}` : ''}
                          {log.before && log.after ? ' → ' : ''}
                          {log.after ? `After: ${log.after}` : ''}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
