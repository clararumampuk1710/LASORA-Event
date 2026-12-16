"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Camera, User, CheckCircle, ArrowLeft } from 'lucide-react';
import { FAKULTAS_LIST } from '@/lib/constants';
import { sendEmailNotification } from '@/lib/sendEmail';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';

const PRODI_BY_FAKULTAS: Record<string, string[]> = {
  'Fakultas Sains dan Teknologi': [
    'Teknik Informatika',
    'Sistem Informasi',
    'Matematika',
    'Fisika',
    'Kimia',
    'Biologi',
    'Agribisnis',
    'Teknik Pertambangan'
  ],
  'Fakultas Tarbiyah dan Keguruan': [
    'Manajemen Pendidikan',
    'Pendidikan Agama Islam',
    'Pendidikan Bahasa Arab',
    'Pendidikan Guru Madrasah Ibtidaiyah (PGMI)',
    'Pendidikan Islam Anak Usia Dini (PIAUD)',
    'Pendidikan Matematika',
    'Tadris Bahasa Indonesia',
    'Tadris Bahasa Inggris',
    'Pendidikan IPS',
    'Pendidikan Biologi',
    'Pendidikan Kimia',
    'Pendidikan Fisika'
  ],
  'Fakultas Adab dan Humaniora': [
    'Bahasa dan Sastra Arab',
    'Sejarah Peradaban Islam',
    'Tarjamah (Terjemahan Arab–Indonesia)',
    'Sastra Inggris',
    'Ilmu Perpustakaan'
  ],
  'Fakultas Ushuluddin': [
    'Studi Agama-Agama',
    'Aqidah dan Filsafat Islam',
    'Ilmu Al-Qur\'an dan Tafsir',
    'Ilmu Hadis',
    'Tasawuf dan Psikoterapi'
  ],
  'Fakultas Syariah dan Hukum': [
    'Perbandingan Mazhab',
    'Hukum Keluarga',
    'Ilmu Hukum',
    'Hukum Ekonomi Syariah',
    'Hukum Tata Negara',
    'Hukum Pidana Islam'
  ],
  'Fakultas Ilmu Dakwah dan Ilmu Komunikasi': [
    'Komunikasi dan Penyiaran Islam',
    'Jurnalistik',
    'Bimbingan dan Penyuluhan Islam',
    'Manajemen Dakwah',
    'Pengembangan Masyarakat Islam',
    'Kesejahteraan Sosial'
  ],
  'Fakultas Dirasat Islamiyah': [
    'Dirasat Islamiyah (program khusus kajian Islam)'
  ],
  'Fakultas Psikologi': [
    'Psikologi'
  ],
  'Fakultas Ekonomi dan Bisnis': [
    'Manajemen',
    'Akuntansi',
    'Ekonomi Pembangunan',
    'Perbankan Syariah'
  ],
  'Fakultas Ilmu Kesehatan': [
    'Kesehatan Masyarakat',
    'Farmasi',
    'Ilmu Keperawatan'
  ],
  'Fakultas Ilmu Sosial dan Ilmu Politik': [
    'Sosiologi',
    'Ilmu Politik',
    'Hubungan Internasional'
  ],
  'Fakultas Kedokteran': [
    'Pendidikan Dokter'
  ]
};

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [role, setRole] = useState<'mahasiswa' | 'panitia'>('mahasiswa');
  
  // Form States
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [fakultas, setFakultas] = useState('Fakultas Sains dan Teknologi');
  const [programStudi, setProgramStudi] = useState('Teknik Informatika');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleFakultasChange = (newFakultas: string) => {
    setFakultas(newFakultas);
    const prodis = PRODI_BY_FAKULTAS[newFakultas] || [];
    if (prodis.length > 0) {
      setProgramStudi(prodis[0]);
    } else {
      setProgramStudi('');
    }
  };
  
  // Profile picture mock upload
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  
  // UI States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Password dan konfirmasi password tidak cocok.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          nama,
          nim,
          noTelepon,
          fakultas,
          programStudi,
          role,
          avatarUrl: avatarPreview || undefined,
        }),
      });
      const result = await response.json() as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || 'Pendaftaran gagal. Silakan coba lagi.');
      }

      await sendEmailNotification(
        email,
        'Selamat Datang di UINova! 🎓',
        `<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; rounded: 12px;">
          <h2 style="color: #062863;">Selamat Datang di UINova!</h2>
          <p>Halo <strong>${nama}</strong>,</p>
          <p>Selamat, akun Anda telah berhasil terdaftar di platform <strong>UINova</strong>.</p>
          <p>Kini Anda bisa menemukan puluhan kegiatan akademik menarik, mendaftar ke seminar/webinar/workshop, dan mengumpulkan sertifikat digital Anda secara instan.</p>
          <br/>
          <p style="font-size: 11px; color: #888;">Salam hangat,<br/>Tim Pengembang UINova</p>
        </div>`
      );

      setSuccessMsg('Pendaftaran Berhasil! Silakan masuk menggunakan akun baru Anda.');
      setTimeout(() => router.push('/login'), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pendaftaran gagal. Silakan coba lagi.');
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
            alt="Library" 
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-[#062863]/80 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#062863]/90 via-[#062863]/40 to-[#062863]/20"></div>
        </div>

        <div className="relative z-10 px-16 text-white max-w-xl text-center">
          <h1 className="text-4xl font-extrabold leading-tight mb-4 font-display">
            Mulai perjalanan akademikmu bersama UINova
          </h1>
          <p className="text-white/70 text-sm leading-relaxed">
            Bergabung untuk menemukan seminar, webinar, workshop, dan berbagai peluang pengembangan diri.
          </p>
          
          {/* Progress Indicators / Dots */}
          <div className="flex gap-2 mt-8 justify-center">
            <span className="w-8 h-1.5 rounded-full bg-[#C9A84C]"></span>
            <span className="w-2 h-1.5 rounded-full bg-white/20"></span>
            <span className="w-2 h-1.5 rounded-full bg-white/20"></span>
          </div>
        </div>
      </div>

      {/* SISI KANAN - FORM */}
      <div className="w-full lg:w-1/2 flex flex-col justify-start items-center px-6 pt-24 pb-8 md:px-16 lg:px-20 overflow-y-auto relative min-h-screen">
        
        {/* Kembali ke Beranda & Language Switcher */}
        <Link href="/" className="absolute top-8 left-8 md:top-10 md:left-10 inline-flex items-center gap-2 text-[#062863] text-sm font-semibold hover:underline z-20">
          <ArrowLeft className="w-4.5 h-4.5" /> {t('common.back')}
        </Link>
        <div className="absolute top-6 right-6 md:top-9 md:right-10 z-20">
          <LanguageSwitcher />
        </div>

        <div className="w-full max-w-md space-y-6 mt-12 md:mt-16 flex flex-col">
          {/* LOGO */}
          <div className="flex items-center gap-3">
            <img 
              src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
              alt="UINova Logo" 
              className="w-10 h-10 object-contain bg-white rounded-full"
            />
            <div>
              <span className="font-black text-[#062863] text-xl font-display tracking-tight">{t('common.appName')}</span>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase">{t('auth.registerTagline')}</p>
            </div>
          </div>

          {/* TAB SELECTOR */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setRole('mahasiswa')}
              className={`p-4 text-left border rounded-2xl transition-all duration-200 cursor-pointer ${
                role === 'mahasiswa'
                  ? 'bg-[#EEF2FF] border-[#062863] text-[#062863] shadow-sm shadow-[#062863]/5'
                  : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300'
              }`}
            >
              <p className="font-extrabold text-sm font-display">{t('auth.roleMahasiswa')}</p>
              <p className={`text-[10px] mt-0.5 leading-normal ${role === 'mahasiswa' ? 'text-[#062863]/70' : 'text-gray-400/80'}`}>
                {t('auth.registerMahasiswaRoleDesc')}
              </p>
            </button>
            
            <button
              type="button"
              onClick={() => setRole('panitia')}
              className={`p-4 text-left border rounded-2xl transition-all duration-200 cursor-pointer ${
                role === 'panitia'
                  ? 'bg-[#EEF2FF] border-[#062863] text-[#062863] shadow-sm shadow-[#062863]/5'
                  : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300'
              }`}
            >
              <p className="font-extrabold text-sm font-display">{t('auth.rolePanitia')}</p>
              <p className={`text-[10px] mt-0.5 leading-normal ${role === 'panitia' ? 'text-[#062863]/70' : 'text-gray-400/80'}`}>
                {t('auth.registerPanitiaRoleDesc')}
              </p>
            </button>
          </div>

          {/* STATUS MESSAGES */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}
          
          {successMsg && (
            <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* REGISTER FORM */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* PROFILE PICTURE UPLOAD */}
            <div className="flex flex-col items-center justify-center space-y-2 py-2">
              <div className="relative w-24 h-24">
                {/* Image Container with onClick for Preview */}
                <div 
                  onClick={() => avatarPreview && setShowPreviewModal(true)}
                  className={`w-full h-full rounded-full border-2 border-[#062863]/15 overflow-hidden bg-gray-50 flex items-center justify-center shadow-sm ${avatarPreview ? 'cursor-zoom-in hover:border-[#062863]/45 transition-all' : ''}`}
                  title={avatarPreview ? 'Klik untuk memperbesar foto' : ''}
                >
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-12 h-12 text-gray-300" />
                  )}
                </div>
                {/* Camera upload button */}
                <label 
                  htmlFor="avatar-input"
                  className="absolute bottom-0 right-0 bg-[#062863] text-white p-2 rounded-full cursor-pointer hover:bg-[#1B2D5B] transition-all shadow-md z-10 flex items-center justify-center border-2 border-white translate-x-1 translate-y-1"
                >
                  <Camera className="w-4 h-4" />
                  <input 
                    type="file" 
                    id="avatar-input"
                    accept="image/*" 
                    onChange={handleAvatarChange} 
                    className="hidden" 
                  />
                </label>
              </div>
              <span className="text-[10px] text-gray-400 font-bold tracking-wider uppercase cursor-pointer mt-2">
                {avatarPreview ? 'Klik foto untuk memperbesar' : 'Unggah Foto Profil'}
              </span>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Masukkan nama lengkap"
                className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
              />
            </div>

            {/* NIM/NIP & Jenis Kelamin Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                  {role === 'mahasiswa' ? 'NIM' : 'NIP / ID Panitia'}
                </label>
                <input
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder={role === 'mahasiswa' ? '12345678' : '19871234'}
                  className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                  No. Telepon
                </label>
                <input
                  type="tel"
                  required
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  placeholder="081234567890"
                  className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
                />
              </div>
            </div>

            {/* Fakultas */}
            <div>
              <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                {role === 'mahasiswa' ? 'Fakultas' : 'Fakultas / Unit Kerja'}
              </label>
              <select
                value={fakultas}
                onChange={(e) => handleFakultasChange(e.target.value)}
                className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
              >
                {FAKULTAS_LIST.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            {/* Program Studi / Unit Organisasi */}
            <div>
              <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                {role === 'mahasiswa' ? 'Program Studi' : 'Unit / Lembaga Organisasi'}
              </label>
              <select
                value={programStudi}
                onChange={(e) => setProgramStudi(e.target.value)}
                className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
              >
                {(PRODI_BY_FAKULTAS[fakultas] || []).map((prodi) => (
                  <option key={prodi} value={prodi}>{prodi}</option>
                ))}
                {role === 'panitia' && (
                  <>
                    <option value={`DEMA ${fakultas}`}>DEMA {fakultas}</option>
                    <option value={`SEMA ${fakultas}`}>SEMA {fakultas}</option>
                    <option value="Himpunan Mahasiswa Program Studi (HMPS)">Himpunan Mahasiswa (HMPS)</option>
                  </>
                )}
              </select>
            </div>

            {/* Email UIN */}
            <div>
              <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                Email UIN
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'mahasiswa' ? "nama@mhs.uinjkt.ac.id" : "nama@uinjkt.ac.id"}
                className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
              />
            </div>

            {/* Password & Konfirmasi */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">
                  Konfirmasi
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs px-4 py-3 border border-gray-200 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold py-3.5 px-4 rounded-xl text-xs tracking-wider uppercase transition-all shadow-md shadow-[#062863]/10 disabled:opacity-50 mt-6 cursor-pointer"
            >
              {loading ? 'Mendaftarkan...' : 'Daftar'}
            </button>
          </form>

          {/* Footer Form */}
          <div className="text-center text-xs text-gray-400">
            <p>
              Sudah memiliki akun?{' '}
              <Link href="/login" className="text-[#062863] font-bold hover:underline">
                Masuk
              </Link>
            </p>
          </div>

          <div className="text-center text-[10px] text-gray-400/70">
            <p>© 2026 UIN Syarif Hidayatullah Jakarta. All rights reserved.</p>
          </div>

        </div>
      </div>

      {/* MODAL IMAGE PREVIEW */}
      {showPreviewModal && avatarPreview && (
        <div 
          className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setShowPreviewModal(false)}
        >
          <div 
            className="relative max-w-lg max-h-[80vh] bg-white rounded-3xl overflow-hidden shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={avatarPreview} 
              alt="Avatar Full Preview" 
              className="max-w-full max-h-[70vh] rounded-2xl object-contain"
            />
            <div className="flex justify-between items-center px-4 py-3 bg-white">
              <span className="text-xs font-bold text-gray-500">Pratinjau Foto Profil</span>
              <button 
                onClick={() => setShowPreviewModal(false)}
                className="text-xs font-bold text-red-500 hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}