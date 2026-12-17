"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  BookmarkCheck,
  Bell,
  Clock,
  CheckCircle2,
  RefreshCw,
  Play
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { localizeDefaultActivity } from '@/lib/localizeDefaultActivity';
import { useNotifications } from '@/hooks/useNotifications';
import { 
  getPendaftaranByUser, 
  getAllKegiatan, 
  getAllAbsensi, 
  seedDefaultData, 
  type Kegiatan, 
  getLS, 
  KEY_KEGIATAN, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  type Absensi,
  DEFAULT_KEGIATAN
} from '@/lib/dataStore';

interface RegisteredSeminar {
  id: string;
  title: string;
  faculty: string;
  date: string;
  time: string;
  location: string;
  image_url: string;
  type: string;
  status: 'Terdaftar' | 'Menunggu Hari Pelaksanaan' | 'Selesai';
}

const mockupSeminars: Record<string, RegisteredSeminar> = {
  'evt-001': {
    id: 'evt-001',
    title: "Workshop Pengembangan Aplikasi Web Modern dengan Next.js & Supabase",
    type: "Workshop",
    faculty: "FST",
    date: "21 Juli 2026",
    time: "09.00 - 12.00 WIB",
    location: "Auditorium FST Lt. 4",
    image_url: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-002': {
    id: 'evt-002',
    title: "Seminar Transformasi Digital & Tata Kelola Sistem Informasi di Era Industri 5.0",
    type: "Seminar",
    faculty: "FST",
    date: "21 Juli 2026",
    time: "13.00 - 15.30 WIB",
    location: "Teater FST",
    image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-003': {
    id: 'evt-003',
    title: "Webinar Data Science & Pemodelan Matematika untuk Pengambilan Keputusan",
    type: "Webinar",
    faculty: "FST",
    date: "22 Juli 2026",
    time: "09.30 - 11.30 WIB",
    location: "Online (Zoom Meeting)",
    image_url: "https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-004': {
    id: 'evt-004',
    title: "Kuliah Umum Energi Terbarukan & Peran Fisika dalam Transisi Energi Nasional",
    type: "Kuliah Umum",
    faculty: "FST",
    date: "22 Juli 2026",
    time: "13.00 - 15.00 WIB",
    location: "Auditorium FST Lt. 4",
    image_url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&auto=format&fit=crop&q=80",
    status: "Menunggu Hari Pelaksanaan"
  },
  'evt-005': {
    id: 'evt-005',
    title: "Workshop Teknik Analisis Instrumen Laboratorium & Keselamatan Kerja Kimia",
    type: "Workshop",
    faculty: "FST",
    date: "23 Juli 2026",
    time: "09.00 - 12.00 WIB",
    location: "Laboratorium Kimia FST",
    image_url: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-006': {
    id: 'evt-006',
    title: "Seminar Bioteknologi & Konservasi Keanekaragaman Hayati Indonesia",
    type: "Seminar",
    faculty: "FST",
    date: "23 Juli 2026",
    time: "13.00 - 15.30 WIB",
    location: "Teater FST",
    image_url: "https://images.unsplash.com/photo-1532187643603-ba119ca4109e?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-007': {
    id: 'evt-007',
    title: "Webinar Digital Farming & Strategi Pemasaran Produk Pertanian Modern",
    type: "Webinar",
    faculty: "FST",
    date: "24 Juli 2026",
    time: "09.30 - 11.30 WIB",
    location: "Online (Zoom Meeting)",
    image_url: "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  },
  'evt-008': {
    id: 'evt-008',
    title: "Kuliah Umum Pertambangan Berkelanjutan & Reklamasi Lingkungan Pasca Tambang",
    type: "Kuliah Umum",
    faculty: "FST",
    date: "24 Juli 2026",
    time: "13.00 - 15.00 WIB",
    location: "Auditorium FST Lt. 4",
    image_url: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=400&auto=format&fit=crop&q=80",
    status: "Terdaftar"
  }
};

export default function EventSaya() {
  const { user } = useAuth('mahasiswa');
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const { t, language } = useLanguage();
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
  
  const [events, setEvents] = useState<RegisteredSeminar[]>(() => {
    if (typeof window === 'undefined') return [];
    seedDefaultData();
    const pendList = getPendaftaranByUser(user?.id || '');
    const kList = getLS<Kegiatan[]>(KEY_KEGIATAN, []);
    const aList = getLS<Absensi[]>(KEY_ABSENSI, []);
    return pendList.map((pend: any) => {
      const k = kList.find((k: any) => k.id === pend.kegiatan_id);
      if (!k) return null;
      const hadir = aList.some((a: any) => a.kegiatan_id === k.id && a.user_id === user?.id);
      const dateObj = k.tanggal ? new Date(k.tanggal) : null;
      const now = new Date();
      let status: 'Terdaftar' | 'Menunggu Hari Pelaksanaan' | 'Selesai';
      if (hadir) status = 'Selesai';
      else if (dateObj && dateObj < now) status = 'Selesai';
      else if (dateObj && (dateObj.getTime() - now.getTime()) < 24 * 60 * 60 * 1000) status = 'Menunggu Hari Pelaksanaan';
      else status = 'Terdaftar';
      const localized = localizeDefaultActivity(k, t);
      return {
        id: k.id, title: localized.judul, faculty: k.fakultas, date: k.tanggal ? new Date(k.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {day:'numeric',month:'long',year:'numeric'}) : 'TBD', time: k.jam || '09.00 WIB', location: k.lokasi, image_url: k.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80', type: localized.kategori, status
      } as RegisteredSeminar;
    }).filter(Boolean) as RegisteredSeminar[];
  });
  const [fetchLoading, setFetchLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'akan-datang' | 'sedang-berlangsung' | 'selesai'>('akan-datang');

  useEffect(() => {
    const loadMyEvents = async () => {
      if (!user) return;
      seedDefaultData();
      try {
        const [pendaftaranList, allKegiatan, absensiList] = await Promise.all([
          Promise.resolve(getPendaftaranByUser(user.id)),
          getAllKegiatan(),
          getAllAbsensi()
        ]);
        
        const myKegiatan: RegisteredSeminar[] = pendaftaranList
          .map((pend: any) => {
            const k = allKegiatan.find((k: any) => k.id === pend.kegiatan_id);
            if (!k) return null;
            const hadir = absensiList.some((a: any) => a.kegiatan_id === k.id && a.user_id === user.id);
            const dateObj = k.tanggal ? new Date(k.tanggal) : null;
            const now = new Date();
            let status: 'Terdaftar' | 'Menunggu Hari Pelaksanaan' | 'Selesai';
            if (hadir) status = 'Selesai';
            else if (dateObj && dateObj < now) status = 'Selesai';
            else if (dateObj && (dateObj.getTime() - now.getTime()) < 24 * 60 * 60 * 1000) status = 'Menunggu Hari Pelaksanaan';
            else status = 'Terdaftar';
            return {
              id: k.id,
              title: localizeDefaultActivity(k, t).judul,
              faculty: k.fakultas,
              date: k.tanggal ? new Date(k.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {day:'numeric',month:'long',year:'numeric'}) : 'TBD',
              time: k.jam || '09.00 WIB',
              location: k.lokasi,
              image_url: k.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80',
              type: localizeDefaultActivity(k, t).kategori,
              status,
            } as RegisteredSeminar;
          })
          .filter(Boolean) as RegisteredSeminar[];
        
        setEvents(myKegiatan);
      } catch (err) {
        console.error('Error loading events:', err);
      } finally {
        setFetchLoading(false);
      }
    };

    loadMyEvents();
  }, [user, t, language]);


  const studentName = user?.nama || "Shofwatunnisa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : t('pages.defaultStudentInfo');
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="event" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.myEventsSearch')}
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-sm focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            <LanguageSwitcher />
            <Link href="/mahasiswa/notifikasi" className="relative rounded-full p-2.5 text-gray-400 hover:bg-gray-50 transition-all">
              <Bell className="w-5 h-5 text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-3.5 border-l border-gray-100 pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-[#062863] font-display leading-tight">{studentName}</p>
                <p className="text-[10px] text-gray-400 font-semibold">{studentInfo}</p>
              </div>
              <div className="relative h-11 w-11 overflow-hidden rounded-2xl border-2 border-[#062863]/10 shadow-sm">
                <img 
                  src={studentAvatar} 
                  alt="Profile Avatar" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-10 space-y-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('nav.myEvents')}</h2>
            <p className="text-gray-400 text-sm font-semibold mt-1">
              {t('pages.myEventsDescription')}
            </p>
          </div>

          {/* TABS SELECTOR */}
          <div className="flex border-b border-gray-200 gap-2">
            {[
              { key: 'akan-datang', label: t('pages.comingSoon') },
              { key: 'sedang-berlangsung', label: t('pages.inProgress') },
              { key: 'selesai', label: t('common.completed') }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveSubTab(tab.key as any)}
                className={`pb-4 px-6 text-xs font-bold transition-all border-b-2 -mb-px cursor-pointer ${
                  activeSubTab === tab.key
                    ? 'border-[#062863] text-[#062863]'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(() => {
            const filtered = events.filter((e) => {
              if (activeSubTab === 'akan-datang') {
                return e.status === 'Terdaftar' || e.status === 'Menunggu Hari Pelaksanaan';
              } else if (activeSubTab === 'selesai') {
                return e.status === 'Selesai';
              }
              return false;
            });

              if (filtered.length === 0) {
                return (
                  <div className="text-center bg-white p-12 rounded-[24px] border border-gray-150 shadow-sm space-y-4">
                    <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto text-gray-400">
                      <BookmarkCheck className="w-8 h-8" />
                    </div>
                    <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.noRegisteredEvents')}</h3>
                    <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
                      {t('pages.noRegisteredEventsDescription')}
                    </p>
                  </div>
                );
              }

              return (
                <div className="space-y-6">
                  {filtered.map((event) => {
                    const isWaiting = event.status === 'Menunggu Hari Pelaksanaan';
                    
                    return (
                      <div 
                        key={event.id}
                        className="bg-white rounded-[24px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col md:flex-row gap-6 p-6"
                      >
                        {/* Image Container */}
                        <div className="w-full md:w-60 h-44 shrink-0 rounded-2xl overflow-hidden bg-slate-100 relative">
                          <img 
                            src={event.image_url} 
                            alt={event.title} 
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Text Details and Actions */}
                        <div className="flex-1 flex flex-col justify-between">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                                {event.faculty}
                              </span>
                              {/* Status Badge */}
                              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold ${
                                event.status === 'Terdaftar' 
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                                  : isWaiting 
                                  ? 'bg-amber-50 text-amber-600 border border-amber-100'
                                  : 'bg-gray-100 text-gray-500'
                              }`}>
                                {event.status === 'Terdaftar' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                                {isWaiting && <Clock className="w-3 h-3 text-amber-500" />}
                                <span>{event.status === 'Terdaftar' ? t('common.registered') : event.status === 'Selesai' ? t('common.completed') : t('common.pending')}</span>
                              </span>
                            </div>
                            <h3 className="font-extrabold text-[#062863] text-base leading-snug">
                              {event.title}
                            </h3>
                            {/* Meta info row */}
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[10px] text-gray-500 font-semibold pt-1">
                              <span className="flex items-center gap-1.5">📅 {event.date}</span>
                              <span className="flex items-center gap-1.5">⏰ {event.time}</span>
                              <span className="flex items-center gap-1.5">📍 {event.location}</span>
                            </div>
                          </div>

                          {/* Action Buttons Row */}
                          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-50">
                            <button 
                              onClick={() => router.push(`/mahasiswa/detail-seminar/${event.id}`)}
                              className="px-5 py-2.5 rounded-xl border border-[#9A7828] bg-white text-[#9A7828] hover:bg-[#9A7828]/5 text-xs font-bold transition-all cursor-pointer"
                            >
                              {t('dashboard.viewDetails')}
                            </button>
                            
                            {!isWaiting && event.status !== 'Selesai' && (
                              <button 
                                onClick={() => router.push(`/mahasiswa/detail-seminar/${event.id}`)}
                                className="px-5 py-2.5 rounded-xl bg-[#062863] hover:bg-[#1B2D5B] text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                <span>{t('pages.joinSeminar')}</span>
                                <Play className="w-3 h-3 fill-white" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Refresh / Load More */}
                  <div className="flex justify-center pt-4">
                    <button 
                      onClick={() => alert(t('pages.scheduleUpdated'))}
                      className="flex items-center gap-2 border border-gray-250 bg-white hover:bg-gray-50 text-gray-500 font-bold px-6 py-3 rounded-full text-xs transition-all cursor-pointer shadow-sm"
                    >
                      <RefreshCw className="w-4 h-4 text-gray-400" />
                      <span>{t('pages.refreshSchedule')}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

        </main>
      </div>

    </div>
  );
}
