"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  ChevronDown,
  Printer,
  Download,
  FileText,
  Table2
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { downloadCSV, downloadPDFReport } from '@/lib/exportHelpers';
import { useNotifications } from '@/hooks/useNotifications';
import { 
  getAllKegiatan, 
  getAllPendaftaran, 
  getAllAbsensi, 
  getAllSertifikatList, 
  seedDefaultData, 
  type Kegiatan, 
  type Pendaftaran, 
  type Absensi, 
  type Sertifikat, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  getPendaftaranByUser
} from '@/lib/dataStore';

export default function PanitiaStatistik() {
  const { user } = useAuth('panitia');
  const { t, language } = useLanguage();
  const router = useRouter();
  const { unreadCount } = useNotifications();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Dynamic data filtered by this panitia's kegiatan
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => { try { seedDefaultData(); return getLS(KEY_SERTIFIKAT, []); } catch { return []; } });
  
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');
  const [searchQuery, setSearchQuery] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_panitia_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');
      const handleToggle = () => setIsSidebarCollapsed(localStorage.getItem('uinova_panitia_sidebar_collapsed') === 'true');
      window.addEventListener('uinova_panitia_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_panitia_sidebar_toggle', handleToggle);
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      seedDefaultData();
      try {
        const [allK, allP, allA, allS] = await Promise.all([
          getAllKegiatan(),
          Promise.resolve(getAllPendaftaran()),
          Promise.resolve(getAllAbsensi()),
          getAllSertifikatList()
        ]);

        const allIds = new Set(allK.map(k => k.id));
        setKegiatans(allK);
        setPendaftarans(allP.filter(p => allIds.has(p.kegiatan_id)));
        setAbsensis(allA.filter(a => allIds.has(a.kegiatan_id)));
        setSertifikats(allS.filter(s => allIds.has(s.kegiatan_id)));
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
  }, [user]);


  // ── Filter ──────────────────────────────────────────────
  const filteredKegiatans = kegiatans.filter(k => {
    if (selectedCategory !== 'Semua Kategori' && k.kategori?.toLowerCase() !== selectedCategory.toLowerCase()) return false;
    if (searchQuery && !`${k.judul} ${k.kategori} ${k.program_studi}`.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredKegiatanIds = new Set(filteredKegiatans.map(k => k.id));
  const filteredPendaftarans = pendaftarans.filter(p => filteredKegiatanIds.has(p.kegiatan_id));
  const filteredAbsensis = absensis.filter(a => filteredKegiatanIds.has(a.kegiatan_id));
  const filteredSertifikats = sertifikats.filter(s => filteredKegiatanIds.has(s.kegiatan_id));

  // ── Metrics ──────────────────────────────────────────────
  const totalKegiatan = filteredKegiatans.length;
  const totalPeserta = filteredPendaftarans.length;
  const totalHadir = filteredAbsensis.length;
  const totalSertifikat = filteredSertifikats.length;
  const attendanceRate = totalPeserta > 0 ? Math.round((totalHadir / totalPeserta) * 100) : 0;

  // ── Monthly Trend ─────────────────────────────────────────
  const monthLabels = Array.from({ length: 12 }, (_, i) =>
    new Date(2026, i, 1).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { month: 'short' })
  );
  const monthlyCounts = monthLabels.map((month, i) => {
    const count = filteredKegiatans.filter(k => {
      if (!k.tanggal) return false;
      return parseInt(k.tanggal.split('-')[1]) === (i + 1);
    }).length;
    return { month, count };
  });
  const maxMonthlyCount = Math.max(...monthlyCounts.map(m => m.count), 1);

  // ── Category Stats ─────────────────────────────────────
  const categoriesList = ['Seminar', 'Workshop', 'Webinar', 'Kuliah Umum'];
  const categoryStats = categoriesList.map(cat => {
    const count = filteredKegiatans.filter(k => k.kategori?.toLowerCase() === cat.toLowerCase()).length;
    const pct = filteredKegiatans.length > 0 ? Math.round((count / filteredKegiatans.length) * 100) : 0;
    const name = cat === 'Seminar' ? t('pages.categorySeminar')
      : cat === 'Workshop' ? t('pages.categoryWorkshop')
        : cat === 'Webinar' ? t('pages.categoryWebinar')
          : t('pages.categoryLecture');
    return { name, count, pct };
  });
  const localizeCategory = (category: string) => {
    if (category === 'Seminar') return t('pages.categorySeminar');
    if (category === 'Workshop') return t('pages.categoryWorkshop');
    if (category === 'Webinar') return t('pages.categoryWebinar');
    if (category === 'Kuliah Umum') return t('pages.categoryLecture');
    if (category === 'Konferensi') return t('pages.categoryConference');
    return category;
  };
  const localizeStatus = (status: string) => {
    if (status === 'approved') return t('common.approved');
    if (status === 'pending') return t('common.pending');
    if (status === 'rejected') return t('common.rejected');
    if (status === 'Hadir') return t('pages.panitiaPresent');
    return status;
  };

  // ── Top kegiatan by registrations ─────────────────────────
  const topKegiatans = [...filteredKegiatans]
    .map(k => ({
      id: k.id,
      title: k.judul,
      kategori: k.kategori,
      count: pendaftarans.filter(p => p.kegiatan_id === k.id).length,
      hadir: absensis.filter(a => a.kegiatan_id === k.id).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // ── Sertifikat stats ──────────────────────────────────────
  const belumTerdistribusi = Math.max(totalHadir - totalSertifikat, 0);
  const sertifikatPct = totalHadir > 0 ? Math.round((totalSertifikat / totalHadir) * 100) : 0;

  // ── Export Handlers ──────────────────────────────────────
  const handleExportCSV = () => {
    setExporting(true);
    try {
      const rows = filteredKegiatans.map(k => ({
        [t('pages.panitiaEventName')]: k.judul,
        [t('pages.panitiaCategory')]: localizeCategory(k.kategori),
        [t('pages.panitiaDate')]: k.tanggal,
        [t('pages.panitiaLocation')]: k.lokasi,
        [t('pages.panitiaStatus')]: localizeStatus(k.status),
        [t('pages.panitiaQuota')]: k.kuota,
        [t('pages.panitiaRegistrants')]: pendaftarans.filter(p => p.kegiatan_id === k.id).length,
        [t('pages.panitiaPresent')]: absensis.filter(a => a.kegiatan_id === k.id).length,
        [t('nav.certificates')]: sertifikats.filter(s => s.kegiatan_id === k.id).length,
      }));
      downloadCSV(
        rows,
        [t('pages.panitiaEventName'), t('pages.panitiaCategory'), t('pages.panitiaDate'), t('pages.panitiaLocation'), t('pages.panitiaStatus'), t('pages.panitiaQuota'), t('pages.panitiaRegistrants'), t('pages.panitiaPresent'), t('nav.certificates')],
        `Statistik_Panitia_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = () => {
    setExporting(true);
    try {
      const headers = [t('pages.panitiaEventName'), t('pages.panitiaCategory'), t('pages.panitiaRegistrants'), t('pages.panitiaPresent'), t('nav.certificates')];
      const rows = filteredKegiatans.map(k => [
        k.judul?.substring(0, 30) || '-',
        localizeCategory(k.kategori || '-'),
        String(pendaftarans.filter(p => p.kegiatan_id === k.id).length),
        String(absensis.filter(a => a.kegiatan_id === k.id).length),
        String(sertifikats.filter(s => s.kegiatan_id === k.id).length),
      ]);
      downloadPDFReport(
        t('pages.panitiaStatisticsReport').replace('{name}', user?.nama || ''),
        headers,
        rows,
        `Laporan_Panitia_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportAbsensiCSV = () => {
    setExporting(true);
    try {
      const rows = filteredAbsensis.map(a => {
        const k = filteredKegiatans.find(k => k.id === a.kegiatan_id);
        return {
          [t('pages.panitiaName')]: (a as any).profiles?.nama || a.user_id,
          [t('pages.panitiaStudentId')]: (a as any).profiles?.nim || '-',
          [t('pages.panitiaStudyProgram')]: (a as any).profiles?.program_studi || '-',
          [t('pages.panitiaEventName')]: k?.judul || '-',
          [t('pages.panitiaScanTime')]: a.waktu_scan ? new Date(a.waktu_scan).toLocaleString(language === 'en' ? 'en-US' : 'id-ID') : '-',
          [t('pages.panitiaStatus')]: localizeStatus(a.status_kehadiran || 'Hadir'),
        };
      });
      downloadCSV(
        rows,
        [t('pages.panitiaName'), t('pages.panitiaStudentId'), t('pages.panitiaStudyProgram'), t('pages.panitiaEventName'), t('pages.panitiaScanTime'), t('pages.panitiaStatus')],
        `Data_Absensi_${new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID').replace(/\//g, '-')}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  const committeeName = user?.nama || "Raisa Marrie";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      <PanitiaSidebar activeTab="statistik" />

      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('pages.panitiaSearchStatistics')}
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => router.push('/panitia/notifikasi')}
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
              onClick={() => router.push('/panitia/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{committeeName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{t('pages.panitiaCommittee')}</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img src={committeeAvatar} alt={t('pages.profileAvatar')} className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="p-4 md:p-8 space-y-8 max-w-7xl">

          {/* HERO */}
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1 z-10 relative">
              <h1 className="text-2xl font-black font-display tracking-tight">{t('pages.panitiaStatisticsTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                {t('pages.panitiaStatisticsDescription')}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 z-10">
              <button 
                onClick={handleExportCSV}
                disabled={exporting}
                className="bg-white hover:bg-gray-50 text-[#062863] font-extrabold px-4 py-3 rounded-xl text-[10px] uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Table2 className="w-3.5 h-3.5" /> {t('pages.panitiaExportCsv')}
              </button>
              <button 
                onClick={handleExportPDF}
                disabled={exporting}
                className="bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold px-4 py-3 rounded-xl text-[10px] uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" /> {t('pages.panitiaExportPdf')}
              </button>
              <button 
                onClick={() => window.print()}
                className="bg-white/10 hover:bg-white/20 text-white font-extrabold px-4 py-3 rounded-xl text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {t('pages.panitiaPrint')}
              </button>
            </div>
          </div>

          {/* FILTER */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4">
            <span className="text-[10px] font-black text-[#062863] uppercase tracking-wider shrink-0">{t('pages.panitiaFilterCategory')}</span>
            <div className="relative w-full max-w-xs">
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="appearance-none w-full text-xs px-4 py-3 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-gray-800 font-bold"
              >
                <option value="Semua Kategori">{t('pages.panitiaCategoryAll')}</option>
                {categoriesList.map(c => <option key={c} value={c}>{localizeCategory(c)}</option>)}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* METRIC CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalKegiatan, label: t('pages.panitiaTotalEvents'), icon: '📅', color: 'bg-blue-50' },
              { num: totalPeserta, label: t('pages.panitiaMetricTotalRegistrations'), icon: '👥', color: 'bg-indigo-50' },
              { num: totalHadir, label: t('pages.panitiaMetricTotalAttended'), icon: '✅', color: 'bg-emerald-50' },
              { num: totalSertifikat, label: t('pages.panitiaMetricCertificatesIssued'), icon: '🎓', color: 'bg-amber-50' },
            ].map((stat, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm hover:shadow-md transition-all h-[115px] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-extrabold text-gray-400 tracking-wider uppercase leading-none">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color} text-base`}>{stat.icon}</div>
                </div>
                <div className="flex items-end justify-between mt-3">
                  <p className="text-2xl font-black text-[#062863] font-display leading-none">{stat.num}</p>
                  <span className="text-[9px] text-[#062863] font-extrabold uppercase">
                    {idx === 2 ? `${attendanceRate}${t('pages.panitiaAttendedPercentage')}` : idx === 3 ? `${sertifikatPct}${t('pages.panitiaPercentageOfAttendance')}` : t('pages.panitiaYear').replace('{year}', '2026')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* CHARTS ROW */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Monthly Trend */}
            <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('pages.panitiaMonthlyParticipantTrend')}</h3>
                <span className="text-[10px] font-black text-[#062863] bg-gray-50 border border-gray-200 px-3.5 py-2 rounded-xl">2026</span>
              </div>
              <div className="flex items-end justify-between gap-1 h-48 pt-6 border-b border-gray-100 px-2">
                {monthlyCounts.map(item => (
                  <div key={item.month} className="flex-1 flex flex-col items-center justify-end h-40 group">
                    <span className="text-[9px] font-black text-[#062863] mb-1">{item.count > 0 ? item.count : ''}</span>
                    <div className="w-full h-28 flex items-end justify-center">
                      <div 
                        className="w-full max-w-[32px] bg-[#002D72] hover:bg-[#2B6CB0] rounded-t-lg transition-all duration-300 shadow-sm"
                        style={{ height: `${Math.max((item.count / maxMonthlyCount) * 100, 4)}%` }}
                      />
                    </div>
                    <span className="text-[8px] font-extrabold text-gray-400 uppercase mt-1.5">{item.month}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Donut */}
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6 flex flex-col justify-between">
              <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('pages.panitiaEventCategories')}</h3>
              <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                <div className="w-full h-full rounded-full border-[12px] border-blue-600 border-t-indigo-500 border-r-amber-500 border-b-emerald-500 flex flex-col items-center justify-center">
                  <span className="text-xl font-black text-[#062863] font-display">{totalKegiatan}</span>
                  <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaEvents')}</span>
                </div>
              </div>
              <div className="space-y-2 text-[9px] text-gray-500 font-bold">
                {categoryStats.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full inline-block ${i === 0 ? 'bg-blue-600' : i === 1 ? 'bg-indigo-500' : i === 2 ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                      {c.name}
                    </span>
                    <span className="font-extrabold text-[#062863]">{c.count} ({c.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* TOP KEGIATAN & SERTIFIKAT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* Top 5 Kegiatan */}
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-5">
              <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('pages.panitiaPopularEvents')}</h3>
              {topKegiatans.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-6">{t('pages.panitiaNoEventData')}</p>
              ) : (
                <div className="space-y-4">
                  {topKegiatans.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-3 text-xs font-semibold text-gray-600">
                      <div className="w-7 h-7 bg-slate-100 text-[#062863] font-black rounded-lg flex items-center justify-center text-[10px] shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-[#062863] truncate">{item.title}</p>
                        <p className="text-[8px] text-gray-400 font-extrabold uppercase mt-0.5">{localizeCategory(item.kategori)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[#062863] font-bold">{t('pages.panitiaRegistrationsCount').replace('{count}', String(item.count))}</p>
                        <p className="text-[9px] text-gray-400">{t('pages.panitiaAttendeesCount').replace('{count}', String(item.hadir))}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Statistik Sertifikat */}
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-5 flex flex-col justify-between">
              <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">{t('pages.panitiaCertificateStatistics')}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-gray-100 p-4 rounded-2xl">
                  <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaNotIssued')}</span>
                  <p className="text-2xl font-black text-[#062863] font-display mt-1">{belumTerdistribusi}</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl">
                  <span className="text-[8px] text-amber-600 font-extrabold uppercase">{t('pages.panitiaIssued')}</span>
                  <p className="text-2xl font-black text-[#062863] font-display mt-1">{totalSertifikat}</p>
                </div>
              </div>
              <div className="relative w-36 h-36 mx-auto flex flex-col items-center justify-center">
                <div className="w-full h-full rounded-full border-[10px] border-amber-500 border-l-gray-200 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-[#062863] font-display">{sertifikatPct}%</span>
                  <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaDistributed')}</span>
                </div>
              </div>

              {/* Export Absensi CSV */}
              <button
                onClick={handleExportAbsensiCSV}
                disabled={exporting || filteredAbsensis.length === 0}
                className="w-full py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> {t('pages.panitiaExportAttendanceCsv')}
              </button>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
