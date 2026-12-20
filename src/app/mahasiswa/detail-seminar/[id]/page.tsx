"use client";
import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import MahasiswaPaperUpload from '@/components/MahasiswaPaperUpload';
import { 
  ArrowLeft,
  MapPin,
  UserCheck,
  CheckCircle,
  AlertTriangle,
  Bell,
  Calendar,
  Video,
  Users
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { sendNativeNotification } from '@/lib/pushNotifications';
import { sendEmailNotification } from '@/lib/sendEmail';
import { localizeDefaultActivity } from '@/lib/localizeDefaultActivity';
import {
  getKegiatanById,
  daftarKegiatan,
  isUserRegistered,
  getAllPembicara,
  getRundownByKegiatan,
  getPendaftaranByUserApi,
  type Pembicara,
  type RundownSesi,
} from '@/lib/dataStore';

interface Seminar {
  id: string;
  title: string;
  theme: string;
  description: string;
  type: string;
  faculty: string;
  department: string;
  date: string;
  location: string;
  quota: number;
  fee: number;
  registered: number;
  image_url: string;
  skpi_points: number;
  speaker: string;
  status?: string;
  pengumpulan_makalah?: boolean;
}
export default function SeminarDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const { id } = params;
  
  const { user } = useAuth('mahasiswa');
  const { t, language } = useLanguage();
  const router = useRouter();
  const { unreadCount, addNotification } = useNotifications();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');

      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem('uinova_sidebar_collapsed') === 'true');
      };
      window.addEventListener('uinova_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_sidebar_toggle', handleToggle);
    }
  }, []);

  const [seminar, setSeminar] = useState<Seminar | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState<'menunggu_verifikasi' | 'diterima' | 'ditolak'>('ditolak');
  
  const [fetchLoading, setFetchLoading] = useState(true);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [registrationCode, setRegistrationCode] = useState('');
  const [rundown, setRundown] = useState<RundownSesi[]>([]);
  const [pembicara, setPembicara] = useState<Pembicara[]>([]);
  
  useEffect(() => {
    let active = true;
    const fetchSeminarDetails = async () => {
      setFetchLoading(true);
      setStatusMsg({ type: '', text: '' });
      try {
        const kegiatanData = await getKegiatanById(id);
        if (!active) return;
        if (!kegiatanData) {
          setSeminar(null);
          setStatusMsg({ type: 'error', text: t('pages.seminarMissing') });
          return;
        }
        const localizedActivity = localizeDefaultActivity(kegiatanData, t);

        setSeminar({
          id: kegiatanData.id,
          title: localizedActivity.judul,
          theme: localizedActivity.tema,
          description: localizedActivity.deskripsi,
          type: localizedActivity.kategori,
          faculty: kegiatanData.fakultas,
          department: kegiatanData.program_studi,
          date: kegiatanData.tanggal
            ? new Date(`${kegiatanData.tanggal}T00:00:00`).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
              })
            : '',
          location: kegiatanData.lokasi,
          quota: kegiatanData.kuota,
          fee: kegiatanData.biaya_pendaftaran,
          registered: kegiatanData.peserta_terdaftar,
          image_url:
            kegiatanData.image_url ||
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
          skpi_points: 0,
          speaker: kegiatanData.narasumber || t('common.noData'),
          status: kegiatanData.status_pelaksanaan,
          pengumpulan_makalah: Boolean(kegiatanData.pengumpulan_makalah),
        });
        if (user) {
          const reg = await isUserRegistered(id, user.id);
          if (active) setIsRegistered(reg);
          const registrations = await getPendaftaranByUserApi(user.id);
          const currentRegistration = registrations.find((item) => item.kegiatan_id === id);
          if (active && currentRegistration) {
            setRegistrationStatus(currentRegistration.status_pendaftaran);
          }
        }
      } catch (err) {
        if (active) {
          setSeminar(null);
          setStatusMsg({
            type: 'error',
            text: err instanceof Error ? err.message : t('pages.genericError'),
          });
        }
      } finally {
        if (active) setFetchLoading(false);
      }
    };

    void fetchSeminarDetails();
    return () => {
      active = false;
    };
  }, [id, user, language, t]);

  useEffect(() => {
    let active = true;
    if (!seminar) return;
    void Promise.all([getRundownByKegiatan(id), getAllPembicara()])
      .then(([sessions, speakers]) => {
        if (!active) return;
        setRundown(sessions);
        setPembicara(speakers);
      })
      .catch((error: unknown) => {
        if (active) {
          setStatusMsg({
            type: 'error',
            text: error instanceof Error ? error.message : t('pages.genericError'),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [id, seminar?.id, t]);

  const submitRegistration = async () => {
    if (!user) { router.push('/login'); return; }
    if (!seminar) return;

    // Check already registered first (fast local check)
    const registered = await isUserRegistered(id, user.id);
    if (registered) {
      setIsRegistered(true);
      setStatusMsg({ type: 'info', text: t('pages.youAreRegistered') });
      return;
    }

    setRegisterLoading(true);
    setStatusMsg({ type: '', text: '' });

    const result = await daftarKegiatan(id, user.id, user.nama || 'Mahasiswa', seminar.title);

    if (!result.success) {
      setRegisterLoading(false);
      setStatusMsg({ type: 'error', text: result.error || t('pages.registrationFailed') });
      return;
    }

    if (seminar && result.status === 'diterima') {
      setSeminar({ ...seminar, registered: seminar.registered + 1 });
    }
    setIsRegistered(true);
    setRegistrationCode(result.kode);
    setShowSuccessModal(true);
    setRegisterLoading(false);
    setStatusMsg({
      type: 'success',
      text: result.status === 'menunggu_verifikasi'
        ? 'Pembayaran menunggu verifikasi panitia/admin.'
        : t('pages.registrationSuccess'),
    });

    addNotification({
      type: 'pendaftaran',
      title: `${t('pages.registrationSuccess')}: ${seminar?.title}`,
      message: `${t('pages.ticketIssued')}: ${result.kode}`
    });

    sendNativeNotification(
      `${t('pages.registrationSuccess')}! 🎉`,
      `${t('pages.youAreRegistered')}: "${seminar?.title}".`,
      seminar?.image_url
    );

    sendEmailNotification(
      user.email,
      `${t('pages.registrationSuccess')}: ${seminar?.title}`,
      `<p>${t('pages.registrationSuccess')} <strong>${user.nama}</strong>, <strong>"${seminar?.title}"</strong>. ${t('pages.registrationCode')}: <strong>${result.kode}</strong></p>`
    );
  };

  const handleRegister = async () => {
    if (!seminar) return;
    if (seminar.fee > 0) {
      setShowPaymentModal(true);
      return;
    }
    await submitRegistration();
  };

  const handlePaymentConfirm = async () => {
    setShowPaymentModal(false);
    await submitRegistration();
  };


  const studentName = user?.nama || "Shofwatunnisa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : t('pages.defaultStudentInfo');
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="katalog" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <button 
            onClick={() => router.push('/mahasiswa/katalog')}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#062863] transition-all cursor-pointer ml-12 lg:ml-0"
          >
            <ArrowLeft className="w-4 h-4" /> {t('pages.backToCatalog')}
          </button>

          <div className="flex items-center gap-3 sm:gap-6">
            <LanguageSwitcher />
            {/* Notification Bell */}
            <Link href="/mahasiswa/notifikasi" className="relative rounded-full p-2.5 text-gray-400 hover:bg-gray-50 transition-all">
              <Bell className="w-5 h-5 text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            {/* User Info Block */}
            <div className="flex items-center gap-3.5 border-l border-gray-100 pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-[#062863] font-display leading-tight">{studentName}</p>
                <p className="text-[10px] text-gray-400 font-semibold">{studentInfo}</p>
              </div>
              <div className="relative h-11 w-11 overflow-hidden rounded-2xl border-2 border-[#062863]/10 shadow-sm">
                <img 
                  src={studentAvatar} 
                  alt={t('pages.profileAvatar')}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-10 max-w-4xl mx-auto w-full">
          
          {fetchLoading ? (
            <div className="flex items-center justify-center flex-col py-20 gap-3">
              <div className="w-10 h-10 border-4 border-[#062863]/20 border-t-[#062863] rounded-full animate-spin"></div>
              <p className="text-sm text-gray-400 font-bold tracking-wider uppercase">{t('pages.loadSeminarDetails')}</p>
            </div>
          ) : seminar ? (
            <div className="space-y-8 bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
              
              {/* LARGE BANNER IMAGE */}
              <div className="relative h-[320px] rounded-3xl overflow-hidden bg-slate-100">
                <img 
                  src={seminar.image_url} 
                  alt={seminar.title} 
                  className="w-full h-full object-cover"
                />
                
                {/* Overlay Tags */}
                <div className="absolute top-6 left-6 flex gap-2 flex-wrap">
                  <span className="bg-[#062863] text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full shadow-md">
                    {seminar.type}
                  </span>
                </div>
              </div>

              {/* SEMINAR DETAILS HEAD */}
              <div className="space-y-4">
                <span className="text-xs font-bold text-gray-400 tracking-wider uppercase block">
                  {seminar.faculty} • {seminar.department}
                </span>
                <h1 className="text-2xl md:text-3xl font-black text-[#062863] font-display leading-snug">
                  {seminar.title}
                </h1>
                {seminar.theme && seminar.theme !== seminar.title && (
                  <p className="text-sm font-semibold text-gray-500">{seminar.theme}</p>
                )}
                
                {/* Speaker detail */}
                <div className="bg-gray-50 px-5 py-3 rounded-2xl border border-gray-100 flex items-center justify-between text-xs font-semibold">
                  <span className="text-gray-400">{t('pages.speaker')}</span>
                  <span className="text-[#062863] font-bold">{seminar.speaker}</span>
                </div>

                {rundown.length > 0 && (
                  <div className="rounded-2xl border border-gray-100 bg-white p-5">
                    <h2 className="mb-4 text-sm font-black uppercase tracking-wider text-[#062863]">{t('pages.agenda')}</h2>
                    <div className="space-y-3">
                      {rundown.map((sesi) => {
                        const narasumber = pembicara.find((item) => item.id === sesi.pembicara_id);
                        return (
                          <div key={sesi.id} className="grid gap-2 rounded-xl bg-gray-50 p-4 md:grid-cols-[70px_1fr]">
                            <div className="text-xs font-black text-[#2563EB]">
                              {sesi.tanggal}<br />{sesi.waktu_mulai}–{sesi.waktu_selesai}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#172554]">{sesi.judul}</p>
                              <p className="mt-1 text-xs text-gray-500">
                                {t('pages.speaker')} {narasumber?.nama || seminar.speaker}
                                {sesi.moderator ? ` • ${t('pages.moderator')} ${sesi.moderator}` : ""}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* NOTIFICATION MESSAGES */}
              {statusMsg.text && (
                <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                  statusMsg.type === 'success' 
                    ? 'bg-green-50 border-green-200 text-green-700' 
                    : 'bg-yellow-50 border-yellow-200 text-yellow-700'
                }`}>
                  {statusMsg.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0 text-green-600" /> : <AlertTriangle className="w-4 h-4 shrink-0 text-yellow-600" />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              {/* TIMING AND LOCATION LIST */}
              {(() => {
                const isZoom = seminar.location.toLowerCase().includes('zoom') || seminar.location.toLowerCase().includes('webinar') || seminar.title.toLowerCase().includes('webinar');
                return (
                  <div className="flex flex-col gap-5 py-6 border-y border-gray-100">
                    {/* Baris 1: Tanggal */}
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-[#FAF5E6] rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-yellow-100/50">
                        <Calendar className="w-4.5 h-4.5 text-[#9A7828]" />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold">{t('pages.date')}</p>
                        <p className="text-xs font-bold text-[#062863]">{seminar.date}</p>
                      </div>
                    </div>

                    {/* Baris 2: Lokasi */}
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-[#FAF5E6] rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-yellow-100/50">
                        {isZoom ? (
                          <Video className="w-4.5 h-4.5 text-[#9A7828]" />
                        ) : (
                          <MapPin className="w-4.5 h-4.5 text-[#9A7828]" />
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold">{t('pages.location')}</p>
                        <p className="text-xs font-bold text-[#062863]">
                          {isZoom ? (
                            <span className="flex items-center gap-1.5 flex-wrap">
                              <span>{seminar.location}</span>
                              <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-extrabold uppercase tracking-wide border border-emerald-100/50">{t('pages.meetingPlatform')}</span>
                            </span>
                          ) : (
                            seminar.location
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Baris 3: Kuota Peserta */}
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-[#FAF5E6] rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-yellow-100/50">
                        <Users className="w-4.5 h-4.5 text-[#9A7828]" />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold">{t('pages.participantQuota')}</p>
                        <p className="text-xs font-bold text-[#062863]">
                          {seminar.registered}/{seminar.quota} {t('pages.registered')}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* DESCRIPTION */}
              <div className="space-y-4">
                <h3 className="font-extrabold text-[#062863] text-sm tracking-wide uppercase">{t('pages.eventDescription')}</h3>
                <p className="text-gray-500 text-xs leading-relaxed text-justify">
                  {seminar.description}
                </p>
              </div>

              {/* REGISTRATION BUTTON */}
              <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-extrabold">{t('pages.registrationFee')}</p>
                  <p className="text-xl font-black text-[#C27D38] font-display">
                    {seminar.fee <= 0
                      ? t('pages.free')
                      : new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR',
                          maximumFractionDigits: 0,
                        }).format(seminar.fee)}
                  </p>
                </div>

                {isRegistered ? (
                  <button 
                    disabled 
                    className="w-full sm:w-auto bg-green-50 border border-green-200 text-green-700 font-extrabold px-10 py-4 rounded-2xl text-xs tracking-wider uppercase flex items-center justify-center gap-1 cursor-default"
                  >
                    <UserCheck className="w-4 h-4" />
                    {registrationStatus === 'menunggu_verifikasi'
                      ? 'Menunggu Verifikasi Pembayaran'
                      : t('pages.youAreRegistered')}
                  </button>
                ) : seminar.status === 'selesai' ? (
                  <button 
                    disabled 
                    className="w-full sm:w-auto bg-red-50 border border-red-200 text-red-700 font-extrabold px-10 py-4 rounded-2xl text-xs tracking-wider uppercase cursor-not-allowed"
                  >
                    {t('pages.eventCompleted')}
                  </button>
                ) : seminar.status === 'berlangsung' ? (
                  <button 
                    disabled 
                    className="w-full sm:w-auto bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold px-10 py-4 rounded-2xl text-xs tracking-wider uppercase cursor-not-allowed"
                  >
                    {t('pages.eventInProgress')}
                  </button>
                ) : seminar.registered >= seminar.quota ? (
                  <button 
                    disabled 
                    className="w-full sm:w-auto bg-gray-100 text-gray-400 font-extrabold px-10 py-4 rounded-2xl text-xs tracking-wider uppercase cursor-not-allowed"
                  >
                    {t('pages.quotaFull')}
                  </button>
                ) : (
                  <button
                    onClick={handleRegister}
                    disabled={registerLoading}
                    className="w-full sm:w-auto bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold px-10 py-4 rounded-2xl text-xs tracking-wider uppercase transition-all shadow-md shadow-[#062863]/10 disabled:opacity-50 cursor-pointer"
                  >
                    {registerLoading ? t('common.loading') : t('pages.registerEvent')}
                  </button>
                )}
                {seminar.pengumpulan_makalah && (
                  <MahasiswaPaperUpload
                    kegiatanId={seminar.id}
                    isRegistered={isRegistered}
                  />
                )}
              </div>

            </div>
          ) : (
            <div className="text-center bg-white p-12 rounded-[32px] border border-gray-100 shadow-sm space-y-4">
              <h2 className="text-[#062863] font-bold text-lg font-display">{t('pages.unavailableData')}</h2>
              <p className="text-gray-400 text-sm">{t('pages.seminarMissing')}</p>
              <Link href="/mahasiswa/katalog" className="text-[#062863] font-bold text-xs hover:underline inline-block mt-2">
                {t('pages.backToCatalog')}
              </Link>
            </div>
          )}

        </main>
      </div>

      {showPaymentModal && seminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[32px] border border-gray-100 bg-white p-8 text-center shadow-2xl">
            <h3 className="text-xl font-black text-[#062863] font-display">{t('pages.eventPayment')}</h3>
            <p className="mt-2 text-xs leading-relaxed text-gray-500">
              {t('pages.paymentQrInstructions')}
            </p>
            <div className="mt-6 rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(`UINOVA|${seminar.id}|${seminar.fee}|${user?.id || ''}`)}`}
                alt={t('pages.paymentQrCode')}
                className="mx-auto h-56 w-56 object-contain"
              />
            </div>
            <p className="mt-4 text-sm font-black text-[#C27D38]">
              {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(seminar.fee)}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 rounded-2xl border border-gray-200 px-4 py-3 text-xs font-bold text-gray-500"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handlePaymentConfirm}
                disabled={registerLoading}
                className="flex-1 rounded-2xl bg-[#062863] px-4 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                {t('pages.paymentSubmitted')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[32px] max-w-sm w-full p-8 text-center shadow-2xl border border-gray-100 flex flex-col items-center gap-5 transform scale-100 transition-all duration-300">
            {/* Green Verification Logo */}
            <div className="w-16 h-16 rounded-full bg-[#E8F7F1] border-2 border-[#10B981] flex items-center justify-center text-[#10B981] shadow-inner shadow-[#10B981]/5">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            {/* Title */}
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-[#062863] font-display">
                {registrationStatus === 'menunggu_verifikasi'
                  ? 'Menunggu Verifikasi Pembayaran'
                  : t('pages.registrationSuccess')}
              </h3>
              <p className="text-sm text-gray-400 font-semibold uppercase tracking-wider">{t('pages.ticketIssued')}</p>
            </div>

            {/* Registration Code */}
            <div className="bg-gray-50 border border-gray-100 rounded-2xl py-3.5 px-6 w-full font-mono text-xs font-bold text-[#062863] tracking-widest shadow-sm select-all">
              {registrationCode}
            </div>

            {/* Description */}
            <p className="text-[10px] text-gray-400 font-medium leading-relaxed px-2">
              {t('pages.keepRegistrationCode')}
            </p>

            {/* OK Button */}
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full bg-[#10B981] hover:bg-[#0D9488] text-white font-extrabold py-3.5 px-4 rounded-2xl text-xs tracking-wider uppercase transition-all shadow-md shadow-[#10B981]/15 cursor-pointer mt-2"
            >
              {t('pages.ok')}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
