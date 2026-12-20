"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  Filter,
  FileText,
  Table2
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { downloadCSV, downloadPDFReport } from '@/lib/exportHelpers';
import { useNotifications } from '@/hooks/useNotifications';
import { 
  getAllKegiatan, 
  getAllUsers, 
  getAllPendaftaran, 
  getAllAbsensi, 
  getAllSertifikatList, 
  seedDefaultData, 
  type Kegiatan, 
  type UserProfile, 
  type Pendaftaran, 
  type Absensi, 
  type Sertifikat, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  getPendaftaranByUser
} from '@/lib/dataStore';

export default function AdminStatistik() {
  const { user } = useAuth('admin');
  const { t, language } = useLanguage();
  const router = useRouter();
  const { unreadCount } = useNotifications();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Dynamic data from single source of truth dataStore
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>(() => { try { seedDefaultData(); return getLS('uinova_registered_users', []); } catch { return []; } });
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => { try { seedDefaultData(); return getLS(KEY_SERTIFIKAT, []); } catch { return []; } });
  const [exporting, setExporting] = useState(false);

  const [selectedProdi, setSelectedProdi] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_admin_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');
      const handleToggle = () => setIsSidebarCollapsed(localStorage.getItem('uinova_admin_sidebar_collapsed') === 'true');
      window.addEventListener('uinova_admin_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_admin_sidebar_toggle', handleToggle);
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      seedDefaultData();
      try {
        const [allK, allU, allP, allA, allS] = await Promise.all([
          getAllKegiatan(),
          getAllUsers(),
          Promise.resolve(getAllPendaftaran()),
          Promise.resolve(getAllAbsensi()),
          getAllSertifikatList()
        ]);

        setKegiatans(allK);
        setUsersList(allU);
        setPendaftarans(allP);
        setAbsensis(allA);
        setSertifikats(allS);
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
  }, []);


  // ── Filtering ─────────────────────────────────────────────
  const filteredKegiatans = kegiatans.filter(k => {
    if (selectedCategory !== 'all' && k.kategori?.toLowerCase() !== selectedCategory.toLowerCase()) return false;
    if (selectedProdi !== 'all' && k.program_studi !== selectedProdi) return false;
    if (selectedYear !== 'all' && k.tanggal && !k.tanggal.startsWith(selectedYear)) return false;
    if (searchQuery && !`${k.judul} ${k.kategori} ${k.program_studi}`.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredKegiatanIds = new Set(filteredKegiatans.map(k => k.id));
  const filteredPendaftarans = pendaftarans.filter(p => filteredKegiatanIds.has(p.kegiatan_id));
  const filteredAbsensis = absensis.filter(a => filteredKegiatanIds.has(a.kegiatan_id));
  const filteredSertifikats = sertifikats.filter(s => filteredKegiatanIds.has(s.kegiatan_id));
  const filteredUsers = usersList.filter(u => {
    if (selectedProdi !== 'all' && u.program_studi !== selectedProdi) return false;
    return true;
  });

  // ── Summary by status ──────────────────────────────────────
  const approvedCount = kegiatans.filter(k => k.status === 'approved').length;
  const pendingCount = kegiatans.filter(k => k.status === 'pending').length;
  const rejectedCount = kegiatans.filter(k => k.status === 'rejected').length;
  const mahasiswaCount = usersList.filter(u => u.role === 'mahasiswa').length;
  const panitiaCount = usersList.filter(u => u.role === 'panitia').length;
  const adminCount = usersList.filter(u => u.role === 'admin').length;

  // ── Monthly Trend ──────────────────────────────────────────
  const monthLabels = Array.from({ length: 12 }, (_, i) =>
    new Date(2026, i, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' }),
  );
  const monthlyCounts = monthLabels.map((month, i) => {
    const kCount = filteredKegiatans.filter(k => {
      if (!k.tanggal) return false;
      return parseInt(k.tanggal.split('-')[1]) === (i + 1);
    }).length;
    const pCount = filteredPendaftarans.filter(p => {
      if (!p.tanggal_daftar) return false;
      return parseInt(p.tanggal_daftar.split('-')[1]) === (i + 1);
    }).length;
    return { month, kCount, pCount };
  });
  const maxMonthlyCount = Math.max(...monthlyCounts.map(m => Math.max(m.kCount, m.pCount)), 1);

  // ── Category Stats ──────────────────────────────────────────
  const categoriesList = ['Seminar', 'Workshop', 'Webinar', 'Kuliah Umum'];
  const localizeCategory = (category: string) => {
    if (category === 'Seminar') return t('pages.categorySeminar');
    if (category === 'Webinar') return t('pages.categoryWebinar');
    if (category === 'Workshop') return t('pages.categoryWorkshop');
    if (category === 'Kuliah Umum') return t('pages.categoryLecture');
    if (category === 'Konferensi') return t('pages.categoryConference');
    return category;
  };
  const categoryStats = categoriesList.map(cat => {
    const count = filteredKegiatans.filter(k => k.kategori?.toLowerCase() === cat.toLowerCase()).length;
    const pct = filteredKegiatans.length > 0 ? Math.round((count / filteredKegiatans.length) * 100) : 0;
    return { name: cat, label: localizeCategory(cat), count, pct };
  });

  // ── Prodi Stats ─────────────────────────────────────────────
  const prodisList = [
    { name: 'Teknik Informatika', short: 'TI' },
    { name: 'Sistem Informasi', short: 'SI' },
    { name: 'Matematika', short: 'MTK' },
    { name: 'Fisika', short: 'FIS' },
    { name: 'Biologi', short: 'BIO' },
    { name: 'Kimia', short: 'KIM' },
    { name: 'Agribisnis', short: 'AGRI' },
    { name: 'Teknik Pertambangan', short: 'TAMB' },
  ];
  const prodiStats = prodisList.map(p => {
    const kCount = filteredKegiatans.filter(k => k.program_studi === p.name).length;
    const registrants = filteredPendaftarans.filter(pend => {
      const k = kegiatans.find(k => k.id === pend.kegiatan_id);
      return k?.program_studi === p.name;
    }).length;
    return { ...p, kCount, registrants };
  });
  const maxRegistrants = Math.max(...prodiStats.map(p => p.registrants), 1);

  // ── Activity Logs ──────────────────────────────────────────
  const activityLogs: any[] = [
    ...pendaftarans.slice(0, 8).map(p => {
      const u = usersList.find(user => user.id === p.user_id);
      return {
        ts: p.tanggal_daftar || '',
        title: t('pages.adminActivityRegistrationTitle').replace('{name}', (p as any).profiles?.nama || u?.nama || p.user_id),
        desc: t('pages.adminActivityRegistered'),
        status: t('pages.adminActivityRegistrationStatus'),
        color: 'bg-blue-50 text-blue-700 border-blue-100'
      };
    }),
    ...absensis.slice(0, 8).map(a => {
      const u = usersList.find(user => user.id === a.user_id);
      const k = kegiatans.find(keg => keg.id === a.kegiatan_id);
      return {
        ts: a.waktu_scan || '',
        title: t('pages.adminActivityAttendanceTitle').replace('{name}', (a as any).profiles?.nama || u?.nama || a.user_id),
        desc: t('pages.adminActivityAttendedAt').replace('{title}', (a as any).kegiatan?.judul || k?.judul || '-'),
        status: t('pages.adminActivityAttendanceStatus'),
        color: 'bg-emerald-50 text-emerald-700 border-emerald-100'
      };
    }),
    ...kegiatans.filter(k => k.status === 'approved').slice(0, 6).map(k => ({
      ts: k.tanggal || k.created_at || '',
      title: t('pages.adminActivityApprovedTitle').replace('{title}', k.judul),
      desc: `${localizeCategory(k.kategori)} - ${k.program_studi}`,
      status: t('common.approved'),
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100'
    })),
  ]
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
    .slice(0, 6);

  // ── Export Handlers ──────────────────────────────────────────
  const handleExportLaporanPDF = () => {
    setExporting(true);
    try {
      const headers = [
        t('pages.adminEventTitle'),
        t('common.category'),
        t('common.status'),
        t('common.studyProgram'),
        t('pages.adminRegistrants'),
        t('pages.adminAttendees'),
      ];
      const rows = filteredKegiatans.map(k => [
        k.judul?.substring(0, 28) || '-',
        k.kategori || '-',
        k.status || '-',
        k.program_studi?.substring(0, 20) || '-',
        String(pendaftarans.filter(p => p.kegiatan_id === k.id).length),
        String(absensis.filter(a => a.kegiatan_id === k.id).length),
      ]);
      downloadPDFReport(
        t('pages.adminStatisticsReportTitle').replace('{year}', selectedYear),
        headers,
        rows,
        `Admin_UINova_Report_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPenggunaCSV = () => {
    setExporting(true);
    try {
      const rows = filteredUsers.map(u => ({
        [t('pages.adminName')]: u.nama || '-',
        [t('pages.adminEmail')]: u.email || '-',
        'NIM': u.nim || '-',
        [t('pages.adminRole')]: u.role || '-',
        [t('common.studyProgram')]: u.program_studi || '-',
        [t('common.faculty')]: u.fakultas || '-',
        [t('pages.adminJoined')]: (u as any).created_at ? new Date((u as any).created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID') : '-',
      }));
      downloadCSV(
        rows,
        [t('pages.adminName'), t('pages.adminEmail'), 'NIM', t('pages.adminRole'), t('common.studyProgram'), t('common.faculty'), t('pages.adminJoined')],
        `UINova_Users_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportAbsensiCSV = () => {
    setExporting(true);
    try {
      const rows = filteredAbsensis.map(a => {
        const u = usersList.find(usr => usr.id === a.user_id);
        const k = kegiatans.find(keg => keg.id === a.kegiatan_id);
        return {
          [t('pages.adminName')]: (a as any).profiles?.nama || u?.nama || '-',
          'NIM': (a as any).profiles?.nim || u?.nim || '-',
          [t('common.studyProgram')]: (a as any).profiles?.program_studi || u?.program_studi || '-',
          [t('common.event')]: (a as any).kegiatan?.judul || k?.judul || '-',
          [t('pages.adminScanTime')]: a.waktu_scan ? new Date(a.waktu_scan).toLocaleString(language === 'en' ? 'en-US' : 'id-ID') : '-',
          [t('common.status')]: a.status_kehadiran || t('pages.adminAttendancePresent'),
        };
      });
      downloadCSV(
        rows,
        [t('pages.adminName'), 'NIM', t('pages.adminStudyProgramShort'), t('common.event'), t('pages.adminScanTime'), t('common.status')],
        `Admin_Attendance_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportKegiatanCSV = () => {
    setExporting(true);
    try {
      const rows = filteredKegiatans.map(k => ({
        [t('pages.adminEventTitle')]: k.judul,
        [t('common.category')]: k.kategori,
        [t('common.date')]: k.tanggal,
        [t('common.location')]: k.lokasi,
        [t('common.status')]: k.status,
        [t('common.studyProgram')]: k.program_studi,
        [t('common.quota')]: k.kuota,
        [t('pages.adminRegistrants')]: pendaftarans.filter(p => p.kegiatan_id === k.id).length,
        [t('pages.adminAttendees')]: absensis.filter(a => a.kegiatan_id === k.id).length,
      }));
      downloadCSV(
        rows,
        [t('pages.adminEventTitle'), t('common.category'), t('common.date'), t('common.location'), t('common.status'), t('common.studyProgram'), t('common.quota'), t('pages.adminRegistrants'), t('pages.adminAttendees')],
        `Admin_Events_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  const adminName = user?.nama || t('pages.adminUinovaName');
  const adminAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      <AdminSidebar activeTab="statistik" />

      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>

        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('pages.adminSearchReports')}
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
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
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <div 
              onClick={() => router.push('/admin/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{adminName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{t('auth.roleAdmin')}</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img src={adminAvatar} alt={t('pages.adminAvatar')} className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-8 space-y-8 max-w-7xl">

          {/* HERO */}
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-1 z-10 relative">
              <h1 className="text-2xl font-black font-display tracking-tight">{t('pages.adminStatisticsTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                {t('pages.adminStatisticsDescription')}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="text-[9px] font-black bg-white/10 px-2.5 py-1 rounded-full uppercase tracking-wide">
                  {kegiatans.length} {t('pages.adminTotalEvents')}
                </span>
                <span className="text-[9px] font-black bg-white/10 px-2.5 py-1 rounded-full uppercase tracking-wide">
                  {usersList.length} {t('pages.adminRegisteredUsers')}
                </span>
                <span className="text-[9px] font-black bg-white/10 px-2.5 py-1 rounded-full uppercase tracking-wide">
                  {pendaftarans.length} {t('pages.adminTotalRegistrations')}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0 z-10">
              <button 
                onClick={handleExportLaporanPDF}
                disabled={exporting}
                className="bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold px-5 py-3 rounded-2xl text-[11px] uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-4 h-4" /> {t('pages.adminDownloadPdfReport')}
              </button>
              <div className="flex gap-2">
                <button 
                  onClick={handleExportKegiatanCSV}
                  disabled={exporting}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-2 rounded-xl text-[9px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Table2 className="w-3 h-3" /> {t('pages.adminEventsCsv')}
                </button>
                <button 
                  onClick={handleExportPenggunaCSV}
                  disabled={exporting}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-2 rounded-xl text-[9px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-3 h-3" /> {t('pages.adminUsersCsv')}
                </button>
              </div>
            </div>
          </div>

          {/* FILTER */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <span className="text-[10px] font-black text-[#062863] uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                <Filter className="w-3.5 h-3.5" /> {t('pages.adminFilterData')}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                {[
                  { val: selectedYear, set: setSelectedYear, opts: [{ v: '2026', l: t('pages.adminYear').replace('{year}', '2026') }, { v: 'all', l: t('pages.adminAllYears') }] },
                  { val: selectedProdi, set: setSelectedProdi, opts: [{ v: 'all', l: t('pages.adminAllStudyPrograms') }, ...prodisList.map(p => ({ v: p.name, l: p.name }))] },
                  { val: selectedCategory, set: setSelectedCategory, opts: [{ v: 'all', l: t('landing.allCategories') }, ...categoriesList.map(c => ({ v: c, l: localizeCategory(c) }))] },
                ].map((f, i) => (
                  <div key={i} className="relative">
                    <select
                      value={f.val}
                      onChange={e => f.set(e.target.value)}
                      className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-gray-800 font-bold"
                    >
                      {f.opts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                ))}
              </div>
              <button 
                onClick={() => { setSelectedProdi('all'); setSelectedCategory('all'); setSelectedYear('2026'); }}
                className="text-[9px] font-black text-gray-400 hover:text-[#062863] uppercase tracking-wider shrink-0 cursor-pointer"
              >
                {t('pages.resetFilters')}
              </button>
            </div>
          </div>

          {/* METRIC CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: filteredKegiatans.length, label: t('pages.adminFilteredEvents'), icon: <Calendar className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50', sub: t('pages.adminApprovedPendingSummary').replace('{approved}', String(approvedCount)).replace('{pending}', String(pendingCount)) },
              { num: filteredUsers.length, label: t('pages.adminTotalUsers'), icon: <Users className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50', sub: t('pages.adminUserRoleSummary').replace('{students}', String(mahasiswaCount)).replace('{committee}', String(panitiaCount)).replace('{admins}', String(adminCount)) },
              { num: filteredPendaftarans.length, label: t('pages.adminTotalRegistrations'), icon: <Activity className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50', sub: t('pages.adminAttendedCount').replace('{count}', String(filteredAbsensis.length)) },
              { num: filteredSertifikats.length, label: t('pages.adminCertificatesIssued'), icon: <Award className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50', sub: t('pages.adminFromAttendees').replace('{count}', String(filteredAbsensis.length)) },
            ].map((stat, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[8px] font-extrabold text-gray-400 tracking-wider uppercase leading-none">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.bg} shrink-0`}>{stat.icon}</div>
                </div>
                <p className="text-2xl font-black text-[#062863] font-display leading-none mt-1">{stat.num}</p>
                <p className="text-[8px] text-gray-400 font-semibold mt-1 leading-snug">{stat.sub}</p>
              </div>
            ))}
          </div>

          {/* STATUS REKAP */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
            <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase mb-4">{t('pages.adminEventStatusSummary')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: t('common.approved'), count: approvedCount, total: kegiatans.length, color: 'bg-emerald-500', textColor: 'text-emerald-700' },
                { label: t('common.pending'), count: pendingCount, total: kegiatans.length, color: 'bg-amber-400', textColor: 'text-amber-700' },
                { label: t('common.rejected'), count: rejectedCount, total: kegiatans.length, color: 'bg-red-400', textColor: 'text-red-700' },
              ].map(s => (
                <div key={s.label} className="bg-slate-50 p-4 rounded-2xl border border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-extrabold ${s.textColor}`}>{s.label}</span>
                    <span className="text-lg font-black text-[#062863] font-display">{s.count}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div className={`${s.color} h-full rounded-full`} style={{ width: `${s.total > 0 ? Math.round((s.count / s.total) * 100) : 0}%` }} />
                  </div>
                  <p className="text-[9px] text-gray-400 font-semibold mt-1">{t('pages.adminPercentOfTotal').replace('{percent}', String(s.total > 0 ? Math.round((s.count / s.total) * 100) : 0))}</p>
                </div>
              ))}
            </div>
          </div>

          {/* MONTHLY TREND + CATEGORY */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Monthly Bar Chart */}
            <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">{t('pages.adminMonthlyParticipationTrend')}</h3>
                  <p className="text-[10px] text-gray-400 font-semibold mt-0.5">{t('pages.adminChartLegendDescription')}</p>
                </div>
              </div>
              <div className="flex items-end justify-between gap-1 h-48 pt-4 border-b border-gray-100 px-1">
                {monthlyCounts.map(item => (
                  <div key={item.month} className="flex-1 flex flex-col items-center justify-end h-40 gap-0.5">
                    <span className="text-[8px] font-black text-[#062863] mb-1">{item.kCount > 0 ? item.kCount : ''}</span>
                    <div className="w-full h-28 flex items-end justify-center gap-0.5">
                      <div 
                        className="flex-1 max-w-[14px] bg-[#002D72] rounded-t-sm transition-all duration-300"
                        style={{ height: `${Math.max((item.kCount / maxMonthlyCount) * 100, 3)}%` }}
                      />
                      <div 
                        className="flex-1 max-w-[14px] bg-emerald-400 rounded-t-sm transition-all duration-300"
                        style={{ height: `${Math.max((item.pCount / maxMonthlyCount) * 100, 3)}%` }}
                      />
                    </div>
                    <span className="text-[7px] font-extrabold text-gray-400 uppercase mt-1">{item.month}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4 text-[9px] font-bold text-gray-500">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#002D72] rounded-sm"></span> {t('common.events')}</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-emerald-400 rounded-sm"></span> {t('pages.adminRegistrants')}</span>
              </div>
            </div>

            {/* User Role Distribution */}
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-4">
              <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('pages.adminUserRoleDistribution')}</h3>
              <div className="space-y-3 pt-2">
                {[
                  { label: t('auth.roleMahasiswa'), count: mahasiswaCount, total: usersList.length, color: 'bg-blue-600' },
                  { label: t('auth.rolePanitia'), count: panitiaCount, total: usersList.length, color: 'bg-indigo-500' },
                  { label: t('auth.roleAdmin'), count: adminCount, total: usersList.length, color: 'bg-amber-500' },
                ].map(r => (
                  <div key={r.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{r.label}</span>
                      <span className="text-[#062863]">{r.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className={`${r.color} h-full rounded-full`} style={{ width: `${r.total > 0 ? Math.round((r.count / r.total) * 100) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <h4 className="font-extrabold text-[9px] text-[#062863] tracking-wide uppercase mb-3">{t('pages.adminEventCategories')}</h4>
                {categoryStats.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between text-[9px] font-bold mb-2">
                    <span className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-blue-600' : i === 1 ? 'bg-indigo-500' : i === 2 ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                      {c.label}
                    </span>
                    <span className="text-[#062863]">{c.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* PRODI PALING AKTIF */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">{t('pages.adminMostActivePrograms')}</h3>
              <button
                onClick={handleExportAbsensiCSV}
                disabled={exporting}
                className="bg-[#002D72] hover:bg-[#1B2D5B] text-white font-bold px-3 py-2 rounded-xl text-[9px] uppercase flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Table2 className="w-3 h-3" /> {t('pages.adminExportAttendance')}
              </button>
            </div>
            <div className="space-y-3">
              {prodiStats.sort((a, b) => b.registrants - a.registrants).map((p) => (
                <div key={p.name} className="flex items-center gap-4 text-xs">
                  <div className="w-20 text-[9px] font-extrabold text-gray-500 uppercase shrink-0">{p.short}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[#062863] text-[10px]">{p.name}</span>
                      <span className="text-[#062863] font-black">{p.registrants} {t('pages.adminRegistrantsUnit')}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-[#002D72] h-full rounded-full" style={{ width: `${Math.max((p.registrants / maxRegistrants) * 100, 2)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ACTIVITY LOG */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#062863] font-display">{t('pages.adminActivitySummary')}</h3>
              <span className="text-[9px] font-black text-gray-400 uppercase">{t('pages.adminLiveData')}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px]">
                    <th className="py-3 pr-4">{t('common.time')}</th>
                    <th className="py-3">{t('pages.adminActivity')}</th>
                    <th className="py-3 text-right">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                  {activityLogs.length === 0 ? (
                    <tr><td colSpan={3} className="py-8 text-center text-gray-400 text-xs italic">{t('pages.adminNoRecentActivity')}</td></tr>
                  ) : activityLogs.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-gray-50/50 transition-all">
                      <td className="py-3 font-semibold text-[10px] text-gray-500 pr-4 whitespace-nowrap">
                        {row.ts ? new Date(row.ts).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short' }) : '-'}
                      </td>
                      <td className="py-3">
                        <p className="font-bold text-[#062863] text-[10px] leading-none">{row.title}</p>
                        <span className="text-[8px] text-gray-400 font-semibold mt-0.5 inline-block">{row.desc}</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${row.color}`}>{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
