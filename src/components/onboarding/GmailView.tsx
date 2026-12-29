import { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  Lock,
  Mail,
  Search,
  Send,
  Star,
} from 'lucide-react';
import type { AppScreen, WorkspaceAccount } from '../../types/hr';
import { PrototypeNavBar } from '../PrototypeNavBar';

interface GmailViewProps {
  mode: 'activation' | 'credentials';
  workspace: WorkspaceAccount;
  onActivateAccount: () => void;
  onOpenLogin: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function GmailView({
  mode,
  workspace,
  onActivateAccount,
  onOpenLogin,
  onNavigate,
}: GmailViewProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCopy = (label: string, value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const emails = [
    {
      id: 'credentials' as const,
      screen: 'gmail-credentials' as AppScreen,
      sender: 'LokaHR Akses',
      subject: `Kredensial Login Ruang Kerja — ${workspace.companyName}`,
      snippet: `URL: ${workspace.workspaceUrl} · Username dan kata sandi sementara siap digunakan.`,
      time: workspace.isActivated ? 'Baru saja' : 'Terkirim setelah aktivasi',
      locked: !workspace.isActivated && mode !== 'credentials',
      tag: 'Email #2',
    },
    {
      id: 'activation' as const,
      screen: 'gmail-activation' as AppScreen,
      sender: 'LokaHR Aktivasi',
      subject: `Aktivasi Akun Ruang Kerja — ${workspace.companyName}`,
      snippet: `Halo ${workspace.adminName}, klik tombol aktivasi untuk mengaktifkan ruang kerja HR Anda.`,
      time: workspace.registeredAt.split(',')[1]?.trim() || '08:38 WIB',
      locked: false,
      tag: 'Email #1',
    },
  ].filter(
    (mail) =>
      !searchQuery.trim() ||
      mail.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mail.sender.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeScreen: AppScreen = mode === 'activation' ? 'gmail-activation' : 'gmail-credentials';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <PrototypeNavBar currentScreen={activeScreen} onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {mode === 'activation'
                ? 'Notifikasi Gmail — Aktivasi Akun'
                : 'Notifikasi Gmail — Kredensial Login'}
            </h1>
            <p className="text-sm text-slate-600">
              Kotak masuk <span className="font-mono text-slate-800">{workspace.adminEmail}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Status akun:</span>
            <span className={workspace.isActivated ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
              {workspace.isActivated ? 'Aktif & Terverifikasi' : 'Menunggu Aktivasi'}
            </span>
          </div>
        </div>

        {/* Simulated Gmail Client Frame */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
          {/* Gmail Left Sidebar */}
          <aside className="hidden lg:flex lg:col-span-2 flex-col bg-slate-50 border-r border-slate-200 p-4 space-y-6">
            <div className="flex items-center gap-2.5 px-2">
              <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-sm">
                M
              </div>
              <span className="font-display font-bold text-slate-900 text-base">Gmail</span>
            </div>

            <nav aria-label="Folder email" className="space-y-1 text-sm">
              <button
                type="button"
                onClick={() => onNavigate(activeScreen)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-blue-50 text-blue-800 font-medium cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Inbox className="w-4 h-4" />
                  Kotak Masuk
                </span>
                <span className="font-mono text-xs tabular-nums">2</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gmail-credentials')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <Star className="w-4 h-4" />
                Berbintang
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gmail-activation')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Semua Pesan
              </button>
            </nav>
          </aside>

          {/* Inbox Thread List */}
          <section className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
            <div className="p-3.5 border-b border-slate-200">
              <label htmlFor="gmail-search" className="sr-only">
                Cari pesan Gmail
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="gmail-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Telusuri email LokaHR..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-200 flex-1">
              {emails.map((mail) => {
                const isSelected = mail.id === mode;
                return (
                  <button
                    key={mail.id}
                    type="button"
                    onClick={() => onNavigate(mail.screen)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {mail.sender}
                      </span>
                      <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                        {mail.time}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 truncate">{mail.subject}</p>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">{mail.snippet}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      <span>{mail.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {mail.id === 'activation'
                          ? workspace.isActivated
                            ? 'Sudah diaktivasi'
                            : 'Perlu tindakan'
                          : 'Kredensial Login'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Email Reading Pane */}
          <section className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-white">
            {mode === 'activation' ? (
              <div className="space-y-6">
                <div className="pb-5 border-b border-slate-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-slate-900">
                      Aktivasi Akun Ruang Kerja — {workspace.companyName}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">LokaHR Aktivasi &lt;aktivasi@lokahr.id&gt;</span>
                    <span aria-hidden="true">·</span>
                    <span>Kepada {workspace.adminEmail}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{workspace.registeredAt}</span>
                  </div>
                </div>

                <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
                  <p>
                    Halo <span className="font-semibold text-slate-900">{workspace.adminName}</span>,
                  </p>
                  <p>
                    Terima kasih telah mendaftarkan ruang kerja{' '}
                    <span className="font-semibold text-slate-900">{workspace.companyName}</span> di
                    LokaHR. Untuk mulai menggunakan dashboard HR dan mengirimkan kredensial login,
                    silakan aktivasi akun Anda melalui tombol di bawah ini.
                  </p>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Perusahaan</p>
                        <p className="font-medium text-slate-900 mt-0.5">{workspace.companyName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">URL Ruang Kerja</p>
                        <p className="font-mono text-xs text-blue-700 mt-1 break-all">
                          {workspace.workspaceUrl}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Kode Verifikasi</p>
                        <p className="font-mono font-semibold text-slate-900 tracking-wider mt-0.5 tabular-nums">
                          {workspace.verificationCode}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Status Saat Ini</p>
                        <p
                          className={`font-medium mt-0.5 ${
                            workspace.isActivated ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {workspace.isActivated ? 'Sudah Aktif' : 'Menunggu Verifikasi'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onActivateAccount}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {workspace.isActivated
                        ? 'Lihat Status Akun Aktif'
                        : 'Aktivasi Akun Sekarang'}
                    </button>

                    {workspace.isActivated && (
                      <button
                        type="button"
                        onClick={() => onNavigate('gmail-credentials')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Mail className="w-4 h-4" />
                        Buka Email #2 (Kredensial)
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 pt-2">
                    Setelah aktivasi berhasil, LokaHR akan langsung mengirimkan email kedua ke Gmail
                    Anda berisi URL ruang kerja, username, dan kata sandi sementara.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="pb-5 border-b border-slate-200 space-y-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    Kredensial Login Ruang Kerja — {workspace.companyName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">LokaHR Akses &lt;no-reply@lokahr.id&gt;</span>
                    <span aria-hidden="true">·</span>
                    <span>Kepada {workspace.adminEmail}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{workspace.activatedAt || 'Baru saja'}</span>
                  </div>
                </div>

                {!workspace.isActivated && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-amber-900">
                      Akun belum diaktivasi di Email #1. Aktivasi terlebih dahulu atau lanjutkan pratinjau kredensial di bawah.
                    </p>
                    <button
                      type="button"
                      onClick={onActivateAccount}
                      className="text-xs font-semibold text-amber-900 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      Aktifkan Sekarang
                    </button>
                  </div>
                )}

                <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
                  <p>
                    Halo <span className="font-semibold text-slate-900">{workspace.adminName}</span>,
                  </p>
                  <p>
                    Ruang kerja HR Anda telah aktif. Berikut adalah detail akses login untuk masuk ke{' '}
                    <span className="font-semibold text-slate-900">Beranda HR (Desktop)</span>:
                  </p>

                  {/* Structured Credential Box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg divide-y divide-slate-200">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">URL Ruang Kerja</p>
                        <p className="text-sm font-mono font-medium text-blue-700 break-all mt-0.5">
                          {workspace.workspaceUrl}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('url', workspace.workspaceUrl)}
                        aria-label="Salin URL ruang kerja"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        {copiedField === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedField === 'url' ? 'Tersalin' : 'Salin'}
                      </button>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">Username</p>
                        <p className="text-sm font-mono font-medium text-slate-900 break-all mt-0.5">
                          {workspace.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('username', workspace.username)}
                        aria-label="Salin username"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        {copiedField === 'username' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedField === 'username' ? 'Tersalin' : 'Salin'}
                      </button>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">Kata Sandi Sementara</p>
                        <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                          {showPassword ? workspace.tempPassword : '••••••••••••'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                          className="p-1.5 text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy('password', workspace.tempPassword)}
                          aria-label="Salin kata sandi"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedField === 'password' ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-4 h-4" />
                      Masuk ke Ruang Kerja
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-2">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    Demi keamanan, segera ubah kata sandi sementara setelah berhasil login pertama kali.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-6 mt-8 border-t border-slate-200 flex items-center justify-between text-xs text-slate-400">
              <span>LokaHR Automated Mailer</span>
              <span>Keamanan TLS Terverifikasi</span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
