import { useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import type { AppScreen, PortalRole, WorkspaceAccount } from '../../types/hr';
import { validateLoginCredentials } from '../../utils/hrLogic';
import { PrototypeNavBar } from '../PrototypeNavBar';

interface LoginViewProps {
  workspace: WorkspaceAccount;
  onLoginSuccess: (role: PortalRole) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function LoginView({ workspace, onLoginSuccess, onNavigate }: LoginViewProps) {
  const [role, setRole] = useState<PortalRole>('hr');
  const [username, setUsername] = useState(workspace.username);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleRoleChange = (nextRole: PortalRole) => {
    setRole(nextRole);
    setError(null);
    if (nextRole === 'hr') {
      setUsername(workspace.username);
      setPassword('');
    } else {
      setUsername('rizky.pratama@nusantaradigital.id');
      setPassword('');
    }
  };

  const handleFillFromEmail = () => {
    setError(null);
    if (role === 'hr') {
      setUsername(workspace.username);
      setPassword(workspace.tempPassword);
    } else {
      setUsername('rizky.pratama@nusantaradigital.id');
      setPassword('Karyawan#2026');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateLoginCredentials(username, password, workspace, role);
    if (!check.valid) {
      setError(check.error || 'Gagal masuk ke ruang kerja.');
      return;
    }
    setError(null);
    onLoginSuccess(role);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PrototypeNavBar currentScreen="login" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Workspace Info Left Column */}
          <section className="lg:col-span-5 bg-slate-900 text-white rounded-xl p-8 lg:p-10 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-blue-300">Ruang Kerja Terverifikasi</p>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
                  {workspace.companyName}
                </h1>
                <p className="text-xs font-mono text-slate-300 break-all">
                  {workspace.workspaceUrl}
                </p>
              </div>

              <div className="pt-6 border-t border-slate-800 space-y-4 text-sm text-slate-300">
                <p className="font-medium text-white">Kredensial dari Email #2 Gmail:</p>
                <div className="space-y-2 font-mono text-xs bg-slate-800/70 border border-slate-700 rounded-lg p-4">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Username</span>
                    <span className="text-white truncate">{workspace.username}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Kata Sandi</span>
                    <span className="text-white">{workspace.tempPassword}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Login Admin HR terhubung langsung ke{' '}
                  <span className="text-white font-medium">Beranda HR (Desktop)</span>. Anda juga
                  dapat menguji tampilan karyawan dengan memilih tab Portal Karyawan.
                </p>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-blue-400" />
                {workspace.companySize}
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-blue-400" />
                Sesi Aman
              </span>
            </div>
          </section>

          {/* Login Form Right Column */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
            <div className="pb-6 border-b border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-slate-900">Masuk Ruang Kerja</h2>
                <button
                  type="button"
                  onClick={handleFillFromEmail}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Isi Kredensial dari Email
                </button>
              </div>
              <p className="text-sm text-slate-500">
                Gunakan username dan kata sandi dari notifikasi Gmail Anda.
              </p>
            </div>

            {/* Role Selector */}
            <div className="mt-6">
              <div
                role="group"
                aria-label="Pilih jenis akun masuk"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => handleRoleChange('hr')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    role === 'hr'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Admin HR (Beranda HR)
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('employee')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    role === 'employee'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Karyawan (Beranda Karyawan)
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Username / Email Kerja
                </label>
                <input
                  id="login-username"
                  type="email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="nama@perusahaan.id"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi ruang kerja"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700"
                  />
                  Ingat sesi di perangkat ini
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate('gmail-credentials')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Cek Email Kredensial
                </button>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                {role === 'hr' ? 'Masuk ke Beranda HR' : 'Masuk ke Beranda Karyawan'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>Belum memiliki ruang kerja perusahaan?</span>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-semibold text-slate-800 hover:text-blue-700 cursor-pointer"
                >
                  Daftar Ruang Kerja Baru
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
