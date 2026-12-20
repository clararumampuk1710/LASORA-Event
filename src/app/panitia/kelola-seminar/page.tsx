"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  Settings, 
  Plus, 
  ArrowLeft, 
  TrendingUp, 
  FileText, 
  CheckCircle, 
  Clock, 
  Calendar,
  AlertCircle,
  X,
  Trash2
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { 
  getAllKegiatan, 
  updateKegiatanStatus, 
  deleteKegiatan, 
  type KegiatanPelaksanaanStatus
} from '@/lib/dataStore';

interface ActivityItem {
  id: string;
  title: string;
  type: string;
  date: string;
  reg: string;
  prodi: string;
  location: string;
  speaker: string;
  desc: string;
  img: string;
  isDraft: boolean;
  status: 'Pendaftaran' | 'Berlangsung' | 'Selesai';
}

export default function KelolaSeminar() {
  const { user } = useAuth('panitia');
  const { t, language } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedProdi, setSelectedProdi] = useState('Semua');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;

  // Selected event for detail modal
  const [selectedEvent, setSelectedEvent] = useState<ActivityItem | null>(null);

  // Database states
  const [activitiesList, setActivitiesList] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  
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

  const loadData = async () => {
    setLoadError('');
    try {
      const all = await getAllKegiatan('own');
      const mapped: ActivityItem[] = all.map(k => {
        let statusText: 'Pendaftaran' | 'Berlangsung' | 'Selesai' = 'Pendaftaran';
        if (k.status_pelaksanaan === 'berlangsung') statusText = 'Berlangsung';
        if (k.status_pelaksanaan === 'selesai') statusText = 'Selesai';

        return {
          id: k.id,
          title: k.judul,
          type: ['Seminar Nasional', 'Seminar Internasional'].includes(k.kategori)
            ? 'Seminar'
            : k.kategori,
          date: k.tanggal ? new Date(k.tanggal).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : t('pages.panitiaTbd'),
          reg: `${k.peserta_terdaftar || 0}/${k.kuota || 100}`,
          prodi: k.program_studi || t('pages.panitiaAllProgramsShort'),
          location: k.lokasi || t('pages.panitiaTbd'),
          speaker: k.narasumber || t('pages.panitiaManageSpeakerInRundown'),
          desc: k.deskripsi || '',
          img: k.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=150&auto=format&fit=crop&q=80',
          isDraft: k.is_draft,
          status: statusText
        };
      });
      setActivitiesList(mapped);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('pages.panitiaEventListLoadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  // Handle status update from modal or table
  const handleUpdateStatus = async (id: string, newStatus: 'Pendaftaran' | 'Berlangsung' | 'Selesai') => {
    const statusMap: Record<'Pendaftaran' | 'Berlangsung' | 'Selesai', KegiatanPelaksanaanStatus> = {
      Pendaftaran: 'pendaftaran',
      Berlangsung: 'berlangsung',
      Selesai: 'selesai',
    };
    try {
      await updateKegiatanStatus(id, statusMap[newStatus]);
      await loadData();
      if (selectedEvent && selectedEvent.id === id) {
        setSelectedEvent(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaManageStatusFailed'));
    }
  };

  const handleDelete = async (id: string) => {
    const confirmDelete = confirm(t('pages.panitiaDeleteEventConfirm'));
    if (confirmDelete) {
      try {
        await deleteKegiatan(id);
        setSelectedEvent(null);
        await loadData();
      } catch (error) {
        alert(error instanceof Error ? error.message : t('pages.panitiaDeleteEventFailed'));
      }
    }
  };

  // Filter Logic
  const filtered = activitiesList.filter(act => {
    const matchesSearch = act.title.toLowerCase().includes(searchQuery.toLowerCase()) || act.speaker.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || act.type === selectedCategory;
    const matchesProdi = selectedProdi === 'Semua' || act.prodi === selectedProdi;
    return matchesSearch && matchesCategory && matchesProdi;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedItems = filtered.slice(indexOfFirstItem, indexOfLastItem);

  // Statistics calculation dynamically based on actual status
  const totalCount = activitiesList.length;
  const activeCount = activitiesList.filter(a => a.status === 'Berlangsung').length;
  const selesaiCount = activitiesList.filter(a => a.status === 'Selesai').length;
  const draftCount = activitiesList.filter(a => a.status === 'Pendaftaran').length;


  const committeeName = user?.nama || "Raisa Marrie";
  const committeeInfo = "Panitia FST";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="kelola" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.panitiaManageSearch')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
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
            <button className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all">
              <Settings className="w-4.5 h-4.5 text-gray-500" />
            </button>

            <div className="flex items-center gap-3 border-l border-gray-150 pl-4">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{committeeName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{t('pages.panitiaCommittee')}</p>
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
          
          {/* TITLE HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight font-bold">{t('pages.panitiaManageEventsTitle')}</h2>
              <p className="text-gray-400 text-xs font-semibold mt-1">{t('pages.panitiaManageEventsDescription')}</p>
            </div>

            {loadError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {loadError}
              </div>
            )}
            
            <Link 
              href="/panitia/tambah-seminar"
              className="inline-flex items-center justify-center gap-1.5 px-4.5 py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-md shrink-0 cursor-pointer font-bold"
            >
              <Plus className="w-4 h-4" /> {t('pages.panitiaCreateEvent')}
            </Link>
          </div>

          {/* STATISTIK RINGKAS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalCount, label: t('pages.panitiaTotalEvents'), color: 'text-[#062863]' },
              { num: draftCount, label: t('pages.panitiaRegistrationStage'), color: 'text-amber-600' },
              { num: activeCount, label: t('pages.panitiaOngoing'), color: 'text-emerald-600' },
              { num: selesaiCount, label: t('pages.panitiaFinished'), color: 'text-blue-600' }
            ].map((box, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm flex flex-col justify-center h-[90px]">
                <span className="text-[8px] font-extrabold text-gray-400 tracking-wider uppercase">{box.label}</span>
                <p className={`text-2xl font-black ${box.color} font-display mt-1`}>{box.num}</p>
              </div>
            ))}
          </div>

          {/* FILTERS CONTAINER */}
          <div className="bg-white rounded-[24px] border border-gray-150 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="space-y-1 w-full sm:max-w-[200px]">
              <label className="text-[8px] font-extrabold text-gray-400 uppercase tracking-wider font-bold">{t('pages.panitiaEventCategory')}</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-250 bg-white rounded-xl text-xs font-bold text-[#062863] focus:outline-none focus:border-[#062863] cursor-pointer"
              >
                <option value="Semua">{t('pages.panitiaCategoryAll')}</option>
                <option value="Seminar">{t('pages.panitiaCategorySeminar')}</option>
                <option value="Webinar">{t('pages.panitiaCategoryWebinar')}</option>
                <option value="Workshop">{t('pages.panitiaCategoryWorkshop')}</option>
                <option value="Konferensi">{t('pages.panitiaCategoryConference')}</option>
              </select>
            </div>

            <div className="space-y-1 w-full sm:max-w-[220px]">
              <label className="text-[8px] font-extrabold text-gray-400 uppercase tracking-wider font-bold">{t('pages.panitiaTargetProgram')}</label>
              <select
                value={selectedProdi}
                onChange={(e) => {
                  setSelectedProdi(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-250 bg-white rounded-xl text-xs font-bold text-[#062863] focus:outline-none focus:border-[#062863] cursor-pointer"
              >
                <option value="Semua">{t('pages.panitiaAllProgramsShort')}</option>
                <option value="Teknik Informatika">Teknik Informatika</option>
                <option value="Sistem Informasi">Sistem Informasi</option>
                <option value="Matematika">Matematika</option>
                <option value="Fisika">Fisika</option>
                <option value="Kimia">Kimia</option>
                <option value="Biologi">Biologi</option>
                <option value="Agribisnis">Agribisnis</option>
                <option value="Teknik Pertambangan">Teknik Pertambangan</option>
              </select>
            </div>
          </div>

          {/* TABLE CONTAINER */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
            
            <div className="flex items-center justify-between border-b border-gray-50 pb-2">
              <h4 className="font-extrabold text-xs text-[#062863] leading-none uppercase">{t('pages.panitiaEventList')}</h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                    <th className="py-3">{t('pages.panitiaEventName')}</th>
                    <th className="py-3 text-center">{t('pages.panitiaRegistered')}</th>
                    <th className="py-3">{t('pages.panitiaCategory')}</th>
                    <th className="py-3">{t('pages.panitiaStudyProgram')}</th>
                    <th className="py-3">{t('pages.panitiaDate')}</th>
                    <th className="py-3 text-center">{t('pages.panitiaEventStatus')}</th>
                    <th className="py-3 text-right">{t('pages.panitiaActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                  {!loading && paginatedItems.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/50 transition-all">
                      <td className="py-4 font-bold text-[#062863] max-w-xs">{row.title}</td>
                      <td className="py-4 text-center font-bold text-[#062863]">{row.reg}</td>
                      <td className="py-4 text-[10px] text-gray-500 font-bold">{row.type === 'Seminar' ? t('pages.categorySeminar') : row.type === 'Webinar' ? t('pages.categoryWebinar') : row.type === 'Workshop' ? t('pages.categoryWorkshop') : row.type === 'Kuliah Umum' ? t('pages.categoryLecture') : row.type === 'Konferensi' ? t('pages.categoryConference') : row.type}</td>
                      <td className="py-4 text-[10px] text-gray-500 font-bold">{row.prodi}</td>
                      <td className="py-4 text-[10px] text-gray-500 font-semibold">{row.date}</td>
                      <td className="py-4 text-center">
                        {row.isDraft ? (
                          <span className="inline-flex rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[9px] font-black uppercase text-gray-500">
                            {t('common.draft')}
                          </span>
                        ) : <select
                          value={row.status}
                          onChange={(e) => handleUpdateStatus(row.id, e.target.value as ActivityItem['status'])}
                          className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase border cursor-pointer ${
                            row.status === 'Berlangsung'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : row.status === 'Selesai'
                              ? 'bg-blue-50 text-blue-700 border-blue-100'
                              : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}
                        >
                          <option value="Pendaftaran">{t('pages.panitiaRegistrationStatus')}</option>
                          <option value="Berlangsung">{t('pages.panitiaInProgressStatus')}</option>
                          <option value="Selesai">{t('pages.panitiaCompletedStatus')}</option>
                        </select>}
                      </td>
                      <td className="py-4 text-right">
                        <div className="flex justify-end gap-2">
                        <Link
                          href={`/panitia/edit-seminar/${encodeURIComponent(row.id)}`}
                          className="border border-blue-200 hover:bg-blue-50 text-[#062863] font-extrabold px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider"
                        >
                          {t('pages.panitiaEdit')}
                        </Link>
                        <button 
                          onClick={() => setSelectedEvent(row)}
                          className="border border-gray-200 hover:bg-gray-50 text-[#062863] font-extrabold px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider cursor-pointer font-bold"
                        >
                          {t('pages.panitiaViewDetails')}
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-xs text-gray-400 font-bold italic">
                        {t('pages.panitiaNoEventsForFilter')}
                      </td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-xs text-gray-400">
                        {t('pages.panitiaLoadingEventsFromDatabase')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-4">
              <span className="text-[9px] text-gray-400 font-bold">{t('pages.panitiaShowingRange').replace('{from}', String(indexOfFirstItem + 1)).replace('{to}', String(Math.min(indexOfLastItem, filtered.length))).replace('{total}', String(filtered.length))}</span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 border border-gray-200 rounded-lg text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    &lt;
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`w-7 h-7 text-[10px] font-extrabold rounded-lg flex items-center justify-center cursor-pointer ${
                        currentPage === p 
                          ? 'bg-[#062863] text-white shadow-sm' 
                          : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 border border-gray-200 rounded-lg text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    &gt;
                  </button>
                </div>
              )}
            </div>

          </div>

        </main>
      </div>

      {/* LOOK DETAIL MODAL */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-[#001F54]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-lg overflow-hidden border border-gray-100 shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="p-6 bg-[#002D72] text-white flex items-center justify-between">
              <div>
                <span className="px-2 py-0.5 rounded-md bg-white/20 text-[9px] font-black uppercase tracking-wider">{selectedEvent.type}</span>
                <h4 className="font-extrabold text-sm mt-1">{selectedEvent.title}</h4>
              </div>
              <button 
                onClick={() => setSelectedEvent(null)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content area */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs text-gray-600">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaSpeaker')}</p>
                  <p className="font-bold text-[#062863] mt-0.5">{selectedEvent.speaker}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaTargetStudyProgram')}</p>
                  <p className="font-bold text-[#062863] mt-0.5">{selectedEvent.prodi}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaEventDate')}</p>
                  <p className="font-bold text-[#062863] mt-0.5">{selectedEvent.date}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaEventLocation')}</p>
                  <p className="font-bold text-[#062863] mt-0.5">{selectedEvent.location}</p>
                </div>
              </div>

              <div>
                <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaEventDescription')}</p>
                <p className="font-medium text-slate-700 leading-relaxed mt-1">{selectedEvent.desc}</p>
              </div>

              {/* Status Update Options */}
              {!selectedEvent.isDraft && <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl space-y-3">
                <p className="text-[9px] text-gray-400 font-extrabold uppercase">{t('pages.panitiaChangeEventStatus')}</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleUpdateStatus(selectedEvent.id, 'Pendaftaran')}
                    className={`py-2 text-[9px] font-black uppercase rounded-xl transition-all cursor-pointer ${
                      selectedEvent.status === 'Pendaftaran'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'border border-gray-200 hover:bg-gray-100 text-gray-600 bg-white'
                    }`}
                  >
                    {t('pages.panitiaResetRegistration')}
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(selectedEvent.id, 'Berlangsung')}
                    className={`py-2 text-[9px] font-black uppercase rounded-xl transition-all cursor-pointer ${
                      selectedEvent.status === 'Berlangsung'
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'border border-gray-200 hover:bg-gray-100 text-gray-600 bg-white'
                    }`}
                  >
                    {t('pages.panitiaInProgressStatus')}
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(selectedEvent.id, 'Selesai')}
                    className={`py-2 text-[9px] font-black uppercase rounded-xl transition-all cursor-pointer ${
                      selectedEvent.status === 'Selesai'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'border border-gray-200 hover:bg-gray-100 text-gray-600 bg-white'
                    }`}
                  >
                    {t('pages.panitiaCompletedStatus')}
                  </button>
                </div>
              </div>}
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
              <button
                onClick={() => handleDelete(selectedEvent.id)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" /> {t('pages.panitiaDeleteEvent')}
              </button>

              <div className="flex gap-2">
                <Link
                  href={`/panitia/edit-seminar/${encodeURIComponent(selectedEvent.id)}`}
                  className="px-4 py-2 text-xs font-bold text-[#062863] hover:bg-blue-50 rounded-xl"
                >
                  {t('pages.panitiaEditEvent')}
                </Link>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 text-xs font-bold text-gray-500 hover:bg-gray-150 rounded-xl cursor-pointer"
                >
                  {t('pages.panitiaClose')}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
