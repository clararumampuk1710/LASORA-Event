"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Check, ArrowLeft } from 'lucide-react';
import type { UserRole } from '@/types/user';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';

const ROLE_DASHBOARD: Record<UserRole, string> = {
  mahasiswa: '/mahasiswa/dashboard',
  panitia: '/panitia/dashboard',
  admin: '/admin/dashboard',
};

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
  
  // Login States
  const [role, setRole] = useState<UserRole>('mahasiswa');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // UI States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe, role }),
      });
      const result = await response.json() as {
        error?: string;
        user?: { role: UserRole };
      };

      if (!response.ok || !result.user) {
        throw new Error(result.error || 'Email atau password salah.');
      }

      setSuccessMsg('Berhasil Masuk! Mengarahkan ke Dashboard...');
      window.setTimeout(() => router.replace(ROLE_DASHBOARD[result.user!.role]), 600);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Terjadi kesalahan saat masuk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans">
      
      {/* SISI KIRI - HERO BANNER */}
      <div className="relative hidden lg:flex lg:w-1/2 bg-[#062863] justify-center items-center overflow-hidden">
        {/* Background Image with Transparent Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80" 
            alt="Students Studying" 
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-[#062863]/80 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#062863]/90 via-[#062863]/40 to-[#062863]/20"></div>
        </div>

        <div className="relative z-10 px-16 text-white max-w-xl text-center">
          <h1 className="text-4xl font-extrabold leading-tight mb-4 font-display">
            {t('auth.loginHeroTitle')}
          </h1>
          <p className="text-white/70 text-sm leading-relaxed">
            {t('auth.loginHeroSubtitle')}
          </p>
        </div>
      </div>

      {/* SISI KANAN - FORM */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center px-6 py-12 md:px-16 lg:px-20 relative min-h-screen">
        
        {/* Kembali ke Beranda & Language Switcher */}
        <Link href="/" className="absolute top-8 left-8 md:top-10 md:left-10 inline-flex items-center gap-2 text-[#062863] text-sm font-semibold hover:underline">
          <ArrowLeft className="w-4.5 h-4.5" /> {t('common.back')}
        </Link>
        <div className="absolute top-6 right-6 md:top-9 md:right-10">
          <LanguageSwitcher />
        </div>

        <div className="w-full max-w-md space-y-8 mt-12 md:mt-16">

          {/* LOGO */}
          <div className="flex flex-col items-start text-left">
            <div className="flex items-center gap-3 mb-4">
              <img 
                src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
                alt="UINova Logo" 
                className="w-12 h-12 object-contain bg-white rounded-full"
              />
              <h1 className="text-3xl font-black text-[#062863] font-display tracking-tight">UINova</h1>
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t('auth.loginTitle')}</h3>
            <p className="text-xs text-gray-400 mt-1 font-medium">{t('auth.loginSubtitle')}</p>
          </div>

          {/* ROLE SELECTOR (Pill style slider) */}
          <div className="flex bg-gray-100 p-1.5 rounded-2xl border border-gray-200">
            {(['mahasiswa', 'panitia', 'admin'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-3 text-xs font-extrabold rounded-xl capitalize transition-all duration-200 cursor-pointer ${
                  role === r
                    ? 'bg-white text-[#062863] shadow-md shadow-gray-200'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {r === 'mahasiswa' ? t('auth.roleMahasiswa') : r === 'panitia' ? t('auth.rolePanitia') : t('auth.roleAdmin')}
              </button>
            ))}
          </div>

          {/* STATUS MESSAGES */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}
          
          {successMsg && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-green-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin} className="space-y-5">
            
            {/* Email Field */}
            <div>
              <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                {t('auth.emailLabel')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  role === 'mahasiswa' 
                    ? "nama@mhs.uinjkt.ac.id" 
                    : role === 'panitia' 
                    ? "nama@panitia.uinjkt.ac.id" 
                    : "admin@uinova.ac.id"
                }
                className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
              />
            </div>

            {/* Password Field */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider">
                  {t('auth.passwordLabel')}
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password Row */}
            <div className="flex justify-between items-center text-xs font-semibold">
              <label className="flex items-center gap-2 text-gray-500 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-gray-300 text-[#062863] focus:ring-[#062863] w-4 h-4 cursor-pointer" 
                />
                <span>{t('auth.rememberMe')}</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold py-3.5 px-4 rounded-xl text-xs tracking-wider uppercase transition-all shadow-md shadow-[#062863]/10 disabled:opacity-50 mt-4 cursor-pointer"
            >
              {loading ? t('auth.loggingIn') : t('auth.loginButton')}
            </button>

          </form>

          {/* Footer Form */}
          <div className="text-center text-xs text-gray-400">
            <p>
              {t('auth.noAccount')}{' '}
              <Link href="/register" className="text-[#062863] font-bold hover:underline">
                {t('auth.registerLink')}
              </Link>
            </p>
          </div>

          <div className="text-center text-[10px] text-gray-400/70 pt-6">
            <p>© 2026 UIN Syarif Hidayatullah Jakarta. All rights reserved.</p>
          </div>

        </div>
      </div>

    </div>
  );
}