"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  Download, 
  ChevronDown, 
  Users, 
  Calendar, 
  Award,
  Activity,
  X
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { downloadPDFReport } from '@/lib/exportHelpers';
import { 
  getAllKegiatan, 
  getAllUsers, 
  getAllPendaftaran, 
  getAllSertifikatList, 
  updateKegiatanStatus, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_SERTIFIKAT, 
  KEY_USERS, 
  type Kegiatan, 
  type UserProfile, 
  type Pendaftaran, 
  type Sertifikat, 
  KEY_ABSENSI, 
  getPendaftaranByUser
} from '@/lib/dataStore';

export default function AdminDashboard() {
  const { user } = useAuth('admin');
  const { t } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic States initialized synchronously for 0ms instant load
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>(() => getLS(KEY_USERS, []));
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => getLS(KEY_PENDAFTARAN, []));
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => getLS(KEY_SERTIFIKAT, []));
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_admin_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');

      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem('uinova_admin_sidebar_collapsed') === 'true');
      };
      window.addEventListener('uinova_admin_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_admin_sidebar_toggle', handleToggle);
    }
  }, []);

  const loadDashboardData = async () => {
    try {
      const [kList, uList, pList, sList] = await Promise.all([
        getAllKegiatan(),
        getAllUsers(),
        Promise.resolve(getAllPendaftaran()),
        getAllSertifikatList()
      ]);
      setKegiatans(kList);
      setUsersList(uList);
      setPendaftarans(pList);
      setSertifikats(sList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleVerify = async (id: string, status: 'approved' | 'rejected') => {
    const k = kegiatans.find(k => k.id === id);
    if (!k) return;
    try {
      await updateKegiatanStatus(id, status, k.dibuat_oleh);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
    }
  };


  // Pending verification list
  const pendingKegiatans = kegiatans.filter(
    k =>
      k.status === 'pending' &&
      `${k.judul} ${k.kategori} ${k.program_studi}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()),
  );

  const totalMahasiswa = usersList.filter(u => u.role === 'mahasiswa').length;
  const totalPanitia = usersList.filter(u => u.role === 'panitia').length;
  const totalKegiatan = kegiatans.filter(k => k.status === 'approved').length;
  const totalSertifikat = sertifikats.length;

  const adminName = user?.nama || "Keifer Watson";
  const adminInfo = "Admin";
  const adminAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <AdminSidebar activeTab="beranda" />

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
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher />
            <button 
              onClick={() => router.push('/admin/notifikasi')}
              className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5 text-gray-500" />
            </button>

            <div 
              onClick={() => router.push('/admin/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{adminName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{adminInfo}</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img 
                  src={adminAvatar} 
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
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1 z-10">
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('dashboard.adminTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-1">
                {t('dashboard.adminSubtitle')}
              </p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0 z-10">
              <button 
                onClick={() => downloadPDFReport(
                  t('dashboard.adminTitle'),
                  [t('dashboard.metric'), t('dashboard.value'), t('common.status')],
                  [
                    [t('dashboard.totalUsers'), `${totalMahasiswa} ${t('auth.roleMahasiswa')}`, t('common.registered')],
                    [t('dashboard.totalCommittee'), `${totalPanitia} ${t('common.account')}`, t('common.active')],
                    [t('dashboard.totalEvents'), `${totalKegiatan} ${t('common.events')}`, t('common.approved')],
                    [t('dashboard.totalCertificates'), `${totalSertifikat} ${t('nav.certificates')}`, t('common.distributed')]
                  ],
                  'Laporan_Ringkasan_Admin.pdf'
                )}
                className="border border-white/20 hover:bg-white/10 text-white font-extrabold px-5 py-3 rounded-2xl text-[10px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> {t('dashboard.downloadReport')}
              </button>
            </div>
          </div>

          {/* METRIC STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalMahasiswa, label: t('dashboard.totalUsers'), trend: t('dashboard.versusLastMonth'), icon: <Users className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
              { num: totalPanitia, label: t('dashboard.totalCommittee'), trend: t('dashboard.versusLastMonth'), icon: <Activity className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50' },
              { num: totalKegiatan, label: t('dashboard.totalEvents'), trend: t('dashboard.versusLastMonth'), icon: <Calendar className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' },
              { num: totalSertifikat, label: t('dashboard.totalCertificates'), trend: t('dashboard.versusLastMonth'), icon: <Award className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' }
            ].map((stat, idx) => (
              <div 
                key={idx} 
                className="bg-white p-6 rounded-[24px] border border-gray-150 shadow-sm flex flex-col justify-between hover:shadow-md transition-all h-[115px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-extrabold text-gray-400 tracking-wider leading-none uppercase">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.bg} shrink-0`}>
                    {stat.icon}
                  </div>
                </div>
                
                <div className="flex items-end justify-between mt-3">
                  <p className="text-2xl font-black text-[#062863] font-display leading-none">{stat.num}</p>
                  <span className="text-[8px] text-emerald-600 font-extrabold uppercase tracking-wide">
                    📈 {t('dashboard.activeTrend')} <span className="text-[7px] text-gray-400 font-semibold normal-case">{stat.trend}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* TWO COLUMNS BLOCK */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* FULL WIDTH COLUMN: VERIFICATION & INFRASTRUCTURE */}
            <div className="lg:col-span-3 space-y-8">
              
              {/* VERIFICATION PENDING */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase flex items-center gap-1.5">
                    📋 {t('dashboard.waitingVerificationActivities')} ({pendingKegiatans.length})
                  </h3>
                  <Link href="/admin/verifikasi" className="text-[10px] font-bold text-[#062863] hover:underline">
                    {t('dashboard.viewAll')}
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {pendingKegiatans.slice(0, 4).map((evt) => (
                    <div 
                      key={evt.id} 
                      className="border border-gray-100 rounded-3xl p-5 bg-[#FAF8F5]/50 flex flex-col justify-between h-44"
                    >
                      <div className="space-y-1">
                        <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full text-[8px] font-black border border-amber-200 uppercase tracking-wide">
                          {evt.kategori}
                        </span>
                        <h4 className="font-extrabold text-xs text-[#062863] leading-snug pt-1 line-clamp-2">{evt.judul}</h4>
                        <p className="text-[9px] text-gray-400 font-semibold">{evt.program_studi} • {evt.tanggal}</p>
                      </div>

                      <div className="flex items-center gap-2 pt-4">
                        <button 
                          onClick={() => handleVerify(evt.id, 'approved')}
                          className="flex-1 py-2 bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold text-[9px] uppercase rounded-xl transition-all cursor-pointer text-center"
                        >
                          {t('dashboard.approve')}
                        </button>
                        <button 
                          onClick={() => handleVerify(evt.id, 'rejected')}
                          className="p-2 border border-red-200 text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-all cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {pendingKegiatans.length === 0 && (
                    <p className="text-xs text-gray-400 font-semibold italic col-span-2 lg:col-span-4 text-center py-6">
                      {t('common.noData')}
                    </p>
                  )}
                </div>
              </div>

              {/* INFRASTRUCTURE STATUS */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('dashboard.adminInfrastructureStatus')}</h3>
                  <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                    {t('dashboard.infrastructureDescription')}
                  </p>
                </div>

                <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-[9px] font-black border border-emerald-100 uppercase tracking-wide shrink-0">
                  ● {t('dashboard.operational')}
                </span>
              </div>

            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
