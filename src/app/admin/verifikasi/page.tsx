"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  Check, 
  X, 
  ChevronDown, 
  Calendar, 
  MapPin, 
  Clock, 
  Users 
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { 
  getAllKegiatan, 
  getAllPendaftaran,
  getAllUsers,
  updateKegiatanStatus, 
  updatePendaftaranStatus,
  type Kegiatan,
  type Pendaftaran,
  type UserProfile,
} from '@/lib/dataStore';

export default function AdminVerifikasi() {
  const { user } = useAuth('admin');
  const { t, language } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const [records, setRecords] = useState<Kegiatan[]>([]);
  const [payments, setPayments] = useState<Pendaftaran[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedId, setSelectedId] = useState(() => records[0]?.id || '');
  const [toast, setToast] = useState('');

  // Filters
  const [selectedProdi, setSelectedProdi] = useState('all');
  const [selectedKategori, setSelectedKategori] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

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

  const loadData = async () => {
    try {
      const [all, allPayments, allUsers] = await Promise.all([
        getAllKegiatan(),
        getAllPendaftaran(),
        getAllUsers(),
      ]);
      setRecords(all);
      setPayments(allPayments);
      setUsers(allUsers);
      if (all.length > 0 && !all.some((item) => item.id === selectedId)) {
        setSelectedId(all[0].id);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('pages.adminActivityLoadFailed'));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const handleUpdate = () => void loadData();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'uinova_kegiatan_updated_at') handleUpdate();
    };
    window.addEventListener('uinova_kegiatan_update', handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('uinova_kegiatan_update', handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleApprove = async (id: string) => {
    const rec = records.find(r => r.id === id);
    try {
      await updateKegiatanStatus(id, 'approved', rec?.dibuat_oleh);
      await loadData();
      showToast(t('pages.adminEventApproved'));
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('pages.adminEventApproveFailed'));
    }
  };

  const handleReject = async (id: string) => {
    const rec = records.find(r => r.id === id);
    try {
      await updateKegiatanStatus(id, 'rejected', rec?.dibuat_oleh);
      await loadData();
      showToast(t('pages.adminEventRejected'));
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('pages.adminEventRejectFailed'));
    }
  };

  const handlePaymentStatus = async (
    id: string,
    status: Pendaftaran['status_pendaftaran'],
  ) => {
    const saved = await updatePendaftaranStatus(id, status);
    if (saved) await loadData();
  };


  const prodisList = [
    'Teknik Informatika',
    'Sistem Informasi',
    'Matematika',
    'Fisika',
    'Biologi',
    'Kimia',
    'Agribisnis',
    'Teknik Pertambangan'
  ];

  const categoriesList = ['Seminar', 'Webinar', 'Workshop', 'Konferensi'];

  // Filtering
  const filteredRecords = records.filter(row => {
    // Status
    if (selectedStatus === 'pending' && (row.status !== 'pending' || row.is_draft)) return false;
    if (selectedStatus === 'approved' && row.status !== 'approved') return false;
    if (selectedStatus === 'rejected' && row.status !== 'rejected') return false;

    // Prodi
    if (selectedProdi !== 'all' && row.program_studi !== selectedProdi) return false;

    // Kategori
    if (selectedKategori !== 'all') {
      const kategori = ['Seminar Nasional', 'Seminar Internasional'].includes(row.kategori)
        ? 'Seminar'
        : row.kategori;
      if (kategori.toLowerCase() !== selectedKategori.toLowerCase()) return false;
    }

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!row.judul.toLowerCase().includes(q)) return false;
    }

    return true;
  });

  const activeRecord = records.find(r => r.id === selectedId) || filteredRecords[0] || records[0];
  const pendingPayments = payments.filter((payment) => payment.status_pendaftaran === 'menunggu_verifikasi');

  const adminName = user?.nama || "Keifer Watson";
  const adminInfo = t('auth.roleAdmin');
  const adminAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";
  const localizeCategory = (category: string) => {
    if (category === 'Seminar' || category.startsWith('Seminar ')) return t('pages.categorySeminar');
    if (category === 'Webinar') return t('pages.categoryWebinar');
    if (category === 'Workshop') return t('pages.categoryWorkshop');
    if (category === 'Kuliah Umum') return t('pages.categoryLecture');
    if (category === 'Konferensi') return t('pages.categoryConference');
    return category;
  };
  const formatEventDate = (date: string) => {
    if (!date) return t('pages.panitiaTbd');
    const parsedDate = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date);
    return Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <AdminSidebar activeTab="verifikasi" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('pages.adminSearchEvents')}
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
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden">
            <div className="space-y-1 z-10 relative">
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('pages.adminVerificationsTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-1">
                {t('pages.adminVerificationDescription')}
              </p>
            </div>
          </div>

          {/* STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: records.filter(r => r.status === 'pending').length.toString(), label: t('pages.adminVerificationPending'), color: 'text-amber-600', bg: 'bg-amber-50' },
              { num: records.filter(r => r.status === 'approved').length.toString(), label: t('common.approved'), color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { num: records.filter(r => r.status === 'rejected').length.toString(), label: t('common.rejected'), color: 'text-red-600', bg: 'bg-red-50' },
              { num: records.length.toString(), label: t('pages.adminTotalSubmissions'), color: 'text-[#062863]', bg: 'bg-indigo-50' }
            ].map((stat, idx) => (
              <div 
                key={idx} 
                className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm hover:shadow-md transition-all h-[95px] flex flex-col justify-center"
              >
                <p className="text-[8px] font-extrabold text-gray-400 tracking-wider leading-none uppercase">{stat.label}</p>
                <p className={`text-2xl font-black ${stat.color} font-display mt-2`}>{stat.num}</p>
              </div>
            ))}
          </div>

          {/* PAYMENT VERIFICATION */}
          {pendingPayments.length > 0 && (
            <div className="rounded-[32px] border border-amber-100 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-black text-[#062863]">{t('pages.adminPaymentVerification')}</h2>
              <p className="mt-1 text-[10px] text-gray-400">
                {t('pages.adminPaymentVerificationDescription')}
              </p>
              <div className="mt-5 space-y-3">
                {pendingPayments.map((payment) => {
                  const activity = records.find((item) => item.id === payment.kegiatan_id);
                  const participant = users.find((item) => item.id === payment.user_id);
                  return (
                    <div key={payment.id} className="flex flex-col gap-3 rounded-2xl border border-gray-100 p-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#062863]">{participant?.nama || payment.user_id}</p>
                        <p className="text-[10px] text-gray-400">{activity?.judul || payment.kegiatan_id}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => void handlePaymentStatus(payment.id, 'diterima')}
                          className="rounded-xl bg-emerald-50 px-4 py-2 text-[10px] font-bold text-emerald-700"
                        >
                          {t('notifications.approve')}
                        </button>
                        <button
                          onClick={() => void handlePaymentStatus(payment.id, 'ditolak')}
                          className="rounded-xl bg-red-50 px-4 py-2 text-[10px] font-bold text-red-700"
                        >
                          {t('notifications.reject')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* FILTER ROW */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">{t('common.status')}</label>
                <select 
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="pending">{t('pages.adminVerificationPending')}</option>
                  <option value="approved">{t('common.approved')}</option>
                  <option value="rejected">{t('common.rejected')}</option>
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">{t('common.studyProgram')}</label>
                <select 
                  value={selectedProdi}
                  onChange={(e) => setSelectedProdi(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="all">{t('pages.adminAllStudyPrograms')}</option>
                  {prodisList.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">{t('common.category')}</label>
                <select 
                  value={selectedKategori}
                  onChange={(e) => setSelectedKategori(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="all">{t('landing.allCategories')}</option>
                  {categoriesList.map(name => (
                    <option key={name} value={name}>{localizeCategory(name)}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <button 
                onClick={loadData}
                className="w-full py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all shadow-md cursor-pointer tracking-wider font-bold"
              >
                {t('pages.adminRefreshData')}
              </button>
            </div>
          </div>

          {/* TWO COLUMNS: TABLE & DETAILED VIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* LEFT TABLE LIST */}
            <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                      <th className="py-3">{t('pages.adminEventName')}</th>
                      <th className="py-3">{t('pages.adminStudyProgramShort')}</th>
                      <th className="py-3">{t('common.category')}</th>
                      <th className="py-3">{t('common.date')}</th>
                      <th className="py-3">{t('common.status')}</th>
                      <th className="py-3 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                    {filteredRecords.length === 0 ? (
                      <tr><td colSpan={6} className="py-8 text-center text-xs text-gray-400 italic">{t('pages.adminNoEventsMatchFilters')}</td></tr>
                    ) : filteredRecords.map((row) => (
                      <tr 
                        key={row.id} 
                        className={`hover:bg-gray-50/50 transition-all cursor-pointer ${selectedId === row.id ? 'bg-blue-50/30' : ''}`} 
                        onClick={() => setSelectedId(row.id)}
                      >
                        <td className="py-4 font-bold text-[#062863] max-w-[200px] truncate">{row.judul}</td>
                        <td className="py-4 font-semibold text-[10px] text-gray-500">{row.program_studi}</td>
                        <td className="py-4 font-semibold text-[10px] text-gray-500">{localizeCategory(row.kategori)}</td>
                        <td className="py-4 font-semibold text-[10px] text-gray-500">{formatEventDate(row.tanggal)}</td>
                        <td className="py-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                            row.status === 'pending' 
                              ? 'bg-amber-50 text-amber-700 border-amber-100' 
                              : row.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-red-50 text-red-700 border-red-100'
                          }`}>
                            {row.status === 'pending' ? t('common.pending') : row.status === 'approved' ? t('common.approved') : t('common.rejected')}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSelectedId(row.id); }}
                            className="text-[10px] font-extrabold text-[#2B6CB0] hover:underline cursor-pointer"
                          >
                            {t('common.detail')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RIGHT SIDE PANEL: DETAILED VIEW PREVIEW */}
            <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm flex flex-col justify-between min-h-[460px]">
              {activeRecord ? (
                <div>
                  <div className="relative h-40 bg-slate-100">
                    <img 
                      src={activeRecord.image_url || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80"}
                      alt={activeRecord.judul} 
                      className="w-full h-full object-cover"
                    />
                    <span className={`absolute top-3 left-3 text-[8px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                      activeRecord.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                      activeRecord.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                      'bg-red-50 text-red-700 border-red-100'
                    }`}>
                      {activeRecord.status === 'pending' ? t('common.pending') : activeRecord.status === 'approved' ? t('common.approved') : t('common.rejected')}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <h4 className="font-extrabold text-sm text-[#062863] leading-snug">{activeRecord.judul}</h4>
                    
                    <div className="space-y-2">
                      <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.adminEventDescription')}</span>
                      <p className="text-[10px] text-gray-500 font-medium leading-relaxed">{activeRecord.deskripsi || t('pages.adminNoDescription')}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-600 border-t border-gray-100 pt-4">
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><Calendar className="w-3 h-3" /> {t('common.date')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{formatEventDate(activeRecord.tanggal)}</p>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><Clock className="w-3 h-3" /> {t('common.time')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeRecord.jam || t('pages.panitiaTbd')}</p>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><MapPin className="w-3 h-3" /> {t('common.location')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeRecord.lokasi || t('pages.panitiaTbd')}</p>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><Users className="w-3 h-3" /> {t('common.quota')}</span>
                        <p className="text-[#062863] font-bold mt-0.5">{activeRecord.kuota} {t('pages.adminPeople')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full p-8 text-gray-400 text-xs">{t('pages.adminChooseEventForDetails')}</div>
              )}

              {activeRecord && activeRecord.status === 'pending' && (
                <div className="p-6 border-t border-gray-100 grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => handleApprove(activeRecord.id)}
                    className="py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 font-bold"
                  >
                    {t('notifications.approve')}
                  </button>
                  <button 
                    onClick={() => handleReject(activeRecord.id)}
                    className="py-2.5 border border-red-200 text-red-500 hover:bg-red-50 font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 font-bold"
                  >
                    {t('notifications.reject')}
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* TOAST NOTIFICATION */}
          {toast && (
            <div className="fixed bottom-6 right-6 bg-[#062863] text-white text-xs px-6 py-3.5 rounded-2xl shadow-xl font-bold z-50 animate-pulse">
              {toast}
            </div>
          )}

        </main>
      </div>

    </div>
  );
}
