"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  Calendar, 
  Users, 
  ClipboardCheck, 
  Award,
  Plus,
  QrCode
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { useLanguage } from '@/context/LanguageContext';
import { 
  getAllKegiatan, 
  getAllUsers, 
  getAllPendaftaran, 
  getAllAbsensi, 
  getAllSertifikatList, 
  seedDefaultData, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  KEY_USERS, 
  type Kegiatan, 
  type UserProfile, 
  type Pendaftaran, 
  type Absensi, 
  type Sertifikat, 
  getPendaftaranByUser
} from '@/lib/dataStore';

export default function PanitiaDashboard() {
  const { user } = useAuth('panitia');
  const { t, language } = useLanguage();
  const router = useRouter();
  
  // Sidebar state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic States initialized synchronously for 0ms instant load
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>(() => getLS(KEY_USERS, []));
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => { try { seedDefaultData(); return getLS(KEY_SERTIFIKAT, []); } catch { return []; } });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_panitia_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');

      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem('uinova_panitia_sidebar_collapsed') === 'true');
      };
      window.addEventListener('uinova_panitia_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_panitia_sidebar_toggle', handleToggle);
    }
  }, []);

  useEffect(() => {
    async function loadDashboardData() {
      seedDefaultData();
      try {
        const [kList, uList, pList, aList, sList] = await Promise.all([
          getAllKegiatan(),
          getAllUsers(),
          Promise.resolve(getAllPendaftaran()),
          Promise.resolve(getAllAbsensi()),
          getAllSertifikatList()
        ]);
        setKegiatans(kList);
        setUsersList(uList);
        setPendaftarans(pList);
        setAbsensis(aList);
        setSertifikats(sList);
      } catch (err) {
        console.error(err);
      }
    }
    loadDashboardData();
  }, []);


  // Filtered stats
  const totalKegiatanApproved = kegiatans.filter(k => k.status === 'approved').length;
  const totalMahasiswa = usersList.filter(u => u.role === 'mahasiswa').length;
  const totalPendingVerification = kegiatans.filter(k => k.status === 'pending').length;
  const totalSertifikatTerbit = sertifikats.length;

  // Upcoming kegiatan: status approved and date is upcoming or recently created
  const upcomingKegiatans = kegiatans
    .filter(
      k =>
        k.status === 'approved' &&
        `${k.judul} ${k.kategori} ${k.program_studi}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()),
    )
    .map(k => {
      const regsCount = pendaftarans.filter(p => p.kegiatan_id === k.id).length;
      return {
        id: k.id,
        judul: k.judul,
        kategori: k.kategori === 'Seminar' ? t('pages.categorySeminar') : k.kategori === 'Webinar' ? t('pages.categoryWebinar') : k.kategori === 'Workshop' ? t('pages.categoryWorkshop') : k.kategori === 'Kuliah Umum' ? t('pages.categoryLecture') : k.kategori === 'Konferensi' ? t('pages.categoryConference') : k.kategori,
        tanggal: k.tanggal ? new Date(k.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : t('pages.panitiaTbd'),
        lokasi: k.lokasi,
        regText: `${regsCount}/${k.kuota}`
      };
    })
    .slice(0, 3);

  // Certificate Approvals list: Kegiatan that have attended users who don't have certificates yet
  const certApprovalsList = kegiatans
    .filter(k => k.status === 'approved')
    .map(k => {
      const attendees = absensis.filter(a => a.kegiatan_id === k.id).map(a => a.user_id);
      const certified = sertifikats.filter(s => s.kegiatan_id === k.id).map(s => s.user_id);
      const pendingCount = attendees.filter(userId => !certified.includes(userId)).length;
      return {
        id: k.id,
        title: k.judul,
        desc: t('pages.panitiaDraftsWaiting').replace('{count}', String(pendingCount))
      };
    })
    .filter(item => !item.desc.startsWith('0'));

  const committeeName = user?.nama || "Raisa Adinda";
  const committeeInfo = "PANITIA FST";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="beranda" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('dashboard.searchParticipants')}
              className="w-full rounded-full border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => router.push('/panitia/notifikasi')}
              className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5 text-gray-500" />
            </button>

            <div 
              onClick={() => router.push('/panitia/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{committeeName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{committeeInfo}</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img 
                  src={committeeAvatar} 
                  alt={t('pages.profileAvatar')}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-8 space-y-8 max-w-7xl">
          
          {/* HERO BANNER CARD */}
          <div className="bg-[#001F54] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px]">
            <div className="space-y-2 max-w-xl z-10">
              <h1 className="text-2xl md:text-3xl font-black font-display tracking-tight">{t('dashboard.committeeWelcomeTitle')} {committeeName.split(' ')[0]}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium">
                {t('dashboard.panitiaHeroSubtitle')}
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4 mt-6 z-10">
              <button 
                onClick={() => router.push('/panitia/tambah-seminar')}
                className="bg-[#9A7828] hover:bg-[#806320] text-white font-extrabold px-6 py-3 rounded-2xl text-[11px] uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {t('dashboard.createNewEvent')}
              </button>
              <button 
                onClick={() => router.push('/panitia/data-peserta')}
                className="border border-white/30 hover:bg-white/10 text-white font-extrabold px-6 py-3 rounded-2xl text-[11px] uppercase tracking-wider transition-all cursor-pointer"
              >
                {t('dashboard.manageParticipants')}
              </button>
            </div>

            {/* Decorative background shapes */}
            <div className="absolute right-0 bottom-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mb-20 pointer-events-none"></div>
            <div className="absolute left-1/3 top-10 w-24 h-24 bg-white/5 rounded-full pointer-events-none"></div>
          </div>

          {/* STATS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalKegiatanApproved, label: t('dashboard.totalFacultyEvents'), badge: t('common.completed'), badgeBg: 'bg-emerald-50 text-emerald-700', icon: <Calendar className="w-5 h-5 text-[#062863]" />, bg: 'bg-[#EEF2FF]' },
              { num: totalMahasiswa, label: t('dashboard.totalStudents'), badge: t('common.registered'), badgeBg: 'bg-emerald-50 text-emerald-700', icon: <Users className="w-5 h-5 text-[#062863]" />, bg: 'bg-[#EEF2FF]' },
              { num: totalPendingVerification, label: t('dashboard.waitingVerification'), badge: totalPendingVerification > 0 ? t('common.review') : t('common.clear'), badgeBg: totalPendingVerification > 0 ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-700', icon: <ClipboardCheck className="w-5 h-5 text-[#062863]" />, bg: 'bg-[#EEF2FF]' },
              { num: totalSertifikatTerbit, label: t('dashboard.totalCertificates'), badge: t('common.active'), badgeBg: 'bg-emerald-50 text-emerald-700', icon: <Award className="w-5 h-5 text-[#062863]" />, bg: 'bg-[#EEF2FF]' }
            ].map((stat, idx) => (
              <div 
                key={idx} 
                className="bg-white p-6 rounded-[24px] border border-gray-150 shadow-sm flex flex-col justify-between hover:shadow-md transition-all h-[130px]"
              >
                <div className="flex items-center justify-between w-full">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.bg} shrink-0`}>
                    {stat.icon}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${stat.badgeBg}`}>
                    {stat.badge}
                  </span>
                </div>
                
                <div className="mt-3">
                  <p className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider leading-none">{stat.label}</p>
                  <p className="text-2xl font-black text-[#062863] font-display mt-1">{stat.num}</p>
                </div>
              </div>
            ))}
          </div>

          {/* TWO COLUMNS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* LEFT 2 COLUMNS: PARTICIPANTS GROWTH & UPCOMING EVENTS */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* CHARTS CONTAINER */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm text-[#062863] tracking-wide">{t('dashboard.monthlyParticipantGrowth')}</h3>
                    <p className="text-sm text-gray-400 font-semibold mt-0.5">{t('dashboard.registrationStats2026')}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] text-gray-500 font-bold">
                    <span className="w-2.5 h-2.5 bg-[#062863] rounded-full inline-block"></span>
                    <span>{t('dashboard.newParticipants')}</span>
                  </div>
                </div>

                {/* Bar Chart starting July */}
                <div className="h-48 flex items-end justify-between gap-1 pt-6 border-b border-gray-100 pb-2">
                  {[
                    { m: new Date(2026, 6, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '65%', val: 4 },
                    { m: new Date(2026, 7, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '70%', val: 6 },
                    { m: new Date(2026, 8, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '40%', val: 2 },
                    { m: new Date(2026, 9, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '50%', val: 3 },
                    { m: new Date(2026, 10, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '85%', val: 8, active: true },
                    { m: new Date(2026, 11, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }).toUpperCase(), h: '30%', val: 1 }
                  ].map((bar, bIdx) => (
                    <div key={bIdx} className="flex-1 flex flex-col items-center gap-2">
                      <span className="text-[9px] font-black text-[#062863]">{bar.val}</span>
                      <div 
                        className={`w-10 rounded-t-lg transition-all hover:opacity-90 ${bar.active ? 'bg-[#062863]' : 'bg-[#EEF2FF]'}`}
                        style={{ height: bar.h }}
                      ></div>
                      <span className="text-[9px] font-extrabold text-gray-400 tracking-wider">{bar.m}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* UPCOMING EVENTS TABLE */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide">{t('dashboard.upcomingEvents')}</h3>
                  <Link href="/panitia/kelola-seminar" className="text-[10px] font-bold text-[#062863] hover:underline">
                    {t('dashboard.viewAll')}
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                        <th className="py-3">{t('dashboard.eventName')}</th>
                        <th className="py-3">{t('common.date')}</th>
                        <th className="py-3">{t('common.location')}</th>
                        <th className="py-3">{t('common.status')}</th>
                        <th className="py-3 text-right">{t('common.participants')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                      {upcomingKegiatans.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-gray-50/50 transition-all">
                          <td className="py-4">
                            <p className="font-bold text-[#062863] text-xs leading-tight line-clamp-1">{row.judul}</p>
                            <span className="text-[8px] font-extrabold text-[#9A7828] uppercase tracking-wider mt-1 inline-block">{row.kategori}</span>
                          </td>
                          <td className="py-4 text-[10px] text-gray-500 font-semibold">{row.tanggal}</td>
                          <td className="py-4 text-[10px] text-gray-500 font-semibold">{row.lokasi}</td>
                          <td className="py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[8px] font-black border uppercase bg-emerald-50 text-emerald-700 border-emerald-100">
                              {t('dashboard.openStatus')}
                            </span>
                          </td>
                          <td className="py-4 text-right font-bold text-[#062863] text-[10px]">{row.regText}</td>
                        </tr>
                      ))}
                      {upcomingKegiatans.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-gray-400 italic font-semibold">
                            {t('common.noData')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: QUICK ACTIONS, AD PANEL, ACTIVITY LOGS, APPROVALS */}
            <div className="space-y-8">
              
              {/* QUICK ACTIONS */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm space-y-4">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('dashboard.quickActions')}</h3>
                
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: t('dashboard.addEvent'), icon: <Plus className="w-5 h-5 text-[#9A7828]" />, route: '/panitia/tambah-seminar' },
                    { label: t('dashboard.manageParticipants'), icon: <Users className="w-5 h-5 text-[#9A7828]" />, route: '/panitia/data-peserta' },
                    { label: t('dashboard.generateCertificates'), icon: <Award className="w-5 h-5 text-[#9A7828]" />, route: '/panitia/sertifikat' },
                    { label: t('dashboard.qrAttendance'), icon: <QrCode className="w-5 h-5 text-[#9A7828]" />, route: '/panitia/absensi-qr' }
                  ].map((act, aIdx) => (
                    <button
                      key={aIdx}
                      onClick={() => router.push(act.route)}
                      className="bg-[#FAF5E6] hover:bg-[#F3EAD3] p-4 rounded-2xl transition-all flex flex-col items-center justify-center text-center gap-2 border border-[#EFE6CE]/50 cursor-pointer h-24"
                    >
                      {act.icon}
                      <span className="text-[9px] font-extrabold text-[#062863] leading-tight">{act.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* POPULAR BANNER */}
              <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-md transition-all">
                <div className="relative h-36 bg-slate-100">
                  <img 
                    src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80" 
                    alt="International Tech Symposium" 
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-[#9A7828] text-white text-[8px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                    {t('dashboard.mostPopular')}
                  </span>
                </div>
                <div className="p-5 space-y-1">
                  <h4 className="font-extrabold text-xs text-[#062863] leading-snug">Workshop Pengembangan Aplikasi Web Modern</h4>
                  <div className="flex items-center justify-between text-[9px] text-gray-400 font-bold pt-2">
                    <span className="flex items-center gap-1">👤 42 {t('common.participants')}</span>
                    <span className="text-amber-500 flex items-center gap-0.5">⭐ 4.9/5.0</span>
                  </div>
                </div>
              </div>

              {/* RECENT ACTIVITIES */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm space-y-4">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('dashboard.latestActivity')}</h3>
                
                <div className="relative border-l border-gray-100 pl-4 space-y-4">
                  {pendaftarans.slice(-3).reverse().map((p, idx) => {
                    const student = usersList.find(u => u.id === p.user_id);
                    const kegiatan = kegiatans.find(k => k.id === p.kegiatan_id);
                    return (
                      <div key={idx} className="relative">
                        <span className="absolute -left-[20.5px] top-1 w-2 h-2 rounded-full bg-blue-500 ring-4 ring-white"></span>
                        <p className="text-[10px] font-bold text-gray-700 leading-none">
                            {student?.nama || t('auth.roleMahasiswa')} {t('pages.panitiaRegisteredFor')} {kegiatan?.judul || t('common.category')}
                        </p>
                        <p className="text-[8px] text-gray-400 mt-1 font-semibold">{t('common.today')}</p>
                      </div>
                    );
                  })}
                  {pendaftarans.length === 0 && (
                    <div className="relative">
                      <span className="absolute -left-[20.5px] top-1 w-2 h-2 rounded-full bg-amber-500 ring-4 ring-white"></span>
                      <p className="text-[10px] font-bold text-gray-700 leading-none">{t('dashboard.noNewRegistrationActivity')}</p>
                      <p className="text-[8px] text-gray-400 mt-1 font-semibold">{t('common.active')}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* CERTIFICATE APPROVALS */}
              <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm">
                <div className="bg-[#FAF5E6] p-4 border-b border-[#EFE6CE]/50">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase flex items-center gap-1.5">
                    📋 {t('dashboard.certificateIssuance')}
                  </h3>
                </div>

                <div className="p-5 space-y-3.5">
                  {certApprovalsList.slice(0, 3).map((app, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 border border-gray-50 rounded-2xl bg-gray-50/50">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold text-[#062863] line-clamp-1 max-w-[150px]">{app.title}</p>
                        <p className="text-[8px] text-gray-400 font-semibold">{app.desc}</p>
                      </div>
                      <button 
                        onClick={() => router.push('/panitia/sertifikat')}
                        className="bg-[#9A7828] hover:bg-[#806320] text-white font-extrabold px-3 py-1.5 rounded-xl text-[8px] uppercase tracking-wider cursor-pointer"
                      >
                        {t('dashboard.publish')}
                      </button>
                    </div>
                  ))}
                  {certApprovalsList.length === 0 && (
                    <p className="text-xs text-gray-400 font-semibold italic text-center py-4">
                      {t('dashboard.noNewCertificateQueue')}
                    </p>
                  )}
                </div>
              </div>

            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
