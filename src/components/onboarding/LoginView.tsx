import { useState, type FormEvent } from 'react';
import { Building2, Eye, EyeOff, KeyRound, ShieldCheck, User } from 'lucide-react';
import type { AppScreen, Tenant, UserRole } from '../../types/hr';
import { BrandLogo } from '../BrandLogo';

interface LoginViewProps {
  tenants: Tenant[];
  activeTenantId: string;
  onSelectTenant: (tenantId: string) => void;
  onLoginSuccess: (role: UserRole, tenantId: string, email: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const DEMO_ACCOUNTS: {
  role: UserRole;
  label: string;
  email: string;
  password: string;
  desc: string;
}[] = [
  {
    role: 'tenant_admin',
    label: 'Tenant Admin',
    email: 'dian.pramesti@nusantaradigital.id',
    password: 'Loka#NUSA4821',
    desc: 'Akses penuh perusahaan, RBAC & Audit Log',
  },
  {
    role: 'hr',
    label: 'HR',
    email: 'siti.rahmawati@nusantaradigital.id',
    password: 'Loka#HR2026',
    desc: 'Kelola karyawan, organisasi, absensi & cuti',
  },
  {
    role: 'manager',
    label: 'Manager',
    email: 'budi.santoso@nusantaradigital.id',
    password: 'Loka#MGR2026',
    desc: 'Approval cuti & koreksi bawahan langsung',
  },
  {
    role: 'employee',
    label: 'Employee',
    email: 'rizky.pratama@nusantaradigital.id',
    password: 'Loka#EMP2026',
    desc: 'Check-in/out, ajukan cuti & profil pribadi',
  },
  {
    role: 'platform_admin',
    label: 'Platform Admin',
    email: 'dimas.platform@lokahr.id',
    password: 'Loka#SAAS2026',
    desc: 'Kontrol tenant, paket & kuota (tanpa data HR)',
  },
];

export function LoginView({
  tenants,
  activeTenantId,
  onSelectTenant,
  onLoginSuccess,
  onNavigate,
}: LoginViewProps) {
  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const [selectedRole, setSelectedRole] = useState<UserRole>('tenant_admin');
  const [username, setUsername] = useState(activeTenant.adminEmail);
  const [password, setPassword] = useState(activeTenant.tempPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);

  const handleQuickFill = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setSelectedRole(acc.role);
    setError(null);
    setForgotNotice(null);
    if (acc.role === 'tenant_admin') {
      setUsername(activeTenant.adminEmail);
      setPassword(activeTenant.tempPassword);
    } else {
      setUsername(acc.email);
      setPassword(acc.password);
    }
  };

  const handleTenantChange = (tenantId: string) => {
    onSelectTenant(tenantId);
    const nextTenant = tenants.find((t) => t.id === tenantId);
    if (nextTenant && selectedRole === 'tenant_admin') {
      setUsername(nextTenant.adminEmail);
      setPassword(nextTenant.tempPassword);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setForgotNotice(null);
    if (!username.trim() || password.trim().length < 6) {
      setError('Kredensial tidak valid. Masukkan email dan kata sandi (minimal 6 karakter).');
      return;
    }
    if (activeTenant.status === 'suspended' && selectedRole !== 'platform_admin') {
      setError('TENANT_SUSPENDED (403): Ruang kerja perusahaan ini sedang disuspend oleh Platform Admin.');
      return;
    }
    setError(null);
    onLoginSuccess(selectedRole, activeTenant.id, username.trim().toLowerCase());
  };

  return (
    <div className="min-h-screen bg-[#FAF7FA] relative overflow-hidden flex flex-col lg:flex-row">
      {/* Subtle decorative glow on left canvas */}
      <div
        aria-hidden="true"
        className="hidden lg:block fixed -top-24 -left-24 w-72 h-72 rounded-full bg-[#FDEBF3] blur-3xl opacity-80 pointer-events-none z-0"
      />

      {/* Right Signature Dragon-Fruit Pink Curved Panel (Desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:block fixed top-[-15%] right-[-10%] w-[44vw] h-[130vh] rounded-l-[100%] bg-gradient-to-br from-[#F43386] via-[#E60F6B] to-[#9E0649] shadow-[-20px_0_60px_rgba(196,11,91,0.18)] z-0 overflow-hidden"
      >
        {/* Translucent decorative circles for depth */}
        <div className="absolute top-[18%] right-[16%] w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute bottom-[16%] left-[12%] w-80 h-80 rounded-full bg-white/8" />
        <div className="absolute top-[48%] right-[8%] w-36 h-36 rounded-full bg-[#FDEBF3]/15" />
      </div>

      {/* Overlapping Circular "HR for ALL" Emblem on the Curve */}
      <div
        aria-hidden="true"
        className="hidden lg:flex fixed right-[25vw] top-1/2 -translate-y-1/2 z-10 w-48 h-48 rounded-full bg-white shadow-[0_18px_40px_rgba(196,11,91,0.22)] border-2 border-[#FDEBF3] flex-col items-center justify-center p-4"
      >
        <BrandLogo compact />
        <span className="mt-2 text-[11px] font-extrabold tracking-[0.22em] text-[#1E1B24] uppercase">
          HR for ALL
        </span>
        <span className="text-[10px] font-bold text-[#E60F6B] mt-0.5">Multi-Tenant SaaS</span>
      </div>

      {/* Main Left/Center Login Canvas */}
      <main className="relative z-10 flex-1 lg:max-w-[68vw] flex flex-col justify-between px-4 sm:px-8 py-8 lg:py-10">
        <div className="w-full max-w-[480px] mx-auto my-auto">
          {/* Elevated White Brand Card */}
          <div className="bg-white rounded-2xl shadow-[0_10px_30px_rgba(230,15,107,0.08)] border border-[#F8C5DC]/60 py-6 px-8 flex justify-center mb-7">
            <BrandLogo size="lg" subtitle />
          </div>

          <h1 className="text-2xl font-extrabold text-center text-[#1E1B24] mb-6 tracking-tight">
            Login
          </h1>

          {/* Tenant Context Selector for Demo */}
          <div className="mb-4 p-3 rounded-xl bg-white border border-[#EFE4EC] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#625B6E]">
              <Building2 className="w-3.5 h-3.5 text-[#E60F6B]" />
              Tenant Demo:
            </span>
            <select
              aria-label="Pilih tenant perusahaan"
              value={activeTenant.id}
              onChange={(e) => handleTenantChange(e.target.value)}
              className="text-xs font-semibold text-[#1E1B24] bg-[#FAF7FA] border border-[#EFE4EC] rounded-lg px-2.5 py-1.5 outline-none focus:border-[#E60F6B]"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.companyName} ({t.plan.toUpperCase()} • {t.status})
                </option>
              ))}
            </select>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="oxd-username"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#625B6E] mb-1.5"
              >
                <User className="w-3.5 h-3.5 text-[#E60F6B]" />
                Username / Email
              </label>
              <input
                id="oxd-username"
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full px-4 py-2.5 text-sm text-[#1E1B24] bg-white border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="oxd-password"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#625B6E] mb-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#E60F6B]" />
                Password
              </label>
              <div className="relative">
                <input
                  id="oxd-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-4 pr-11 py-2.5 text-sm text-[#1E1B24] bg-white border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A8296] hover:text-[#1E1B24] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FCECEC] border border-[#F4BDBD] text-xs font-medium text-[#D64545]"
              >
                {error}
              </div>
            )}

            {forgotNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#EBF2FA] border border-[#BFD6EE] text-xs font-medium text-[#3975B7]"
              >
                {forgotNotice}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-full text-sm font-bold text-white bg-gradient-to-r from-[#D90B63] to-[#F43386] hover:from-[#C40B5B] hover:to-[#E60F6B] shadow-[0_8px_20px_rgba(230,15,107,0.32)] transition-all cursor-pointer mt-2"
            >
              Login
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() =>
                  setForgotNotice(
                    'Tautan reset kata sandi sekali pakai (berlaku 60 menit) telah dikirim jika email terdaftar.'
                  )
                }
                className="font-semibold text-[#E60F6B] hover:underline cursor-pointer"
              >
                Forgot your password?
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-semibold text-[#16845B] hover:underline cursor-pointer"
              >
                Daftar Tenant Baru →
              </button>
            </div>
          </form>

          {/* Quick Role Demo Selector */}
          <div className="mt-6 pt-5 border-t border-[#EFE4EC]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B24] mb-2.5">
              <ShieldCheck className="w-4 h-4 text-[#16845B]" />
              Akun Demo RBAC (Klik untuk isi cepat):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const active = selectedRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickFill(acc)}
                    title={acc.desc}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#FDEBF3] text-[#C40B5B] border-[#E60F6B]'
                        : 'bg-white text-[#625B6E] border-[#EFE4EC] hover:border-[#F8C5DC] hover:text-[#C40B5B]'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#625B6E] mt-2">
              {DEMO_ACCOUNTS.find((a) => a.role === selectedRole)?.desc}
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-xs text-[#625B6E] space-y-0.5">
          <p className="font-semibold">lokaHR SaaS MVP 1.0</p>
          <p>© 2026 lokaHR Multi-Tenant Platform.</p>
        </footer>
      </main>
    </div>
  );
}
