import { useState, type FormEvent } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Globe, Mail, User } from 'lucide-react';
import type { AppScreen } from '../../types/hr';
import {
  buildWorkspaceUrl,
  slugifySubdomain,
  validateRegistrationForm,
  type RegistrationInput,
} from '../../utils/hrLogic';
import { BrandLogo } from '../BrandLogo';

interface RegisterViewProps {
  onCompleteRegistration: (input: RegistrationInput) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function RegisterView({ onCompleteRegistration, onNavigate }: RegisterViewProps) {
  const [companyName, setCompanyName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [companySize, setCompanySize] = useState('51–200 karyawan');
  const [industry, setIndustry] = useState('Teknologi & Layanan Digital');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleCompanyChange = (val: string) => {
    setCompanyName(val);
    if (!subdomainEdited) {
      setSubdomain(slugifySubdomain(val));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const payload: RegistrationInput = {
      companyName,
      subdomain: subdomain || slugifySubdomain(companyName),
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

  return (
    <div className="min-h-screen bg-[#FAF7FA] flex flex-col justify-center py-10 px-4">
      <div className="w-full max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#625B6E] hover:text-[#E60F6B] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Halaman Login
        </button>

        <div className="oxd-card overflow-hidden">
          <div className="oxd-topbar-gradient px-6 py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold">Daftar Ruang Kerja Tenant Baru</h1>
              <p className="text-xs text-white/90 mt-1">
                Buat tenant HRIS terisolasi untuk perusahaan Anda (FR-001 • Onboarding SaaS).
              </p>
            </div>
            <div className="bg-white rounded-xl px-4 py-2.5 self-start shadow-sm">
              <BrandLogo size="sm" />
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-company" className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B24] mb-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#E60F6B]" />
                  Nama Perusahaan
                </label>
                <input
                  id="reg-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  placeholder="PT Maju Bersama Nusantara"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none"
                />
                {errors.companyName && <p className="text-xs text-[#D64545] mt-1 font-medium">{errors.companyName}</p>}
              </div>

              <div>
                <label htmlFor="reg-sub" className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B24] mb-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#E60F6B]" />
                  Subdomain Tenant
                </label>
                <input
                  id="reg-sub"
                  type="text"
                  value={subdomain}
                  onChange={(e) => {
                    setSubdomainEdited(true);
                    setSubdomain(slugifySubdomain(e.target.value));
                  }}
                  placeholder="maju-bersama"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none"
                />
                <p className="text-[11px] text-[#3975B7] font-mono mt-1 truncate">
                  {buildWorkspaceUrl(subdomain || 'perusahaan')}
                </p>
                {errors.subdomain && <p className="text-xs text-[#D64545] mt-0.5 font-medium">{errors.subdomain}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-admin" className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B24] mb-1.5">
                  <User className="w-3.5 h-3.5 text-[#E60F6B]" />
                  Nama Lengkap Tenant Admin
                </label>
                <input
                  id="reg-admin"
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Rina Kusuma"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none"
                />
                {errors.adminName && <p className="text-xs text-[#D64545] mt-1 font-medium">{errors.adminName}</p>}
              </div>

              <div>
                <label htmlFor="reg-email" className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B24] mb-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#E60F6B]" />
                  Email Kerja / Admin
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="rina@majubersama.co.id"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2D6DF] rounded-xl focus:border-[#E60F6B] focus:ring-2 focus:ring-[#FDEBF3] outline-none"
                />
                {errors.adminEmail && <p className="text-xs text-[#D64545] mt-1 font-medium">{errors.adminEmail}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-size" className="block text-xs font-bold text-[#1E1B24] mb-1.5">
                  Skala Karyawan
                </label>
                <select
                  id="reg-size"
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2D6DF] rounded-xl bg-white focus:border-[#E60F6B] outline-none"
                >
                  <option>1–50 karyawan (Starter)</option>
                  <option>51–200 karyawan (Business)</option>
                  <option>201–500 karyawan (Enterprise)</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-industry" className="block text-xs font-bold text-[#1E1B24] mb-1.5">
                  Industri
                </label>
                <select
                  id="reg-industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2D6DF] rounded-xl bg-white focus:border-[#E60F6B] outline-none"
                >
                  <option>Teknologi & Layanan Digital</option>
                  <option>Distribusi & Logistik</option>
                  <option>Manufaktur</option>
                  <option>Ritel & F&B</option>
                  <option>Jasa Profesional</option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#625B6E] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 accent-[#E60F6B]"
              />
              <span>
                Saya menyetujui ketentuan layanan SaaS multi-tenant lokaHR dan kebijakan pemrosesan data sesuai UU No. 27/2022.
              </span>
            </label>
            {errors.acceptedTerms && <p className="text-xs text-[#D64545] font-medium">{errors.acceptedTerms}</p>}

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#16845B] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Tenant otomatis aktif & terisolasi
              </span>
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-2.5 rounded-full text-sm font-bold text-white bg-gradient-to-r from-[#D90B63] to-[#F43386] hover:from-[#C40B5B] hover:to-[#E60F6B] shadow-[0_6px_16px_rgba(230,15,107,0.28)] transition-all cursor-pointer"
              >
                Buat Tenant & Masuk
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
