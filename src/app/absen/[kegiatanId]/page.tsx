"use client";
import React, { useState, useEffect, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Building, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight,
  ArrowLeft,
  Loader2,
  Lock
} from 'lucide-react';
import { getKegiatanById, validateQrToken, isUserRegistered, isUserHadir, getWaktuHadir, recordAbsensi, daftarKegiatan, seedDefaultData } from '@/lib/dataStore';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { localizeDefaultActivity } from '@/lib/localizeDefaultActivity';

interface Activity {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  time: string;
  location: string;
  speaker: string;
  image_url: string;
  organizerName?: string;
  organizerAvatar?: string;
}

const fstActivities: Record<string, Activity> = {
  'evt-001': {
    id: 'evt-001',
    title: "Workshop Pengembangan Aplikasi Web Modern dengan Next.js & Supabase",
    description: "Workshop praktis untuk mahasiswa yang ingin membangun aplikasi web modern secara end-to-end dengan Next.js dan database Supabase.",
    category: "WORKSHOP",
    date: "21 Juli 2026",
    time: "09.00 - 12.00 WIB",
    location: "Auditorium FST Lt. 4",
    speaker: "Dr. Ahmad Fauzi, M.Kom",
    image_url: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400&auto=format&fit=crop&q=80"
  },
  'evt-002': {
    id: 'evt-002',
    title: "Seminar Transformasi Digital & Tata Kelola Sistem Informasi di Era Industri 5.0",
    description: "Seminar yang membahas bagaimana organisasi merancang strategi transformasi digital serta menerapkan tata kelola sistem informasi yang baik.",
    category: "SEMINAR",
    date: "21 Juli 2026",
    time: "13.00 - 15.30 WIB",
    location: "Teater FST",
    speaker: "Rina Kartika, M.T.I",
    image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80"
  },
  'evt-003': {
    id: 'evt-003',
    title: "Webinar Data Science & Pemodelan Matematika untuk Pengambilan Keputusan",
    description: "Webinar daring yang mengupas penerapan konsep matematika dalam data science, aljabar linear, dan pemodelan prediktif.",
    category: "WEBINAR",
    date: "22 Juli 2026",
    time: "09.30 - 11.30 WIB",
    location: "Online (Zoom Meeting)",
    speaker: "Dr. Siti Nurhaliza, M.Si",
    image_url: "https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=400&auto=format&fit=crop&q=80"
  },
  'evt-004': {
    id: 'evt-004',
    title: "Kuliah Umum Energi Terbarukan & Peran Fisika dalam Transisi Energi Nasional",
    description: "Kuliah umum yang membahas peran ilmu fisika dalam pengembangan energi terbarukan seperti surya, angin, dan hidrogen.",
    category: "KULIAH UMUM",
    date: "22 Juli 2026",
    time: "13.00 - 15.00 WIB",
    location: "Auditorium FST Lt. 4",
    speaker: "Prof. Dr. Bambang Sutrisno, M.Sc",
    image_url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&auto=format&fit=crop&q=80"
  },
  'evt-005': {
    id: 'evt-005',
    title: "Workshop Teknik Analisis Instrumen Laboratorium & Keselamatan Kerja Kimia",
    description: "Workshop tentang pengoperasian instrumen analisis laboratorium sekaligus penerapan prosedur keselamatan kerja (K3).",
    category: "WORKSHOP",
    date: "23 Juli 2026",
    time: "09.00 - 12.00 WIB",
    location: "Laboratorium Kimia FST",
    speaker: "Dr. Dewi Anggraini, M.Si",
    image_url: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=400&auto=format&fit=crop&q=80"
  },
  'evt-006': {
    id: 'evt-006',
    title: "Seminar Bioteknologi & Konservasi Keanekaragaman Hayati Indonesia",
    description: "Seminar yang mengangkat perkembangan bioteknologi serta upaya konservasi keanekaragaman hayati Indonesia.",
    category: "SEMINAR",
    date: "23 Juli 2026",
    time: "13.00 - 15.30 WIB",
    location: "Teater FST",
    speaker: "Dr. Rahmawati Putri, M.Si",
    image_url: "https://images.unsplash.com/photo-1532187643603-ba119ca4109e?w=400&auto=format&fit=crop&q=80"
  },
  'evt-007': {
    id: 'evt-007',
    title: "Webinar Digital Farming & Strategi Pemasaran Produk Pertanian Modern",
    description: "Webinar daring tentang penerapan teknologi digital dalam pertanian modern dan strategi pemasaran produk agribisnis.",
    category: "WEBINAR",
    date: "24 Juli 2026",
    time: "09.30 - 11.30 WIB",
    location: "Online (Zoom Meeting)",
    speaker: "Ir. Hendra Wijaya, M.M",
    image_url: "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=400&auto=format&fit=crop&q=80"
  },
  'evt-008': {
    id: 'evt-008',
    title: "Kuliah Umum Pertambangan Berkelanjutan & Reklamasi Lingkungan Pasca Tambang",
    description: "Kuliah umum yang membahas praktik pertambangan berkelanjutan (good mining practice) dan pentingnya reklamasi lingkungan.",
    category: "KULIAH UMUM",
    date: "24 Juli 2026",
    time: "13.00 - 15.00 WIB",
    location: "Auditorium FST Lt. 4",
    speaker: "Dr. Ir. Yusuf Maulana, M.T",
    image_url: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=400&auto=format&fit=crop&q=80"
  }
};

export default function AbsenPage({ params: paramsPromise }: { params: Promise<{ kegiatanId: string }> }) {
  const params = use(paramsPromise);
  const kegiatanId = params.kegiatanId;

  const { user, loading: authLoading } = useAuth();
  const { t, language } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const token = searchParams.get('token');
  const [tokenInput, setTokenInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [hasAttended, setHasAttended] = useState(false);
  const [attendanceTime, setAttendanceTime] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function validateAndLoad() {
      setLoading(true);
      seedDefaultData();
      
      // 1. Validate Token
      if (!token) {
        setIsTokenValid(false);
        setLoading(false);
        return;
      }

      // Check DB tokens via dataStore
      const valid = await validateQrToken(kegiatanId, token);
      setIsTokenValid(valid);

      // 2. Fetch Activity Detail
      const k = await getKegiatanById(kegiatanId);
      if (k) {
        const localizedActivity = localizeDefaultActivity(k, t);
        setActivity({
          id: k.id,
          title: localizedActivity.judul,
          description: localizedActivity.deskripsi,
          category: localizedActivity.kategori,
          date: k.tanggal ? new Date(k.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '',
          time: k.jam || '09.00 WIB',
          location: k.lokasi,
          speaker: k.narasumber,
          image_url: k.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80',
          organizerName: k.penyelenggara_nama || k.fakultas,
          organizerAvatar: k.penyelenggara_avatar_url || undefined,
        });
      } else {
        setActivity(null);
      }

      // 3. If logged in, check registration and attendance status
      if (user && k) {
        const checkStatus = async () => {
          const registered = await isUserRegistered(kegiatanId, user.id);
          setIsRegistered(registered);
          
          const hadir = await isUserHadir(kegiatanId, user.id);
          setHasAttended(hadir);
          if (hadir) {
            const timeStr = await getWaktuHadir(kegiatanId, user.id);
            setAttendanceTime(timeStr);
          }
        };
        checkStatus();
      }

      setLoading(false);
    }

    if (!authLoading) {
      validateAndLoad();
    }
  }, [kegiatanId, token, user, authLoading, language, t]);

  const handleAbsen = async () => {
    if (!user || !activity) return;
    setSubmitting(true);

    if (!isRegistered) {
      alert(t('pages.attendanceFailed'));
      setSubmitting(false);
      return;
    }

    const result = await recordAbsensi(kegiatanId, user.id, activity.title);

    if (result.success) {
      setAttendanceTime(await getWaktuHadir(kegiatanId, user.id));
      setHasAttended(true);
      setSuccess(true);
    } else {
      if (await isUserHadir(kegiatanId, user.id)) {
        setAttendanceTime(await getWaktuHadir(kegiatanId, user.id));
        setHasAttended(true);
        setSuccess(true);
      } else {
        alert(result.error || t('pages.recordAttendanceFailed'));
      }
    }
    setSubmitting(false);
  };

  const handleLoginRedirect = () => {
    const currentUrl = encodeURIComponent(`/absen/${kegiatanId}?token=${token}`);
    router.push(`/login?redirect=${currentUrl}`);
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen bg-[#FAF8F5] items-center justify-center flex-col gap-4">
        <Loader2 className="w-10 h-10 text-[#1B2A63] animate-spin" />
        <p className="text-xs text-gray-400 font-semibold font-sans">{t('absen.validating')}</p>
      </div>
    );
  }

  // 1. Layar Error: Token tidak valid / nonaktif / kegiatan tidak ditemukan
  if (!isTokenValid || !activity) {
    return (
      <div className="relative flex min-h-screen bg-[#FAF8F5] flex-col items-center justify-center p-6 text-center">
        <div className="absolute top-6 right-6">
          <LanguageSwitcher />
        </div>
        <div className="max-w-md w-full bg-white p-8 rounded-[32px] border border-gray-150 shadow-sm space-y-6">
          <div className="w-16 h-16 bg-rose-50 border border-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="font-extrabold text-lg text-[#062863] font-display">{t('absen.invalidTitle')}</h3>
            <p className="text-xs text-gray-400 font-semibold leading-relaxed">
              {t('absen.invalidDesc')}
            </p>
          </div>
          {!token && (
            <div className="space-y-3">
              <input
                type="text"
                value={tokenInput}
                onChange={(event) => setTokenInput(event.target.value)}
                placeholder={t('pages.attendanceTokenPlaceholder')}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm"
              />
              <button
                onClick={() => {
                  if (tokenInput.trim()) {
                    router.replace(`/absen/${kegiatanId}?token=${encodeURIComponent(tokenInput.trim())}`);
                  }
                }}
                className="w-full rounded-xl bg-[#062863] py-3 text-xs font-bold text-white"
              >
                {t('pages.validateAttendanceToken')}
              </button>
            </div>
          )}
          <button
            onClick={() => router.push('/')}
            className="w-full py-3 bg-[#1B2A63] hover:bg-[#111C44] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> {t('common.backToHome')}
          </button>
        </div>
      </div>
    );
  }

  // 5. Layar Sukses Absen (Tampilan Sukses Konfirmasi)
  if (success || hasAttended) {
    return (
      <div className="relative min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-4">
        <div className="absolute top-6 right-6">
          <LanguageSwitcher />
        </div>
        <div className="max-w-md w-full bg-white p-8 rounded-[32px] border border-gray-150 shadow-md text-center space-y-6">
          
          <div className="relative w-44 h-44 mx-auto bg-slate-50 border border-slate-100 rounded-full overflow-hidden flex items-center justify-center">
            {activity.image_url ? (
              <img 
                src={activity.image_url} 
                alt={t('pages.event')}
                className="w-full h-full object-cover"
              />
            ) : (
              <Calendar className="w-16 h-16 text-[#1B2A63]" />
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#062863] text-white border border-[#062863] rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">
            <CheckCircle className="w-3.5 h-3.5" /> {t('absen.confirmedBadge')}
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-black text-[#1B2A63] font-display">{t('absen.successTitle')}</h2>
            <p className="text-xs text-gray-400 font-semibold leading-relaxed px-4">
              {t('absen.successDesc')}
            </p>
          </div>

          {/* Table summary of details */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 text-left text-xs font-semibold text-gray-500 space-y-3.5">
            <div className="flex justify-between items-center">
              <span>{t('common.status')}</span>
              <span className="text-[#062863] font-bold">{t('common.success')}</span>
            </div>
            <hr className="border-slate-100" />
            <div className="flex justify-between items-center">
              <span>{t('absen.recordedAt')}</span>
              <span className="text-[#1B2A63] font-bold">{attendanceTime || '08.15 WIB'}</span>
            </div>
            <hr className="border-slate-100" />
            <div className="flex justify-between items-start gap-4">
              <span>{t('pages.event')}</span>
              <span className="text-[#1B2A63] font-bold text-right leading-tight max-w-[200px]">
                {activity.title}
              </span>
            </div>
          </div>

          <button
            onClick={() => router.push('/mahasiswa/event-saya')}
            className="w-full py-3 bg-[#1B2A63] hover:bg-[#111C44] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
          >
            {t('absen.viewMyEvents')} <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[9px] text-gray-400 font-semibold text-center italic">
            {t('pages.attendanceCertificateDelay')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center py-8 px-4 font-sans text-[#0A2540]">
      
      {/* HEADER LOGO & LANGUAGE SWITCHER */}
      <header className="max-w-4xl w-full flex items-center justify-between gap-2 mb-6">
        <div className="flex items-center gap-2">
          <img 
            src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
            alt={t('pages.universityLogo')}
            className="w-8 h-8 object-contain bg-white rounded-full p-0.5 border border-slate-100 shadow-sm"
          />
          <div className="text-left">
            <span className="font-black text-xs text-[#1B2A63] font-display tracking-tight block">{t('common.appName')}</span>
            <p className="text-[8px] text-gray-400 font-extrabold tracking-wider uppercase">{t('landing.badge')}</p>
          </div>
        </div>
        <LanguageSwitcher />
      </header>

      <div className="max-w-4xl w-full space-y-6">
        
        {/* TITLE SECTION */}
        <div className="text-center sm:text-left space-y-1 max-w-md mx-auto sm:max-w-none">
          <h1 className="text-xl md:text-2xl font-black text-[#1B2A63] font-display leading-tight">{t('absen.scanTitle')}</h1>
          <p className="text-[11px] text-gray-400 font-semibold">
            {t('pages.attendancePreconfirm')}
          </p>
        </div>

        {/* DETAILS GRID LAYOUT */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* COLUMN 1 & 2: MAIN CARD DETAILS */}
          <div className="md:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="bg-[#FAF5E6] text-[#9A7828] text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-[#EFE6CE]">
                  {activity.category}
                </span>
                
                {/* Logo UIN mini side header illustration */}
                <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-400 rounded-xl flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-lg md:text-xl font-bold text-[#1B2A63] font-display leading-snug">{activity.title}</h2>
                <p className="text-xs text-gray-500 leading-relaxed font-medium">
                  {activity.description}
                </p>
              </div>

              <div className="h-44 sm:h-56 w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                <img
                  src={activity.image_url}
                  alt={activity.title}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Sub horizontal metadata icons row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <div className="text-[10px] leading-tight">
                  <span className="text-[8px] text-gray-400 font-bold block uppercase">{t('pages.date')}</span>
                  <span className="font-extrabold text-[#062863]">{activity.date}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div className="text-[10px] leading-tight">
                  <span className="text-[8px] text-gray-400 font-bold block uppercase">{t('common.time')}</span>
                  <span className="font-extrabold text-[#062863]">{activity.time}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <div className="text-[10px] leading-tight">
                  <span className="text-[8px] text-gray-400 font-bold block uppercase">{t('pages.location')}</span>
                  <span className="font-extrabold text-[#062863]">{activity.location}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                  {activity.organizerAvatar ? (
                    <img
                      src={activity.organizerAvatar}
                      alt={activity.organizerName || t('pages.organizer')}
                      className="h-full w-full rounded-lg object-cover"
                    />
                  ) : (
                    <Building className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="text-[10px] leading-tight">
                  <span className="text-[8px] text-gray-400 font-bold block uppercase">{t('pages.organizer')}</span>
                  <span className="font-extrabold text-[#062863]">{activity.organizerName || 'FST'}</span>
                </div>
              </div>
            </div>

          </div>

          {/* COLUMN 3: SIDE ACTIONS CARD */}
          <div className="space-y-6">
            
            {/* Student status preview card */}
            {user ? (
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 overflow-hidden rounded-full border border-slate-100 bg-slate-50 shrink-0">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.nama}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-[#062863] text-sm font-bold text-white">
                        {user.nama.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-extrabold text-sm text-[#1B2A63] leading-none">{user.nama}</h3>
                    <p className="text-[10px] text-gray-400 font-semibold">
                      {user.role === "panitia" ? user.nip || user.email : user.nim || user.email}
                    </p>
                  </div>
                </div>

                <hr className="border-gray-100" />

                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-gray-400 font-black uppercase tracking-wider">{t('pages.registrationStatus')}</span>
                  {isRegistered ? (
                    <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-[9px] font-black border border-emerald-100 flex items-center gap-1 uppercase tracking-wide">
                      ● {t('pages.participantRegistered')}
                    </span>
                  ) : (
                    <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-[9px] font-black border border-rose-100 flex items-center gap-1 uppercase tracking-wide">
                      ● {t('pages.participantNotRegistered')}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm text-center py-8 space-y-4">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-black text-[#1B2A63]">{t('pages.notSignedIn')}</p>
                  <p className="text-[10px] text-gray-400 font-semibold leading-relaxed px-4">
                    {t('pages.attendanceSignInPrompt')}
                  </p>
                </div>
                <button
                  onClick={handleLoginRedirect}
                  className="w-full py-2.5 bg-[#1B2A63] hover:bg-[#111C44] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all tracking-wider shadow-sm cursor-pointer"
                >
                  {t('absen.loginToAttend')}
                </button>
              </div>
            )}

            {/* Absen action card */}
            <div className="bg-[#0b2463] text-white rounded-[32px] p-6 shadow-md flex flex-col justify-between min-h-[180px] space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-base">📇</span>
                  <h3 className="font-extrabold text-sm tracking-wide">{t('pages.confirmNow')}</h3>
                </div>
                <p className="text-[10px] text-white/70 font-semibold leading-relaxed">
                  {isRegistered 
                    ? t('pages.attendanceInstructions')
                    : t('pages.attendanceNotRegisteredWarning')}
                </p>
              </div>

              {user ? (
                <button
                  onClick={handleAbsen}
                  disabled={submitting || !isRegistered}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:bg-white/10 disabled:text-white/40 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> {t('absen.submitting')}
                    </>
                  ) : (
                    <>
                      {isRegistered ? t('absen.attendNow') : t('pages.participantNotRegistered')} <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  disabled
                  className="w-full py-3 bg-white/10 text-white/50 font-extrabold text-xs uppercase rounded-xl transition-all cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {t('pages.pleaseSignInFirst')}
                </button>
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
