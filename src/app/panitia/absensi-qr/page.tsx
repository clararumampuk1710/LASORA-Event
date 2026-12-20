"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  Settings, 
  QrCode, 
  Copy, 
  RefreshCw, 
  Download, 
  Link as LinkIcon, 
  Maximize, 
  Slash,
  ChevronDown,
  History,
  Plus,
  ArrowRight,
  Sparkles,
  Info,
  Calendar,
  MapPin,
  Tag,
  Building,
  Users,
  CheckCircle,
  FileDown,
  X
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { downloadQRCodeImage, downloadPDFReport } from '@/lib/exportHelpers';
import { 
  getAllKegiatan, 
  generateQrToken, 
  getQrToken, 
  getAbsensiStats, 
  seedDefaultData, 
  type Kegiatan, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  getPendaftaranByUser
} from '@/lib/dataStore';

interface ActivityRecord {
  id: string;
  code: string;
  title: string;
  type: string;
  date: string;
  time: string;
  quota: number;
  location: string;
  status: 'Berlangsung' | 'Mendatang' | 'Selesai';
  img: string;
}

interface HistoryRecord {
  id: string;
  code: string;
  title: string;
  tanggal: string;
  peserta: number;
  status: 'AKTIF' | 'NONAKTIF';
  hadir: number;
  kategori: string;
  waktu: string;
  lokasi: string;
  img: string;
}

export default function PanitiaAbsensiQr() {
  const { user } = useAuth('panitia');
  const { t, language } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedId, setSelectedId] = useState('evt-003'); // default to ongoing event
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState('h-003');
  
  // Filtering & Pagination states (Main View)
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Filtering & Pagination states (History View)
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyCategory, setHistoryCategory] = useState('Semua');
  const [historyStatus, setHistoryStatus] = useState('Semua');
  const [historyPage, setHistoryPage] = useState(1);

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

  const [activities, setActivities] = useState<Kegiatan[]>([]);
    const [activeToken, setActiveToken] = useState('');
  const historyRecords: any[] = [];

  useEffect(() => {
    seedDefaultData();
    getAllKegiatan().then(all => {
      // Panitia sees all approved/ongoing activities for QR
      const approved = all.filter(k => k.status === 'approved');
      setActivities(approved);
      if (approved.length > 0 && selectedId === 'evt-003') {
        setSelectedId(approved[0].id);
      }
          });
  }, []);

  // Load existing token when selectedId changes
  useEffect(() => {
    if (selectedId) {
      const existingToken = getQrToken(selectedId);
      if (existingToken) {
        setActiveToken(existingToken.token);
      } else {
        setActiveToken('');
      }
    }
  }, [selectedId]);

  const handleGenerateQR = async () => {
    if (!selectedId) return;
    const tokenObj = await generateQrToken(selectedId);
    setActiveToken(tokenObj.token);
  };

  // MAIN TAB LOGIC
  const filteredActivities = activities.filter(act => {
    const matchesSearch = act.judul.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || act.kategori.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const mainItemsPerPage = 3;
  const mainTotalPages = Math.ceil(filteredActivities.length / mainItemsPerPage);
  const mainIndexOfLast = currentPage * mainItemsPerPage;
  const mainIndexOfFirst = mainIndexOfLast - mainItemsPerPage;
  const paginatedActivities = filteredActivities.slice(mainIndexOfFirst, mainIndexOfLast);
  const activeEvent = activities.find(a => a.id === selectedId) || activities[0] || {
    id: '',
    judul: '',
    kategori: '',
    tanggal: '',
    jam: '',
    kuota: 0,
    lokasi: ''
  };
  // HISTORY TAB LOGIC
  const filteredHistory = historyRecords.filter(rec => {
    const matchesSearch = rec.title.toLowerCase().includes(historySearchQuery.toLowerCase()) || rec.code.toLowerCase().includes(historySearchQuery.toLowerCase());
    const matchesCategory = historyCategory === 'Semua' || rec.kategori.toLowerCase() === historyCategory.toLowerCase();
    const matchesStatus = historyStatus === 'Semua' || rec.status === historyStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const historyItemsPerPage = 3;
  const historyTotalPages = Math.ceil(filteredHistory.length / historyItemsPerPage);
  const historyIndexOfLast = historyPage * historyItemsPerPage;
  const historyIndexOfFirst = historyIndexOfLast - historyItemsPerPage;
  const paginatedHistory = filteredHistory.slice(historyIndexOfFirst, historyIndexOfLast);

  const activeHistory = historyRecords.find(h => h.id === selectedHistoryId) || historyRecords[0];


  const committeeName = user?.nama || t('pages.panitiaAdminAcademic');
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";
  const formatDate = (date: string) => {
    const parsedDate = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date);
    return date && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      : date;
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <PanitiaSidebar activeTab="absensi-qr" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.panitiaSearchEvent')}
              value={showHistory ? historySearchQuery : searchQuery}
              onChange={(e) => {
                if (showHistory) {
                  setHistorySearchQuery(e.target.value);
                  setHistoryPage(1);
                } else {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }
              }}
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
            </button>

            <div 
              onClick={() => router.push('/panitia/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{committeeName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{t('pages.panitiaAdminFst')}</p>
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
          
          {/* CONDITIONALLY RENDER MAIN OR HISTORY */}
          {!showHistory ? (
            /* VIEW 1: KELOLA ABSENSI QR (MAIN SCREEN) */
            <>
              {/* HERO BANNER CARD */}
              <div className="bg-[#002D72] text-white p-8 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1.5 z-10">
                  <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('pages.panitiaAbsensiQrTitle')}</h1>
                  <p className="text-xs text-white/85 leading-relaxed font-medium mt-1">
                    {t('pages.panitiaAbsensiQrIntro')}
                  </p>
                </div>
              </div>

              {/* PILIH KEGIATAN CARD */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.panitiaChooseEvent')}</h3>
                  
                  <div className="flex items-center gap-3 w-full max-w-sm justify-end">
                    <div className="relative w-full max-w-[180px]">
                      <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder={t('pages.panitiaSearchEvent')}
                        className="w-full rounded-xl border border-gray-250 bg-gray-50/50 py-2 pl-8 pr-4 text-[10px] focus:outline-none focus:border-[#062863] text-gray-800"
                      />
                      <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-gray-400" />
                    </div>

                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        setSelectedCategory(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="px-3 py-2 border border-gray-250 bg-white rounded-xl text-[10px] font-bold text-[#062863] focus:outline-none focus:border-[#062863] cursor-pointer h-[34px] w-[140px]"
                    >
                      <option value="Semua">{t('pages.panitiaCategoryAll')}</option>
                      <option value="Seminar">{t('pages.panitiaCategorySeminar')}</option>
                      <option value="Webinar">{t('pages.panitiaCategoryWebinar')}</option>
                      <option value="Workshop">{t('pages.panitiaCategoryWorkshop')}</option>
                      <option value="Kuliah Umum">{t('pages.panitiaCategoryLecture')}</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                        <th className="py-3">{t('pages.panitiaEventPoster')}</th>
                        <th className="py-3">{t('pages.panitiaEventName')}</th>
                        <th className="py-3">{t('pages.panitiaCategory')}</th>
                        <th className="py-3">{t('pages.panitiaDate')}</th>
                        <th className="py-3">{t('pages.panitiaQuota')}</th>
                        <th className="py-3">{t('pages.panitiaStatus')}</th>
                        <th className="py-3 text-right">{t('pages.panitiaActions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                      {paginatedActivities.map((act) => (
                        <tr key={act.id} className="hover:bg-gray-50/50 transition-all">
                          <td className="py-4">
                            <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-gray-150 relative bg-slate-50">
                              <img src={act.image_url} alt={t('pages.panitiaEventPoster')} className="w-full h-full object-cover" />
                            </div>
                          </td>
                          <td className="py-4 font-bold text-[#062863] line-clamp-2 max-w-[200px]">{act.judul}</td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{act.kategori === 'Seminar' ? t('pages.categorySeminar') : act.kategori === 'Webinar' ? t('pages.categoryWebinar') : act.kategori === 'Workshop' ? t('pages.categoryWorkshop') : act.kategori === 'Kuliah Umum' ? t('pages.categoryLecture') : act.kategori === 'Konferensi' ? t('pages.categoryConference') : act.kategori}</td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{formatDate(act.tanggal)}</td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{act.kuota}</td>
                          <td className="py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border bg-emerald-50 text-emerald-700 border-emerald-100">
                              {t('pages.panitiaOngoing')}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            {selectedId === act.id ? (
                              <button className="bg-[#062863] text-white font-extrabold px-4 py-2 rounded-xl text-[9px] uppercase tracking-wider shadow-sm">
                                {t('pages.panitiaQrSelected')}
                              </button>
                            ) : (
                              <button 
                                onClick={() => { setSelectedId(act.id); setActiveToken(''); }}
                                className="border border-gray-200 hover:bg-gray-50 text-[#062863] font-extrabold px-4 py-2 rounded-xl text-[9px] uppercase tracking-wider cursor-pointer"
                              >
                                {t('pages.panitiaChooseEvent')}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {/* Pagination footer */}
                  {mainTotalPages > 1 && (
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs">
                      <span className="text-[10px] font-bold text-gray-400">
                        {t('pages.panitiaShowingRange').replace('{from}', String(mainIndexOfFirst + 1)).replace('{to}', String(Math.min(mainIndexOfLast, filteredActivities.length))).replace('{total}', String(filteredActivities.length))}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-250 hover:bg-gray-50 text-[10px] font-bold text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {t('pages.previous')}
                        </button>
                        {Array.from({ length: mainTotalPages }, (_, i) => i + 1).map((p) => (
                          <button
                            key={p}
                            onClick={() => setCurrentPage(p)}
                            className={`w-7 h-7 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              currentPage === p 
                                ? 'bg-[#062863] text-white shadow-sm' 
                                : 'border border-gray-200 hover:bg-gray-50 text-gray-600'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, mainTotalPages))}
                          disabled={currentPage === mainTotalPages}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-250 hover:bg-gray-50 text-[10px] font-bold text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {t('pages.next')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* MIDDLE GRID: DETAIL & QR CODE */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* DETAIL KEGIATAN */}
                <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm flex flex-col justify-between">
                  <div className="space-y-6">
                    <div className="bg-[#002D72] text-white p-6 rounded-3xl">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-white/50">{t('pages.panitiaEventDetails')}</h3>
                      <h4 className="text-lg font-black font-display mt-2 leading-tight">{activeEvent.judul}</h4>
                      <p className="text-[10px] text-white/60 font-semibold mt-1">ID: {activeEvent.id}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-500">
                      <div>
                        <span className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaCategory')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeEvent.kategori === 'Seminar' ? t('pages.categorySeminar') : activeEvent.kategori === 'Webinar' ? t('pages.categoryWebinar') : activeEvent.kategori === 'Workshop' ? t('pages.categoryWorkshop') : activeEvent.kategori === 'Kuliah Umum' ? t('pages.categoryLecture') : activeEvent.kategori === 'Konferensi' ? t('pages.categoryConference') : activeEvent.kategori}</p>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaDate')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{formatDate(activeEvent.tanggal)}</p>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaTime')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeEvent.jam}</p>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaCapacity')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeEvent.kuota} {t('pages.panitiaQrPeople')}</p>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaLocation')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeEvent.lokasi}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-100 p-4.5 rounded-2xl flex items-start gap-2.5 mt-6 text-blue-700 text-[10px] font-semibold leading-relaxed">
                    <Info className="w-4.5 h-4.5 shrink-0 text-blue-600 mt-0.5" />
                    <p>{t('pages.panitiaQrCheckinInfo')}</p>
                  </div>
                </div>

                {/* QR CODE PRESENSI */}
                <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm flex flex-col justify-between items-center text-center">
                  <div className="space-y-2">
                    <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.panitiaQrAttendanceCode')}</h3>
                    <p className="text-gray-400 text-xs font-semibold">{t('pages.panitiaQrDescription')}</p>
                  </div>

                  <div className="w-48 h-48 border border-gray-100 rounded-3xl p-4 flex flex-col items-center justify-center bg-[#FAF8F5] relative shadow-inner my-6 overflow-hidden">
                    {activeToken ? (
                      <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`${typeof window !== 'undefined' ? window.location.origin : 'https://uinova.id'}/absen/${activeEvent.id}?token=${activeToken}`)}`} alt={t('pages.panitiaQrAttendanceCode')} className="w-full h-full object-contain" />
                    ) : (
                      <QrCode className="w-36 h-36 text-[#062863]/20" />
                    )}
                  </div>

                  <div className="w-full max-w-sm space-y-4">
                    <div className="relative">
                      <input 
                        type="text" 
                        readOnly 
                        value={activeToken ? `${(typeof window !== 'undefined' ? window.location.host : 'uinova.id')}/absen/${activeEvent.id}?token=${activeToken.substring(0,8)}...` : t('pages.panitiaQrTokenNotGenerated')}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl py-2.5 pl-4 pr-12 text-[10px] font-bold text-[#062863] focus:outline-none text-center"
                      />
                      <button 
                        onClick={() => {
                          const fullUrl = `${window.location.origin}/absen/${activeEvent.id}?token=${activeToken}`;
                          navigator.clipboard.writeText(fullUrl);
                          alert(t('pages.panitiaCopyLinkSuccess'));
                        }}
                        disabled={!activeToken}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#062863] cursor-pointer disabled:opacity-55"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button 
                        onClick={() => downloadQRCodeImage(activeEvent.judul, `${window.location.origin}/absen/${activeEvent.id}?token=${activeToken}`, `QR_${activeEvent.judul.replace(/\s+/g, '_')}.png`)}
                        disabled={!activeToken}
                        className="py-2.5 border border-gray-250 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-55"
                      >
                        <Download className="w-3 h-3" /> {t('pages.panitiaDownloadQr')}
                      </button>
                      <button 
                        onClick={() => {
                          const fullUrl = `${window.location.origin}/absen/${activeEvent.id}?token=${activeToken}`;
                          navigator.clipboard.writeText(fullUrl);
                          alert(t('pages.panitiaCopyLinkSuccess'));
                        }}
                        disabled={!activeToken}
                        className="py-2.5 border border-gray-250 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-55"
                      >
                        <LinkIcon className="w-3 h-3" /> {t('pages.panitiaCopyLink')}
                      </button>
                      <button 
                        onClick={handleGenerateQR}
                        className="py-2.5 bg-[#062863] text-white rounded-xl text-[8px] font-extrabold uppercase hover:bg-[#111C44] flex items-center justify-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3 h-3" /> {t('pages.panitiaQrGenerateNew')}
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </>
          ) : (
            /* VIEW 2: RIWAYAT QR ABSENSI */
            <>
              {/* HERO BANNER FOR HISTORY */}
              <div className="bg-[#002D72] text-white p-8 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1.5 z-10">
                  <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('pages.panitiaHistoryTitle')}</h1>
                  <p className="text-xs text-white/85 leading-relaxed font-medium mt-1">
                    {t('pages.panitiaHistoryDescription')}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 z-10">
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold px-5 py-3 rounded-2xl text-[10px] uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> {t('pages.panitiaManageNewQr')}
                  </button>
                  <button 
                    onClick={() => downloadPDFReport(
                      t('pages.panitiaHistoryTitle'),
                      [t('pages.panitiaEventId'), t('pages.panitiaEventName'), t('pages.panitiaDate'), t('pages.panitiaQrStatus'), t('pages.panitiaPresent')],
                      historyRecords.map(r => [r.code, r.title, r.tanggal, r.status, `${r.hadir}/${r.peserta}`]),
                      language === 'en' ? 'QR_History_Report.pdf' : 'Laporan_Riwayat_QR.pdf'
                    )}
                    className="border border-white/20 hover:bg-white/10 text-white font-extrabold px-5 py-3 rounded-2xl text-[10px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
                  >
                    <FileDown className="w-4 h-4" /> {t('pages.panitiaExportReport')}
                  </button>
                </div>
              </div>

              {/* STATS ROW FOR HISTORY (RE-BALANCED TO ACTUAL 8 EVENTS MAPPING) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { num: '8', label: t('pages.panitiaQrTotalCreated'), icon: '📁', bg: 'bg-indigo-50' },
                  { num: '1', label: t('pages.panitiaQrActiveCount'), icon: '⚡', bg: 'bg-blue-50' },
                  { num: '7', label: t('pages.panitiaQrInactiveCount'), icon: '❌', bg: 'bg-red-50' },
                  { num: '5', label: t('pages.panitiaQrTotalAttendance'), icon: '👥', bg: 'bg-emerald-50' }
                ].map((stat, idx) => (
                  <div 
                    key={idx} 
                    className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm flex items-center justify-between hover:shadow-md transition-all h-[90px]"
                  >
                    <div>
                      <p className="text-[8px] font-extrabold text-gray-400 tracking-wider uppercase leading-none">{stat.label}</p>
                      <p className="text-xl font-black text-[#062863] font-display mt-2">{stat.num}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.bg} text-lg shrink-0`}>
                      {stat.icon}
                    </div>
                  </div>
                ))}
              </div>

              {/* FILTER FOR HISTORY (NO FAKULTAS OPTION) */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder={t('pages.panitiaSearchEventName')}
                      value={historySearchQuery}
                      onChange={(e) => {
                        setHistorySearchQuery(e.target.value);
                        setHistoryPage(1);
                      }}
                      className="w-full text-xs px-4 py-2.5 pl-8 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none focus:border-[#062863] text-gray-800"
                    />
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  </div>

                  <div className="relative">
                    <select 
                      value={historyCategory}
                      onChange={(e) => {
                        setHistoryCategory(e.target.value);
                        setHistoryPage(1);
                      }}
                      className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                    >
                      <option value="Semua">{t('pages.panitiaCategoryAll')}</option>
                      <option value="Seminar">{t('pages.panitiaCategorySeminar')}</option>
                      <option value="Webinar">{t('pages.panitiaCategoryWebinar')}</option>
                      <option value="Workshop">{t('pages.panitiaCategoryWorkshop')}</option>
                      <option value="Kuliah Umum">{t('pages.panitiaCategoryLecture')}</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <div className="relative">
                    <select 
                      value={historyStatus}
                      onChange={(e) => {
                        setHistoryStatus(e.target.value);
                        setHistoryPage(1);
                      }}
                      className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                    >
                      <option value="Semua">{t('pages.panitiaQrStatusAll')}</option>
                      <option value="AKTIF">{t('pages.panitiaActive')}</option>
                      <option value="NONAKTIF">{t('pages.panitiaInactive')}</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* TABLE LIST RIWAYAT QR */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-50">
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">{t('pages.panitiaQrHistoryList')}</h3>
                  <span className="text-[9px] text-gray-400 font-bold">{t('pages.panitiaShowingHistory').replace('{from}', String(filteredHistory.length ? historyIndexOfFirst + 1 : 0)).replace('{to}', String(Math.min(historyIndexOfLast, filteredHistory.length))).replace('{total}', String(filteredHistory.length))}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                        <th className="py-3">{t('pages.panitiaEventPoster')}</th>
                        <th className="py-3">{t('pages.panitiaEventName')}</th>
                        <th className="py-3">{t('pages.panitiaDate')}</th>
                        <th className="py-3">{t('pages.panitiaQuota')}</th>
                        <th className="py-3">{t('pages.panitiaQrStatus')}</th>
                        <th className="py-3">{t('pages.panitiaAttendance')}</th>
                        <th className="py-3 text-right">{t('pages.panitiaActions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                      {paginatedHistory.map((rec) => (
                        <tr key={rec.id} className="hover:bg-gray-50/50 transition-all">
                          <td className="py-4">
                            <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden border border-gray-200">
                              <img src={rec.img} alt={t('pages.panitiaEventPoster')} className="w-full h-full object-cover" />
                            </div>
                          </td>
                          <td className="py-4">
                            <p className="font-bold text-[#062863] text-xs leading-snug line-clamp-2">{rec.title}</p>
                            <span className="text-[8px] text-gray-400 font-semibold mt-0.5 inline-block">ID: {rec.code}</span>
                          </td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{formatDate(rec.tanggal)}</td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{rec.peserta}</td>
                          <td className="py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                              rec.status === 'AKTIF' 
                                ? 'bg-blue-50 text-blue-700 border-blue-100 animate-pulse' 
                                : 'bg-red-50 text-red-700 border-red-100'
                            }`}>
                              {rec.status === 'AKTIF' ? t('pages.panitiaActive') : t('pages.panitiaInactive')}
                            </span>
                          </td>
                          <td className="py-4">
                            <div className="space-y-1 w-24">
                              <div className="flex justify-between text-[9px] font-bold text-[#062863]">
                                <span>{rec.hadir} / {rec.peserta}</span>
                              </div>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-[#2B6CB0] h-full rounded-full" style={{ width: `${(rec.hadir/rec.peserta)*100}%` }}></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 text-right">
                            <button 
                              onClick={() => setSelectedHistoryId(rec.id)}
                              className="text-[10px] font-extrabold text-[#2B6CB0] hover:underline cursor-pointer"
                            >
                              {t('pages.panitiaViewDetails')}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {paginatedHistory.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-gray-400 italic">
                            {t('pages.panitiaNoQrHistory')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                {historyTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs">
                    <span className="text-[10px] font-bold text-gray-400">
                      {t('pages.panitiaPageOf').replace('{current}', String(historyPage)).replace('{total}', String(historyTotalPages))}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setHistoryPage(prev => Math.max(prev - 1, 1))}
                        disabled={historyPage === 1}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-250 hover:bg-gray-50 text-[10px] font-bold text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        &lt;
                      </button>
                      {Array.from({ length: historyTotalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => setHistoryPage(p)}
                          className={`w-7 h-7 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                            historyPage === p 
                              ? 'bg-[#062863] text-white shadow-sm' 
                              : 'border border-gray-200 hover:bg-gray-50 text-gray-600'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        onClick={() => setHistoryPage(prev => Math.min(prev + 1, historyTotalPages))}
                        disabled={historyPage === historyTotalPages}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-250 hover:bg-gray-50 text-[10px] font-bold text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        &gt;
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* DETAILED ACTIVE QR CONFIGURATION PANEL */}
              {activeHistory && (
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-8">
                <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#062863] shrink-0 text-base">
                    📁
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-[#062863] font-display">{activeHistory.title}</h3>
                    <p className="text-[10px] text-gray-400 font-semibold mt-0.5">{t('pages.panitiaAttendanceMetadata')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs text-gray-600 font-semibold">
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaEventId')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{activeHistory.code}</p>
                  </div>
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaDate')} & {t('pages.panitiaTime')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{formatDate(activeHistory.tanggal)}, {activeHistory.waktu}</p>
                  </div>
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaRegistration')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{activeHistory.peserta} {t('pages.panitiaQrRegistered')}</p>
                  </div>
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaCategory')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{activeHistory.kategori === 'Seminar' ? t('pages.categorySeminar') : activeHistory.kategori === 'Webinar' ? t('pages.categoryWebinar') : activeHistory.kategori === 'Workshop' ? t('pages.categoryWorkshop') : activeHistory.kategori === 'Kuliah Umum' ? t('pages.categoryLecture') : activeHistory.kategori === 'Konferensi' ? t('pages.categoryConference') : activeHistory.kategori}</p>
                  </div>
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaLocation')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{activeHistory.lokasi}</p>
                  </div>
                  <div>
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaAttendance')}</span>
                    <p className="text-[#062863] font-bold mt-0.5">{activeHistory.hadir} {t('pages.panitiaQrAttended')}</p>
                  </div>
                </div>

                {/* QR Display */}
                <div className="flex flex-col items-center justify-center border-t border-b border-gray-150/60 py-8 space-y-6">
                  <div className="w-48 h-48 border border-gray-100 rounded-3xl p-4 flex flex-col items-center justify-center bg-[#FAF8F5] relative shadow-inner">
                    <QrCode className="w-36 h-36 text-[#062863]" />
                  </div>

                  <div className="w-full max-w-sm text-center space-y-4">
                    <div className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest leading-none">{t('pages.panitiaAttendanceLink')}</div>
                    <div className="relative">
                      <input 
                        type="text" 
                        readOnly 
                        value={`uinova.id/absensi/${activeHistory.code}`} 
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl py-2.5 pl-4 pr-12 text-[10px] font-bold text-[#062863] focus:outline-none text-center"
                      />
                      <button 
                        onClick={() => navigator.clipboard.writeText(`uinova.id/absensi/${activeHistory.code}`)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#062863] cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <button 
                        onClick={() => downloadQRCodeImage(activeHistory.title, `https://uinova.id/absensi/${activeHistory.code}`, `QR_${activeHistory.title.replace(/\s+/g, '_')}.png`)}
                        className="py-2.5 border border-gray-200 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> {t('pages.panitiaDownloadQr')}
                      </button>
                      <button className="py-2.5 border border-gray-200 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer">
                        <LinkIcon className="w-3.5 h-3.5" /> {t('pages.panitiaCopyLink')}
                      </button>
                      <button className="py-2.5 border border-gray-200 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer">
                        <Maximize className="w-3.5 h-3.5" /> {t('pages.panitiaZoomQr')}
                      </button>
                      <button className="py-2.5 border border-gray-200 rounded-xl text-[8px] font-extrabold text-gray-500 uppercase hover:bg-gray-50 flex items-center justify-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" /> {t('pages.panitiaEnableQr')}
                      </button>
                      <button className="py-2.5 border border-red-100 rounded-xl text-[8px] font-extrabold text-red-500 uppercase bg-red-50 hover:bg-red-100 flex items-center justify-center gap-1 cursor-pointer">
                        <Slash className="w-3.5 h-3.5" /> {t('pages.panitiaDisableQr')}
                      </button>
                    </div>
                  </div>
                </div>

              </div>
              )}
            </>
          )}

        </main>
      </div>

    </div>
  );
}
