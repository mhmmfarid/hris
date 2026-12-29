import { useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Check, Globe, ShieldCheck } from 'lucide-react';
import type { AppScreen } from '../../types/hr';
import {
  buildWorkspaceUrl,
  slugifySubdomain,
  validateRegistrationForm,
  type RegistrationInput,
} from '../../utils/hrLogic';
import { PrototypeNavBar } from '../PrototypeNavBar';

interface RegisterViewProps {
  onCompleteRegistration: (data: RegistrationInput) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function RegisterView({ onCompleteRegistration, onNavigate }: RegisterViewProps) {
  const [companyName, setCompanyName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [subdomainTouched, setSubdomainTouched] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [companySize, setCompanySize] = useState('51–200 karyawan');
  const [industry, setIndustry] = useState('Teknologi & Layanan Digital');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleCompanyChange = (value: string) => {
    setCompanyName(value);
    if (!subdomainTouched) {
      setSubdomain(slugifySubdomain(value));
    }
  };

  const handleFillSample = () => {
    setCompanyName('PT Sinergi Karya Nusantara');
    setSubdomain('sinergi-karya');
    setSubdomainTouched(true);
    setAdminName('Rina Kusuma');
    setAdminEmail('rina.kusuma@gmail.com');
    setCompanySize('51–200 karyawan');
    setIndustry('Teknologi & Layanan Digital');
    setAcceptedTerms(true);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const payload: RegistrationInput = {
      companyName,
      subdomain: slugifySubdomain(subdomain),
      adminName,
      adminEmail,
      companySize,
      industry,
      acceptedTerms,
    };
    const result = validateRegistrationForm(payload);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onCompleteRegistration(payload);
  };

  const previewUrl = buildWorkspaceUrl(subdomain || companyName || 'perusahaan-anda');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PrototypeNavBar currentScreen="register" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Context & Onboarding Steps */}
          <section className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-white rounded-xl p-8 lg:p-10">
            <div className="space-y-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-blue-300">Pendaftaran Ruang Kerja Perusahaan</p>
                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
                  Siapkan portal HR & absensi tim dalam hitungan menit.
                </h1>
                <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
                  Kelola direktori karyawan, presensi harian, koreksi jam kerja, dan persetujuan cuti
                  dalam satu ruang kerja terpusat.
                </p>
              </div>

              <div className="pt-6 border-t border-slate-800 space-y-5">
                <p className="text-sm font-semibold text-white">Alur aktivasi otomatis via Gmail</p>
                <ol className="space-y-4 text-sm text-slate-300">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-blue-600 text-white text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="font-medium text-white">Daftarkan perusahaan & email admin HR</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Sistem menyiapkan subdomain ruang kerja khusus perusahaan Anda.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-200 text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="font-medium text-white">Email #1 — Verifikasi & aktivasi akun</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Klik tautan aktivasi di Gmail untuk mengaktifkan ruang kerja.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-200 text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="font-medium text-white">Email #2 — Kredensial login siap pakai</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        URL ruang kerja, username, dan kata sandi sementara dikirim ke Gmail Anda.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-slate-800 flex items-center gap-6 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                Enkripsi data HR
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-blue-400" />
                Aktif instan tanpa instalasi
              </span>
            </div>
          </section>

          {/* Right Registration Form */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Buat Ruang Kerja HR</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Isi data perusahaan dan alamat Gmail untuk menerima tautan aktivasi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleFillSample}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Isi Contoh Data
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="reg-company" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Perusahaan
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => handleCompanyChange(e.target.value)}
                      placeholder="Contoh: PT Sinergi Karya"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  {errors.companyName && (
                    <p className="text-xs text-red-700 mt-1.5">{errors.companyName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-subdomain" className="block text-sm font-medium text-slate-700 mb-1.5">
                    URL Ruang Kerja
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-subdomain"
                      type="text"
                      value={subdomain}
                      onChange={(e) => {
                        setSubdomainTouched(true);
                        setSubdomain(e.target.value);
                      }}
                      placeholder="sinergi-karya"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <p className="text-xs font-mono text-slate-500 mt-1.5 truncate">{previewUrl}</p>
                  {errors.subdomain && <p className="text-xs text-red-700 mt-1">{errors.subdomain}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="reg-admin-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Lengkap Admin HR
                  </label>
                  <input
                    id="reg-admin-name"
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Contoh: Rina Kusuma"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                  {errors.adminName && <p className="text-xs text-red-700 mt-1.5">{errors.adminName}</p>}
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Alamat Gmail Admin
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="nama.anda@gmail.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                  {errors.adminEmail && <p className="text-xs text-red-700 mt-1.5">{errors.adminEmail}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="reg-size" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Jumlah Karyawan
                  </label>
                  <select
                    id="reg-size"
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                  >
                    <option value="1–50 karyawan">1–50 karyawan</option>
                    <option value="51–200 karyawan">51–200 karyawan</option>
                    <option value="201–500 karyawan">201–500 karyawan</option>
                    <option value="500+ karyawan">500+ karyawan</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-industry" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Bidang Industri
                  </label>
                  <select
                    id="reg-industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none"
                  >
                    <option value="Teknologi & Layanan Digital">Teknologi & Layanan Digital</option>
                    <option value="Manufaktur & Distribusi">Manufaktur & Distribusi</option>
                    <option value="Ritel & F&B">Ritel & F&B</option>
                    <option value="Jasa Keuangan & Konsultan">Jasa Keuangan & Konsultan</option>
                    <option value="Kesehatan & Pendidikan">Kesehatan & Pendidikan</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span className="text-sm text-slate-600">
                    Saya menyetujui Syarat Layanan dan Kebijakan Privasi LokaHR serta mengizinkan
                    pengiriman email aktivasi dan kredensial ruang kerja ke alamat Gmail di atas.
                  </span>
                </label>
                {errors.acceptedTerms && (
                  <p className="text-xs text-red-700 mt-1.5">{errors.acceptedTerms}</p>
                )}
              </div>

              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer text-left"
                >
                  Sudah punya ruang kerja? Masuk di sini
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Daftar & Kirim Aktivasi
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
