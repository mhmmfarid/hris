import { ArrowRight, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import type { AppScreen, WorkspaceAccount } from '../../types/hr';
import { PrototypeNavBar } from '../PrototypeNavBar';

interface AccountActivatedViewProps {
  workspace: WorkspaceAccount;
  onNavigate: (screen: AppScreen) => void;
}

export function AccountActivatedView({ workspace, onNavigate }: AccountActivatedViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PrototypeNavBar currentScreen="account-active" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[920px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5 pb-8 border-b border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-semibold text-emerald-700">Verifikasi Berhasil</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Akun & Ruang Kerja Anda Sudah Aktif
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Ruang kerja <span className="font-semibold text-slate-900">{workspace.companyName}</span>{' '}
                telah siap digunakan. Kami telah mengirimkan{' '}
                <span className="font-semibold text-slate-900">email kedua ke Gmail Anda</span> berisi
                URL ruang kerja, username, dan kata sandi sementara untuk login.
              </p>
            </div>
          </div>

          {/* Verified Workspace Summary */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <dt className="text-xs text-slate-500">Nama Perusahaan</dt>
              <dd className="text-sm font-semibold text-slate-900 mt-1">{workspace.companyName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">URL Ruang Kerja</dt>
              <dd className="text-sm font-mono font-medium text-blue-700 mt-1 break-all">
                {workspace.workspaceUrl}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Admin HR Terdaftar</dt>
              <dd className="text-sm font-medium text-slate-900 mt-1">
                {workspace.adminName} · <span className="font-mono text-xs text-slate-600">{workspace.adminEmail}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Status Aktivasi</dt>
              <dd className="text-sm font-semibold text-emerald-700 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Aktif ({workspace.activatedAt || 'Terverifikasi'})
              </dd>
            </div>
          </dl>

          {/* Next Step Callout */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Langkah berikutnya: Ambil kredensial login di Gmail
              </p>
              <p className="text-xs text-slate-600">
                Periksa kotak masuk <span className="font-mono">{workspace.adminEmail}</span> untuk
                email kedua berjudul &ldquo;Kredensial Login Ruang Kerja&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('gmail-credentials')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4" />
              Buka Email Kredensial di Gmail
            </button>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('gmail-activation')}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Kembali ke Gmail Aktivasi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Langsung ke Masuk Ruang Kerja
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
