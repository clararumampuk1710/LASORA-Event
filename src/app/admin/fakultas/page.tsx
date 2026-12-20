"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  Plus, 
  ChevronDown, 
  Calendar, 
  MapPin, 
  Users,
  BookOpen,
  Monitor,
  Video
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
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

export default function AdminFakultas() {
  const { user } = useAuth('admin');
  const { t } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'Informasi' | 'Peserta' | 'Absensi' | 'Sertifikat'>('Informasi');

  // Database states
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>(() => { try { seedDefaultData(); return getLS('uinova_registered_users', []); } catch { return []; } });
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => { try { seedDefaultData(); return getLS(KEY_SERTIFIKAT, []); } catch { return []; } });
  
  // Filters
  const [selectedProdi, setSelectedProdi] = useState('all');
  const [selectedKategori, setSelectedKategori] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  useEffect(() => {
    async function loadData() {
      seedDefaultData();
      try {
        const [kList, uList, pList, aList, sList] = await Promise.all([
          getAllKegiatan(),
          Promise.resolve(getAllUsers()),
          Promise.resolve(getAllPendaftaran()),
          Promise.resolve(getAllAbsensi()),
          Promise.resolve(getAllSertifikatList())
        ]);
        setKegiatans(kList);
        setUsersList(uList);
        setPendaftarans(pList);
        setAbsensis(aList);
        setSertifikats(sList);

        if (kList.length > 0) {
          setSelectedId(kList[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
              }
    }
    loadData();
  }, []);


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

  const categoriesList = ['Seminar', 'Webinar', 'Workshop', 'Kuliah Umum'];

  // Filtering logic
  const filteredKegiatans = kegiatans.filter(k => {
    if (selectedProdi !== 'all' && k.program_studi !== selectedProdi) return false;
    if (selectedKategori !== 'all' && k.kategori.toLowerCase() !== selectedKategori.toLowerCase()) return false;
    if (selectedStatus !== 'all') {
      if (selectedStatus === 'approved' && k.status !== 'approved') return false;
      if (selectedStatus === 'pending' && k.status !== 'pending') return false;
      if (selectedStatus === 'completed' && k.status === 'pending') return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const titleMatch = k.judul.toLowerCase().includes(q);
      const speakerMatch = k.narasumber ? k.narasumber.toLowerCase().includes(q) : false;
      if (!titleMatch && !speakerMatch) return false;
    }
    return true;
  });

  const activeEvent = kegiatans.find(k => k.id === selectedId) || kegiatans[0];

  // Helper stats
  const registeredCount = pendaftarans.filter(p => p.kegiatan_id === activeEvent?.id).length;
  const attendedCount = absensis.filter(a => a.kegiatan_id === activeEvent?.id).length;
  const certifiedCount = sertifikats.filter(s => s.kegiatan_id === activeEvent?.id).length;

  // Lists for Sub-tabs
  const eventRegistrations = pendaftarans.filter(p => p.kegiatan_id === activeEvent?.id);
  const eventAttendees = absensis.filter(a => a.kegiatan_id === activeEvent?.id);
  const eventCertificates = sertifikats.filter(s => s.kegiatan_id === activeEvent?.id);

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
  const subTabLabels: Record<typeof activeSubTab, string> = {
    Informasi: t('pages.adminInformation'),
    Peserta: t('common.participants'),
    Absensi: t('pages.adminAttendance'),
    Sertifikat: t('pages.adminCertificates'),
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <AdminSidebar activeTab="fakultas" />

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
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('pages.adminFacultyEventsTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                {t('pages.adminFacultyEventsDescription')}
              </p>
            </div>
          </div>

          {/* STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: kegiatans.length, label: t('pages.adminTotalEvents').toUpperCase(), icon: <BookOpen className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
              { num: kegiatans.filter(k => k.kategori.toLowerCase() === 'seminar').length, label: t('pages.categorySeminar').toUpperCase(), icon: <Users className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50' },
              { num: kegiatans.filter(k => k.kategori.toLowerCase() === 'workshop').length, label: t('pages.categoryWorkshop').toUpperCase(), icon: <Monitor className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' },
              { num: kegiatans.filter(k => k.kategori.toLowerCase() === 'webinar').length, label: t('pages.categoryWebinar').toUpperCase(), icon: <Video className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' }
            ].map((stat, idx) => (
              <div 
                key={idx} 
                className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm hover:shadow-md transition-all h-[90px] flex items-center justify-between"
              >
                <div>
                  <p className="text-[8px] font-extrabold text-gray-400 tracking-wider leading-none uppercase">{stat.label}</p>
                  <p className="text-xl font-black text-[#062863] font-display mt-2">{stat.num}</p>
                </div>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.bg} shrink-0`}>
                  {stat.icon}
                </div>
              </div>
            ))}
          </div>

          {/* FILTER CONTROLS ROW */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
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
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">{t('pages.adminEventCategory')}</label>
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

              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">{t('pages.adminVerificationStatus')}</label>
                <select 
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="all">{t('pages.adminAllStatuses')}</option>
                  <option value="approved">{t('common.approved')}</option>
                  <option value="pending">{t('pages.adminVerificationPending')}</option>
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <button 
                onClick={() => router.push('/panitia/tambah-seminar')}
                className="w-full py-2.5 bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5 font-bold"
              >
                <Plus className="w-4 h-4" /> {t('pages.adminAddEvent')}
              </button>
            </div>
          </div>

          {/* TWO COLUMNS: TABLE LIST & DETAIL CONFIG */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* LEFT 2 COLUMNS: ACTIVITIES TABLE */}
            <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">{t('pages.adminEventList')}</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                      <th className="py-3">{t('pages.adminEventName')}</th>
                      <th className="py-3">{t('common.category')}</th>
                      <th className="py-3">{t('pages.adminStudyProgramShort')}</th>
                      <th className="py-3">{t('common.status')}</th>
                      <th className="py-3 text-right">{t('common.participants')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                    {filteredKegiatans.map((row) => {
                      const regs = pendaftarans.filter(p => p.kegiatan_id === row.id).length;
                      return (
                        <tr 
                          key={row.id} 
                          onClick={() => setSelectedId(row.id)}
                          className={`hover:bg-gray-50/50 transition-all cursor-pointer ${
                            selectedId === row.id ? 'bg-slate-50/70 border-l-4 border-l-[#2B6CB0]' : ''
                          }`}
                        >
                          <td className="py-4 pl-2">
                            <p className="font-bold text-[#062863] text-xs leading-tight line-clamp-1">{row.judul}</p>
                            <span className="text-[8px] text-gray-400 font-semibold leading-none mt-1 inline-block">{row.narasumber || t('pages.adminSpeaker')}</span>
                          </td>
                          <td className="py-4">
                            <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-blue-50 text-blue-700 border border-blue-100">
                              {localizeCategory(row.kategori)}
                            </span>
                          </td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{row.program_studi}</td>
                          <td className="py-4 font-bold text-[#062863]">
                            <span className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${
                                row.status === 'approved' ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}></span>
                              {row.status === 'approved' ? t('common.approved') : t('common.pending')}
                            </span>
                          </td>
                          <td className="py-4 text-right font-bold text-[#062863]">{regs}/{row.kuota}</td>
                        </tr>
                      );
                    })}
                    {filteredKegiatans.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-xs text-gray-400 italic">{t('pages.adminNoEventsFound')}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RIGHT COLUMN: EVENT CONFIG PREVIEW */}
            <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm flex flex-col justify-between min-h-[460px]">
              {activeEvent ? (
                <div>
                  <div className="relative h-40 bg-slate-100">
                    <img 
                      src={activeEvent.image_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80"} 
                      alt={t('pages.adminEventBanner')}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 bg-[#EEF2FF] text-[#062863] text-[8px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-[#062863]/10">
                      {activeEvent.status === 'approved' ? t('common.approved') : t('common.pending')}
                    </span>
                  </div>

                  {/* Sub Tab Switcher */}
                  <div className="flex items-center border-b border-gray-100 px-4 pt-2 gap-4">
                    {(['Informasi', 'Peserta', 'Absensi', 'Sertifikat'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveSubTab(tab)}
                        className={`pb-2 text-[10px] font-bold relative transition-all cursor-pointer ${
                          activeSubTab === tab ? 'text-[#062863]' : 'text-gray-400 hover:text-[#062863]'
                        }`}
                      >
                        {subTabLabels[tab]}
                        {activeSubTab === tab && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#062863]"></span>}
                      </button>
                    ))}
                  </div>

                  <div className="p-6 space-y-4">
                    {activeSubTab === 'Informasi' && (
                      <>
                        <div className="space-y-1">
                          <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.adminParticipantCapacity')}</span>
                          <div className="flex items-center justify-between text-[9px] font-bold text-[#062863] pb-1">
                            <span>{registeredCount} / {activeEvent.kuota}</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-[#2B6CB0] h-full rounded-full" style={{ width: `${Math.min((registeredCount/activeEvent.kuota)*100, 100)}%` }}></div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div className="bg-slate-50/50 p-3.5 border border-gray-100 rounded-2xl">
                            <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.adminAttendanceRecorded')}</span>
                            <p className="text-sm font-black text-[#062863] mt-1">{attendedCount} {t('pages.adminPeople')}</p>
                          </div>
                          <div className="bg-slate-50/50 p-3.5 border border-gray-100 rounded-2xl">
                            <span className="text-[8px] text-gray-400 font-extrabold uppercase">{t('pages.adminCertificatesSent')}</span>
                            <p className="text-sm font-black text-[#062863] mt-1">{certifiedCount} {t('pages.adminPeople')}</p>
                          </div>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-gray-100 text-xs font-semibold text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                            <span>{activeEvent.tanggal || t('pages.panitiaTbd')} • {activeEvent.jam || t('pages.panitiaTbd')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                            <span>{activeEvent.lokasi || t('pages.panitiaTbd')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-gray-400 shrink-0" />
                            <span>{activeEvent.narasumber || t('pages.panitiaTbd')}</span>
                          </div>
                        </div>
                      </>
                    )}

                    {activeSubTab === 'Peserta' && (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {eventRegistrations.map((p, index) => {
                          const student = usersList.find(u => u.id === p.user_id);
                          return (
                            <div key={index} className="flex items-center justify-between p-2 border border-gray-50 rounded-xl bg-gray-50/40">
                              <div>
                                <p className="text-[10px] font-bold text-[#062863]">{student?.nama || t('pages.adminStudentName')}</p>
                                <p className="text-[8px] text-gray-400 font-semibold">{student?.nim || t('pages.adminStudentId')}</p>
                              </div>
                              <span className="text-[8px] text-gray-500 font-bold">{student?.program_studi || t('pages.adminStudyProgramShort')}</span>
                            </div>
                          );
                        })}
                        {eventRegistrations.length === 0 && (
                          <p className="text-xs text-gray-400 italic text-center py-4">{t('pages.adminNoRegisteredParticipants')}</p>
                        )}
                      </div>
                    )}

                    {activeSubTab === 'Absensi' && (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {eventAttendees.map((a, index) => {
                          const student = usersList.find(u => u.id === a.user_id);
                          return (
                            <div key={index} className="flex items-center justify-between p-2 border border-gray-50 rounded-xl bg-green-50/20">
                              <div>
                                <p className="text-[10px] font-bold text-[#062863]">{student?.nama || t('pages.adminStudentName')}</p>
                                <p className="text-[8px] text-gray-400 font-semibold">{student?.nim || t('pages.adminStudentId')}</p>
                              </div>
                              <span className="text-[8px] text-emerald-600 font-bold">{t('pages.adminAttended')} ✅</span>
                            </div>
                          );
                        })}
                        {eventAttendees.length === 0 && (
                          <p className="text-xs text-gray-400 italic text-center py-4">{t('pages.adminNoAttendance')}</p>
                        )}
                      </div>
                    )}

                    {activeSubTab === 'Sertifikat' && (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {eventCertificates.map((s, index) => {
                          const student = usersList.find(u => u.id === s.user_id);
                          return (
                            <div key={index} className="flex items-center justify-between p-2 border border-gray-50 rounded-xl bg-blue-50/20">
                              <div>
                                <p className="text-[10px] font-bold text-[#062863]">{student?.nama || t('pages.adminStudentName')}</p>
                                <p className="text-[8px] text-gray-400 font-semibold">{t('pages.adminCertificateNumber')}: {s.nomor_sertifikat}</p>
                              </div>
                              <span className="text-[8px] text-blue-600 font-bold">{t('pages.adminSent')} ✉️</span>
                            </div>
                          );
                        })}
                        {eventCertificates.length === 0 && (
                          <p className="text-xs text-gray-400 italic text-center py-4">{t('pages.adminNoCertificates')}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-gray-400 italic">{t('pages.adminChooseEventForDetails')}</div>
              )}
            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
