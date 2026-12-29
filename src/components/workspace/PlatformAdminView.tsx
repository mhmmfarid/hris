import { Building2, ShieldAlert } from 'lucide-react';
import type { Employee, SubscriptionPlan, Tenant, TenantStatus } from '../../types/hr';
import { StatusBadge } from '../StatusBadge';

interface PlatformAdminViewProps {
  tenants: Tenant[];
  allEmployees: Employee[];
  onUpdateTenantSubscription: (
    tenantId: string,
    patch: { plan: SubscriptionPlan; status: TenantStatus; employeeLimit: number }
  ) => void;
}

const PLAN_LIMITS: Record<SubscriptionPlan, number> = {
  starter: 50,
  business: 200,
  enterprise: 500,
};

export function PlatformAdminView({
  tenants,
  allEmployees,
  onUpdateTenantSubscription,
}: PlatformAdminViewProps) {
  return (
    <div className="space-y-5">
      <div className="oxd-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B24]">Konsol Platform Admin (SaaS Operator)</h2>
          <p className="text-xs text-[#625B6E] mt-0.5">
            Kelola daftar tenant, paket langganan, kuota karyawan, dan status aktif/suspend (FR-015, US-22).
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EBF2FA] border border-[#BFD6EE] text-xs font-semibold text-[#3975B7]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Isolasi NT-11: Akses data HR karyawan diblokir (403)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="oxd-card p-5">
          <p className="text-xs font-semibold text-[#625B6E]">Total Tenant Terdaftar</p>
          <p className="text-3xl font-extrabold text-[#1E1B24] font-mono mt-1">{tenants.length}</p>
        </div>
        <div className="oxd-card p-5">
          <p className="text-xs font-semibold text-[#625B6E]">Tenant Aktif / Trial</p>
          <p className="text-3xl font-extrabold text-[#16845B] font-mono mt-1">
            {tenants.filter((t) => t.status === 'active' || t.status === 'trial').length}
          </p>
        </div>
        <div className="oxd-card p-5">
          <p className="text-xs font-semibold text-[#625B6E]">Tenant Suspended</p>
          <p className="text-3xl font-extrabold text-[#D64545] font-mono mt-1">
            {tenants.filter((t) => t.status === 'suspended').length}
          </p>
        </div>
      </div>

      <section className="oxd-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7FA] border-b border-[#EFE4EC] text-[11px] font-bold uppercase text-[#625B6E]">
                <th className="py-3.5 px-4">Perusahaan (Tenant)</th>
                <th className="py-3.5 px-4">Paket</th>
                <th className="py-3.5 px-4">Penggunaan Kuota</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Kontrol Langganan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE4EC]">
              {tenants.map((t) => {
                // Only aggregate count metadata, never HR PII (NT-11)
                const activeCount = allEmployees.filter(
                  (e) => e.tenantId === t.id && e.employmentStatus !== 'offboarded'
                ).length;
                return (
                  <tr key={t.id} className="hover:bg-[#FDEBF3]/30">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#FDEBF3] text-[#E60F6B] flex items-center justify-center">
                          <Building2 className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-bold text-[#1E1B24]">{t.companyName}</p>
                          <p className="text-[11px] font-mono text-[#625B6E]">{t.subdomain}.lokahr.id</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Paket ${t.companyName}`}
                        value={t.plan}
                        onChange={(e) => {
                          const plan = e.target.value as SubscriptionPlan;
                          onUpdateTenantSubscription(t.id, {
                            plan,
                            status: t.status,
                            employeeLimit: PLAN_LIMITS[plan],
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D6DF] bg-white font-bold uppercase text-[11px]"
                      >
                        <option value="starter">Starter (≤50)</option>
                        <option value="business">Business (≤200)</option>
                        <option value="enterprise">Enterprise (≤500)</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-[#1E1B24]">{activeCount}</span> / {t.employeeLimit}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      {t.status !== 'suspended' ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTenantSubscription(t.id, {
                              plan: t.plan,
                              status: 'suspended',
                              employeeLimit: t.employeeLimit,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-full font-bold text-[#D64545] bg-[#FCECEC] hover:bg-[#D64545] hover:text-white transition-colors cursor-pointer"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTenantSubscription(t.id, {
                              plan: t.plan,
                              status: 'active',
                              employeeLimit: t.employeeLimit,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-full font-bold text-[#16845B] bg-[#E8F5F0] hover:bg-[#16845B] hover:text-white transition-colors cursor-pointer"
                        >
                          Aktifkan
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
