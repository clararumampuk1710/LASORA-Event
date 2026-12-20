"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  ChevronDown,
  LayoutGrid,
  List,
  Bell,
  ArrowRight,
  Ban,
  User,
  Calendar,
  Users
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { getAllKegiatan, type Kegiatan } from '@/lib/dataStore';
import { localizeDefaultActivity } from '@/lib/localizeDefaultActivity';

export default function SeminarKatalog() {
  const { user, logout } = useAuth('mahasiswa');
  const { t, language } = useLanguage();
  const { unreadCount } = useNotifications();
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const getFacultyAbbr = (faculty: string) => {
    const mapping: Record<string, string> = {
      'Fakultas Sains dan Teknologi': 'FST',
      'Fakultas Ekonomi dan Bisnis': 'FEB',
      'Fakultas Ushuluddin': 'FU',
      'Fakultas Tarbiyah dan Keguruan': 'FITK',
      'Fakultas Syariah dan Hukum': 'FSH',
      'Fakultas Ilmu Dakwah dan Ilmu Komunikasi': 'FDIK',
      'Fakultas Adab dan Humaniora': 'FAH',
      'Fakultas Ilmu Sosial dan Ilmu Politik': 'FISIP',
      'Fakultas Psikologi': 'FPsi',
      'Fakultas Dirasat Islamiyah': 'FDI',
      'Fakultas Kedokteran': 'FK',
      'Fakultas Ilmu Kesehatan': 'FIKES'
    };
    return mapping[faculty] || faculty;
  };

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

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('Semua');
  const [selectedProdi, setSelectedProdi] = useState('Semua');
  const [selectedType, setSelectedType] = useState('Semua');
  const [selectedDate, setSelectedDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const itemsPerPage = 6;

  const formatToIndoDate = (dateStr: string) => {
    if (!dateStr) return '';
    const standardMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return '';
    const idx = parseInt(month, 10) - 1;
    const monthName = standardMonths[idx] || 'Okt';
    return `${parseInt(day, 10)} ${monthName} ${year}`;
  };
  
  // UI Dropdown Toggles
  const [showFacultyDropdown, setShowFacultyDropdown] = useState(false);
  const [showProdiDropdown, setShowProdiDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);

  const [catalogData, setCatalogData] = useState<Kegiatan[]>([]);
  
  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const all = await getAllKegiatan();
        if (active) {
          setCatalogData(
            all.filter(
              k =>
                k.status === 'approved' &&
                !k.is_draft &&
                (k.fakultas === 'FST' || k.fakultas === 'Fakultas Sains dan Teknologi'),
            ),
          );
        }
      } catch (error) {
        if (active) setCatalogError(error instanceof Error ? error.message : 'Kegiatan gagal dimuat.');
      } finally {
        if (active) setCatalogLoading(false);
      }
    }
    void loadData();
    return () => {
      active = false;
    };
  }, []);




  // Filter Logic
  const localizedCatalog = catalogData.map((item) => localizeDefaultActivity(item, t));
  const filteredCatalog = localizedCatalog.filter((item, index) => {
    const rawItem = catalogData[index];
    const matchesSearch = `${item.judul} ${rawItem.judul} ${item.narasumber}`.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFaculty = selectedFaculty === 'Semua' || item.fakultas === selectedFaculty || selectedFaculty === 'FST';
    const matchesProdi = selectedProdi === 'Semua' || item.program_studi === selectedProdi;
    const matchesType =
      selectedType === 'Semua' ||
      (selectedType === 'Seminar'
        ? rawItem.kategori.startsWith('Seminar')
        : selectedType === 'Konferensi Ilmiah'
          ? rawItem.kategori === 'Konferensi'
          : rawItem.kategori === selectedType);
    const targetDateStr = formatToIndoDate(selectedDate);
    const matchesDate = !selectedDate || item.tanggal.includes(targetDateStr) || item.tanggal.includes(selectedDate);
    return matchesSearch && matchesFaculty && matchesProdi && matchesType && matchesDate;
  });



  const studentName = user?.nama || "Mahasiswa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : t('pages.defaultStudentInfo');
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  // Featured event = first item in catalog, or a default
  const featuredEvent = filteredCatalog[0];
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / itemsPerPage));
  const paginatedCatalog = filteredCatalog.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="katalog" />



      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          {/* Search bar inputs */}
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
                placeholder={t('pages.catalogSearch')}
                className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-sm focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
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
        <main className="p-4 md:p-10 space-y-8">
          
          {/* HEADER SECTION & FILTERS */}
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('pages.catalogExploreTitle')}</h2>
              <p className="text-gray-400 text-sm font-semibold mt-1">{t('pages.catalogExploreDesc')}</p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-4">
              
              {/* Tanggal Filter */}
              <div className="relative flex items-center">
                <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-gray-300 transition-all cursor-pointer h-[38px] relative">
                  <Calendar className="w-3.5 h-3.5 text-[#062863] shrink-0" />
                  <span>{t('pages.dateLabel')}</span>
                  <input 
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-xs text-gray-600 font-bold border-none outline-none cursor-pointer w-28 sm:w-auto"
                  />
                  {selectedDate && (
                    <button 
                      onClick={() => {
                        setSelectedDate('');
                        setCurrentPage(1);
                      }}
                      className="ml-1 text-red-500 hover:text-red-700 font-extrabold text-[10px]"
                      title={t('pages.clearDate')}
                      aria-label={t('pages.clearDate')}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Prodi Filter */}
              <div className="relative">
                <button 
                  onClick={() => {
                    setShowProdiDropdown(!showProdiDropdown);
                    setShowTypeDropdown(false);
                  }}
                  className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-gray-300 transition-all cursor-pointer h-[38px]"
                >
                  <span>{t('pages.programLabel')} {selectedProdi === 'Semua' ? t('common.all') : selectedProdi}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>
                {showProdiDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl z-40 py-2 max-h-60 overflow-y-auto">
                    {['Semua', 'Teknik Informatika', 'Sistem Informasi', 'Matematika', 'Fisika', 'Kimia', 'Biologi', 'Agribisnis', 'Teknik Pertambangan'].map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          setSelectedProdi(p);
                          setShowProdiDropdown(false);
                          setCurrentPage(1);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-600 hover:bg-[#EEF2FF] hover:text-[#062863] font-semibold transition-all cursor-pointer"
                      >
                        {p === 'Semua' ? t('common.all') : p}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Kegiatan Filter */}
              <div className="relative">
                <button 
                  onClick={() => {
                    setShowTypeDropdown(!showTypeDropdown);
                    setShowFacultyDropdown(false);
                    setShowProdiDropdown(false);
                  }}
                  className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-gray-300 transition-all cursor-pointer h-[38px]"
                >
                  <span>{t('pages.eventTypeLabel')} {selectedType === 'Semua' ? t('common.all') : selectedType}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>
                {showTypeDropdown && (
                  <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-100 rounded-2xl shadow-xl z-40 py-2">
                    {['Semua', 'Seminar', 'Webinar', 'Konferensi Ilmiah', 'Workshop'].map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          setSelectedType(type);
                          setShowTypeDropdown(false);
                          setCurrentPage(1);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-600 hover:bg-[#EEF2FF] hover:text-[#062863] font-semibold transition-all cursor-pointer"
                      >
                        {type === 'Semua'
                          ? t('common.all')
                          : type === 'Seminar'
                            ? t('pages.categorySeminar')
                            : type === 'Webinar'
                              ? t('pages.categoryWebinar')
                              : type === 'Workshop'
                                ? t('pages.categoryWorkshop')
                                : t('pages.conference')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* View switches */}
              <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 gap-1">
                <button 
                  onClick={() => setViewMode('grid')}
                  aria-label={t('pages.gridView')}
                  className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-white text-[#062863] shadow-sm' : 'text-gray-400'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  aria-label={t('pages.listView')}
                  className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? 'bg-white text-[#062863] shadow-sm' : 'text-gray-400'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>
          {/* GRID: PORTFOLIO/CARDS */}
          {catalogLoading ? (
            <div className="text-center bg-white p-16 rounded-[24px] border border-gray-150 shadow-sm text-sm text-gray-500">
              {t('pages.loadingCatalog')}
            </div>
          ) : catalogError ? (
            <div className="text-center bg-white p-16 rounded-[24px] border border-red-100 shadow-sm text-sm text-red-600">
              {catalogError}
            </div>
          ) : filteredCatalog.length === 0 || paginatedCatalog.length === 0 ? (
            <div className="text-center bg-white p-16 rounded-[24px] border border-gray-150 shadow-sm space-y-4 w-full flex flex-col justify-center items-center">
              <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center text-[#062863]">
                <Ban className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.noActivities')}</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                {t('pages.noActivitiesDescription')}
              </p>
              <button 
                onClick={() => {
                  setSelectedFaculty('Semua');
                  setSelectedProdi('Semua');
                  setSelectedType('Semua');
                  setSelectedDate('');
                  setCurrentPage(1);
                }}
                className="px-6 py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-md inline-block"
              >
                {t('pages.resetFilters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              
              {/* LOOPING STANDARD CARDS */}
              {paginatedCatalog.map((item) => {
                const isFull = item.peserta_terdaftar >= item.kuota;
                const formattedDate = item.tanggal ? new Date(item.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {day:'numeric',month:'long',year:'numeric'}) : 'TBD';
                
                return (
                  <div 
                    key={item.id} 
                    className={`bg-white rounded-[24px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full ${
                      viewMode === 'list' ? 'md:col-span-3 md:flex-row' : ''
                    }`}
                  >
                    {/* Banner Image */}
                    <div className={`relative bg-slate-100 shrink-0 overflow-hidden ${viewMode === 'list' ? 'w-full md:w-64 h-48 md:h-full' : 'h-48 w-full'}`}>
                      <img 
                        src={item.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80'} 
                        alt={item.judul} 
                        className="w-full h-full object-cover"
                      />
                      {/* Badges top-left */}
                      <div className="absolute top-4 left-4 flex gap-2">
                        <span className="bg-white/95 backdrop-blur-sm text-[#062863] text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm uppercase tracking-wide">
                          {item.kategori}
                        </span>
                        <span className="bg-[#062863]/90 backdrop-blur-sm text-white text-[9px] font-extrabold px-3 py-1.5 rounded-full shadow-sm uppercase tracking-wide">
                          {item.fakultas} • {item.program_studi}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-6 flex flex-col flex-1 justify-between gap-5">
                      <div className="space-y-3">
                        <h3 className="font-extrabold text-[#062863] text-sm leading-snug line-clamp-2">
                          {item.judul}
                        </h3>
                        <p className="text-gray-400 text-[10px] font-semibold flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span>{item.narasumber}</span>
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between text-[10px] font-bold text-gray-400 border-t border-gray-50 pt-4">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            {formattedDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#062863] shrink-0" />
                            {isFull ? t('pages.fullyBooked') : `${item.peserta_terdaftar}/${item.kuota} ${t('common.participants')}`}
                          </span>
                        </div>

                        {isFull ? (
                          <div className="w-full bg-gray-100 text-gray-400 font-extrabold py-3 rounded-xl text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5 border border-gray-200">
                            <span>{t('pages.registrationClosed')}</span>
                            <Ban className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <button 
                            onClick={() => router.push(`/mahasiswa/detail-seminar/${item.id}`)}
                            className="w-full bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold py-3 rounded-xl text-[11px] tracking-wider uppercase transition-all shadow-md shadow-[#062863]/10 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>{t('pages.details')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* FEATURED / SPECIAL CARD (UNGGULAN BULAN INI) */}
              {currentPage === 1 && featuredEvent && <div 
                className={`bg-gradient-to-br from-[#062863] to-[#1B2D5B] text-white rounded-[24px] overflow-hidden shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[380px] p-8 relative ${
                  viewMode === 'list' ? 'md:col-span-3' : 'lg:col-span-2'
                }`}
              >
                {/* Background patterns */}
                <div className="absolute right-0 bottom-0 w-85 h-85 rounded-full bg-white/5 blur-3xl pointer-events-none z-0"></div>

                <div className="relative z-10 space-y-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#9A7828] text-white text-[9px] font-extrabold px-3 py-1 shadow-sm uppercase tracking-wider">
                    ★ {t('pages.featuredThisMonth')}
                  </span>
                  <h3 className="font-extrabold text-white text-xl leading-snug tracking-tight font-display max-w-lg">
                    {featuredEvent.judul}
                  </h3>
                  <p className="text-white/70 text-xs leading-relaxed max-w-md">
                    {featuredEvent.deskripsi}
                  </p>
                </div>

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-t border-white/10 pt-6 mt-8">
                  {/* Registered user avatars */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-[#062863] bg-white text-[#062863] font-bold text-[9px] flex items-center justify-center">
                      {featuredEvent.peserta_terdaftar}
                    </div>
                    <span className="text-[10px] text-white/60 font-semibold">{t('pages.alreadyRegistered')}</span>
                  </div>

                  <button 
                    onClick={() => router.push(`/mahasiswa/detail-seminar/${featuredEvent.id}`)}
                    className="bg-white hover:bg-gray-100 text-[#062863] font-extrabold px-6 py-3.5 rounded-2xl text-[11px] tracking-wider uppercase transition-all shadow-md cursor-pointer shrink-0"
                  >
                    {t('pages.registerNow')}
                  </button>
                </div>
              </div>}

            </div>
          )}

          {/* PAGINATION BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100 text-xs font-semibold text-gray-500 bg-white p-5 rounded-3xl shadow-sm">
            <p className="text-[11px] text-gray-400">
              {filteredCatalog.length === 0
                ? t('pages.noActivitiesAvailable')
                : `${t('pages.showingActivities')} ${(currentPage - 1) * itemsPerPage + 1}-${Math.min(currentPage * itemsPerPage, filteredCatalog.length)} ${t('pages.of')} ${filteredCatalog.length} ${t('pages.availableActivities')}`}
            </p>
            <div className="flex items-center gap-2">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-4 py-2 border border-gray-250 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all cursor-pointer disabled:cursor-not-allowed text-[11px]"
              >
                {t('pages.previous')}
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-[11px] transition-all cursor-pointer ${
                    currentPage === page 
                      ? 'bg-[#062863] text-white shadow-sm' 
                      : 'hover:bg-gray-50 text-gray-500'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="px-4 py-2 border border-gray-250 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all cursor-pointer disabled:cursor-not-allowed text-[11px]"
              >
                {t('pages.next')}
              </button>
            </div>
          </div>

        </main>
      </div>

    </div>
  );
}