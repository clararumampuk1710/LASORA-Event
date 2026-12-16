"use client";
import React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Sparkles,
  Bell,
  CalendarCheck,
  ShieldCheck,
  Award,
  BookOpen,
  Eye
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { requestNotificationPermission } from '@/lib/pushNotifications';
import { getPendaftaranByUser, getAllSertifikatList } from '@/lib/dataStore';

export default function MahasiswaDashboard() {
  const { user } = useAuth('mahasiswa');
  const { t } = useLanguage();
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);

  const [stats, setStats] = React.useState({ terdaftar: 0, selesai: 0, sertifikat: 0, hariIni: 0 });

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      // Request native push notification permission
      requestNotificationPermission();

      const stored = localStorage.getItem('uinova_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');

      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem('uinova_sidebar_collapsed') === 'true');
      };
      window.addEventListener('uinova_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_sidebar_toggle', handleToggle);
    }
  }, []);

  React.useEffect(() => {
    if (user) {
      const regs = getPendaftaranByUser(user.id);
      getAllSertifikatList().then(sList => {
        const userSerts = sList.filter(s => s.user_id === user.id);
        setStats({
          terdaftar: regs.length,
          selesai: 0,
          sertifikat: userSerts.length,
          hariIni: 0
        });
      }).catch(() => {
        setStats({ terdaftar: regs.length, selesai: 0, sertifikat: 0, hariIni: 0 });
      });
    }
  }, [user]);


  const studentName = user?.nama || "Shofwatunnisa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : "Teknik Informatika - Fakultas Sains dan Teknologi";
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  // Dummy upcoming events
  const upcomingEvents = [
    {
      id: 'evt-001',
      title: "Workshop Pengembangan Aplikasi Web Modern dengan Next.js & Supabase",
      type: "Workshop",
      faculty: "FST",
      facultyBadge: "FST • Teknik Informatika",
      facultyFull: "FST",
      department: "Teknik Informatika",
      date: "21 Juli 2026",
      img: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400&auto=format&fit=crop&q=80"
    },
    {
      id: 'evt-002',
      title: "Seminar Transformasi Digital & Tata Kelola Sistem Informasi",
      type: "Seminar",
      faculty: "FST",
      facultyBadge: "FST • Sistem Informasi",
      facultyFull: "FST",
      department: "Sistem Informasi",
      date: "21 Juli 2026",
      img: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80"
    },
    {
      id: 'evt-003',
      title: "Webinar Data Science & Pemodelan Matematika",
      type: "Webinar",
      faculty: "FST",
      facultyBadge: "FST • Matematika",
      facultyFull: "FST",
      department: "Matematika",
      date: "22 Juli 2026",
      img: "https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=400&auto=format&fit=crop&q=80"
    }
  ];

  // Dynamic filter for search bar
  const filteredUpcoming = upcomingEvents.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.facultyFull.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Dummy recommendations
  const recommendedEvents = [
    {
      id: 'evt-004',
      type: 'Kuliah Umum', 
      fakultas: 'FST • Fisika', 
      judul: 'Kuliah Umum Energi Terbarukan & Peran Fisika', 
      desc: 'Kuliah umum yang membahas peran ilmu fisika dalam pengembangan energi terbarukan seperti surya, angin, dan hidrogen.', 
      tanggal: '22 Juli 2026, 13.00 WIB', 
      lokasi: 'Auditorium FST Lt. 4', 
      peserta: '0/200 peserta',
      img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&auto=format&fit=crop&q=80'
    },
    {
      id: 'evt-005',
      type: 'Workshop', 
      fakultas: 'FST • Kimia', 
      judul: 'Workshop Teknik Analisis Instrumen Laboratorium', 
      desc: 'Workshop hands-on tentang pengoperasian instrumen analisis laboratorium sekaligus penerapan prosedur keselamatan kerja.', 
      tanggal: '23 Juli 2026, 09.00 WIB', 
      lokasi: 'Laboratorium Kimia FST', 
      peserta: '0/40 peserta',
      img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=400&auto=format&fit=crop&q=80'
    },
    {
      id: 'evt-006',
      type: 'Seminar', 
      fakultas: 'FST • Biologi', 
      judul: 'Seminar Bioteknologi & Konservasi Keanekaragaman Hayati', 
      desc: 'Seminar yang mengangkat perkembangan bioteknologi serta upaya konservasi keanekaragaman hayati Indonesia.', 
      tanggal: '23 Juli 2026, 13.00 WIB', 
      lokasi: 'Teater FST', 
      peserta: '0/150 peserta',
      img: 'https://images.unsplash.com/photo-1532187643603-ba119ca4109e?w=400&auto=format&fit=crop&q=80'
    }
  ];

  const filteredRecommended = recommendedEvents.filter(s => 
    s.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.fakultas.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="beranda" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          {/* Search bar */}
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder="Cari kegiatan akademik..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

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
              <div className="text-right">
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
        <main className="p-4 md:p-10 space-y-10">
          
          {/* WELCOME BANNER CARD */}
          <div className="p-8 bg-[#062863] rounded-[32px] text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-[#062863]/10 relative overflow-hidden">
            {/* Background patterns */}
            <div className="absolute -right-8 -bottom-8 w-60 h-60 rounded-full bg-white/5 blur-2xl pointer-events-none"></div>
            
            <div className="space-y-4 max-w-xl relative z-10">
              <div className="flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-[10px] font-bold w-fit text-white/90">
                Akademik Dashboard
              </div>
              <h1 className="text-3xl font-extrabold font-display leading-snug">
                Selamat Datang, {studentName}
              </h1>
              <p className="text-white/70 text-xs leading-relaxed max-w-md">
                Temukan seminar, webinar, workshop, dan kuliah umum terbaik untuk mendukung perjalanan akademikmu.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => router.push('/mahasiswa/katalog')}
                  className="bg-[#9A7828] hover:bg-[#86661E] text-white font-extrabold px-6 py-3 rounded-full text-xs transition-all shadow-md shadow-[#9A7828]/10 cursor-pointer"
                >
                  Jelajahi Katalog
                </button>
                <button
                  onClick={() => router.push('/mahasiswa/event-saya')}
                  className="bg-[#1D3E78] hover:bg-[#152F5C] text-white font-extrabold px-6 py-3 rounded-full text-xs transition-all cursor-pointer"
                >
                  Kegiatan Saya
                </button>
              </div>
            </div>
          </div>

          {/* STATISTICS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: stats.terdaftar, label: `${stats.terdaftar} KEGIATAN TERDAFTAR`, sub: 'Terdaftar', icon: CalendarCheck, color: 'text-[#9A7828] bg-[#FAF5EE] border-[#E9DFCE]' },
              { num: stats.selesai, label: `${stats.selesai} KEGIATAN SELESAI`, sub: 'Selesai', icon: ShieldCheck, color: 'text-[#9A7828] bg-[#FAF5EE] border-[#E9DFCE]' },
              { num: stats.sertifikat, label: `${stats.sertifikat} SERTIFIKAT`, sub: 'Dimiliki', icon: Award, color: 'text-[#9A7828] bg-[#FAF5EE] border-[#E9DFCE]' },
              { num: stats.hariIni, label: `${stats.hariIni} KEGIATAN AKADEMIK`, sub: 'Hari Ini', icon: BookOpen, color: 'text-[#9A7828] bg-[#FAF5EE] border-[#E9DFCE]' }
            ].map((stat, idx) => {
              const IconComp = stat.icon;
              return (
                <div 
                  key={idx} 
                  className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all"
                >
                  {/* Left Icon Container */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${stat.color}`}>
                    <IconComp className="w-6 h-6" />
                  </div>
                  {/* Right Text */}
                  <div className="space-y-0.5">
                    <p className="text-[9px] font-extrabold text-gray-400 tracking-wider uppercase">
                      {stat.label}
                    </p>
                    <p className="text-xl font-bold text-[#062863] leading-none">
                      {stat.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SECTION 1: KEGIATAN MENDATANG */}
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-[#062863] font-display tracking-tight">Kegiatan Mendatang</h2>
              <p className="text-gray-400 text-xs font-semibold mt-1">Jangan lewatkan agenda penting untuk pengembangan diri Anda.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredUpcoming.length > 0 ? (
                filteredUpcoming.map((event) => (
                  <div 
                    key={event.id}
                    className="bg-white rounded-[24px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div className="relative h-44 w-full bg-slate-100">
                      <img 
                        src={event.img} 
                        alt={event.title} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 left-4 flex gap-2">
                        <span className="bg-white/95 backdrop-blur-sm text-[#062863] text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                          {event.type}
                        </span>
                        <span className="bg-[#062863]/90 backdrop-blur-sm text-white text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                          {event.facultyBadge}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 space-y-4 flex flex-col justify-between flex-grow">
                      <div className="space-y-2">
                        <span className="text-[10px] text-[#9A7828] font-bold tracking-wide flex items-center gap-1">
                          📅 {event.date}
                        </span>
                        <h3 className="font-extrabold text-[#062863] text-sm leading-snug line-clamp-2 min-h-[40px]">
                          {event.title}
                        </h3>
                        <p className="text-gray-400 text-[10px] font-semibold">{event.facultyFull} • {event.department}</p>
                      </div>
                      
                      <button 
                        onClick={() => router.push(`/mahasiswa/detail-seminar/${event.id}`)}
                        className="w-full border border-[#062863] hover:bg-[#062863]/5 text-[#062863] font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer bg-white"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Lihat Detail</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full py-8 text-center text-xs text-gray-400 font-semibold">
                  Tidak ada kegiatan mendatang yang cocok dengan pencarian Anda.
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: REKOMENDASI KEGIATAN */}
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-[#062863] font-display tracking-tight">Rekomendasi Kegiatan</h2>
              <p className="text-gray-400 text-xs font-semibold mt-1">Kegiatan pilihan disesuaikan dengan minat dan fakultas Anda.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRecommended.length > 0 ? (
                filteredRecommended.map((s) => (
                  <div 
                    key={s.id} 
                    className="bg-white rounded-[24px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full cursor-pointer"
                    onClick={() => router.push(`/mahasiswa/detail-seminar/${s.id}`)}
                  >
                    <div className="relative h-44 w-full bg-slate-100">
                      <img 
                        src={s.img} 
                        alt={s.judul} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 left-4 flex gap-2">
                        <span className="bg-white/95 backdrop-blur-sm text-[#062863] text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                          {s.type}
                        </span>
                        <span className="bg-[#062863]/90 backdrop-blur-sm text-white text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
                          {s.fakultas}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 flex flex-col flex-grow justify-between gap-4">
                      <div className="space-y-2">
                        <h3 className="font-extrabold text-[#062863] text-sm leading-snug line-clamp-2">
                          {s.judul}
                        </h3>
                        <p className="text-gray-400 text-[11px] leading-relaxed line-clamp-2">
                          {s.desc}
                        </p>
                      </div>

                    <div className="space-y-1.5 border-t border-gray-100 pt-4 text-[10px] text-gray-500 font-semibold">
                      <p className="flex items-center gap-1.5">📅 <span>{s.tanggal}</span></p>
                      <p className="flex items-center gap-1.5">📍 <span className="line-clamp-1">{s.lokasi}</span></p>
                      <p className="flex items-center gap-1.5">👥 <span>{s.peserta}</span></p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-8 text-center text-xs text-gray-400 font-semibold">
                Tidak ada rekomendasi kegiatan yang cocok dengan pencarian Anda.
              </div>
            )}
            </div>
          </div>

        </main>
      </div>

    </div>
  );
}