"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  ChevronDown,
  RotateCcw
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { downloadCSV } from '@/lib/exportHelpers';
import { 
  getAllKegiatan, 
  getAllUsers, 
  getAllPendaftaran, 
  getAllAbsensi, 
  recordAbsensi, 
  seedDefaultData, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  type Kegiatan, 
  type UserProfile, 
  type Pendaftaran, 
  type Absensi, 
  KEY_SERTIFIKAT, 
  getPendaftaranByUser
} from '@/lib/dataStore';

interface AttendanceRecord {
  id: string; // pendaftaran id
  user_id: string;
  nama: string;
  nim: string;
  prodi: string;
  waktuScan: string;
  statusKehadiran: 'Hadir' | 'Belum Hadir';
}

export default function DataAbsensi() {
  const { user } = useAuth('panitia');
  const { t } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'Semua' | 'Hadir' | 'Belum Hadir'>('Semua');

  // Category and Event Selectors
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | 'Seminar' | 'Webinar' | 'Workshop' | 'Kuliah Umum'>('Semua');
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  // Database states
  const [kegiatans, setKegiatans] = useState<Kegiatan[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>(() => { try { seedDefaultData(); return getLS('uinova_registered_users', []); } catch { return []; } });
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  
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
    seedDefaultData();
    try {
      const [kList, uList, pList, aList] = await Promise.all([
        getAllKegiatan(),
        Promise.resolve(getAllUsers()),
        Promise.resolve(getAllPendaftaran()),
        Promise.resolve(getAllAbsensi())
      ]);
      const approved = kList.filter(k => k.status === 'approved');
      setKegiatans(approved);
      setUsersList(uList);
      setPendaftarans(pList);
      setAbsensis(aList);

      if (approved.length > 0) {
        setSelectedEventId(approved[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
          }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter activities matching chosen category
  const filteredActivities = kegiatans.filter(
    act => selectedCategory === 'Semua' || act.kategori.toLowerCase() === selectedCategory.toLowerCase()
  );

  // Auto update event selection if current choice is not in filtered list
  useEffect(() => {
    if (filteredActivities.length > 0 && !filteredActivities.some(a => a.id === selectedEventId)) {
      setSelectedEventId(filteredActivities[0].id);
    }
  }, [selectedCategory, selectedEventId, filteredActivities]);

  // Construct attendance records dynamically based on pendaftaran and absensi
  const activeEvent = kegiatans.find(k => k.id === selectedEventId);
  const eventRegistrations = pendaftarans.filter(p => p.kegiatan_id === selectedEventId);

  const activeRecords: AttendanceRecord[] = eventRegistrations.map(p => {
    const student = usersList.find(u => u.id === p.user_id);
    const presence = absensis.find(a => a.kegiatan_id === selectedEventId && a.user_id === p.user_id);
    
    let waktuScan = '--:-- WIB';
    if (presence?.waktu_scan) {
      try {
        const d = new Date(presence.waktu_scan);
        waktuScan = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
      } catch {
        waktuScan = 'Hadir';
      }
    }

    return {
      id: p.id,
      user_id: p.user_id,
      nama: student?.nama || t('pages.panitiaStudentNameFallback'),
      nim: student?.nim || t('pages.panitiaStudentId'),
      prodi: student?.program_studi || t('pages.panitiaStudyProgram'),
      waktuScan,
      statusKehadiran: presence ? 'Hadir' : 'Belum Hadir'
    };
  });

  const handleMarkPresent = async (userId: string) => {
    if (!activeEvent) return;
    const result = await recordAbsensi(selectedEventId, userId, activeEvent.judul);
    if (result.success) {
      // Reload local logs
      const aList = await getAllAbsensi();
      setAbsensis(aList);
    }
  };

  const filtered = activeRecords.filter(r => {
    const matchesSearch = r.nama.toLowerCase().includes(searchQuery.toLowerCase()) || r.nim.includes(searchQuery);
    const matchesStatus = filterMode === 'Semua' || r.statusKehadiran === filterMode;
    return matchesSearch && matchesStatus;
  });

  const currentEventTitle = activeEvent?.judul || '';


  const committeeName = user?.nama || "Raisa Marrie";
  const committeeInfo = "Panitia FST";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="data-absensi" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.panitiaSearchAttendance')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
          
          {/* TITLE & HEADER */}
          <div>
            <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight font-bold">{t('pages.panitiaAttendanceDataTitle')}</h2>
            <p className="text-gray-400 text-xs font-semibold mt-1">{t('pages.panitiaAttendanceDataDescription')}</p>
          </div>

          {/* SELECTION DROPDOWNS */}
          <div className="bg-white rounded-[24px] border border-gray-150 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider font-bold">{t('pages.panitiaEventCategory')}</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-250 bg-white rounded-xl text-xs font-bold text-[#062863] focus:outline-none focus:border-[#062863] cursor-pointer"
              >
                <option value="Semua">{t('pages.panitiaCategoryAll')}</option>
                <option value="Seminar">{t('pages.panitiaCategorySeminar')}</option>
                <option value="Webinar">{t('pages.panitiaCategoryWebinar')}</option>
                <option value="Workshop">{t('pages.panitiaCategoryWorkshop')}</option>
                <option value="Kuliah Umum">{t('pages.panitiaCategoryLecture')}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider font-bold font-bold">{t('pages.panitiaChooseAcademicEvent')}</label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-250 bg-white rounded-xl text-xs font-bold text-[#062863] focus:outline-none focus:border-[#062863] cursor-pointer"
              >
                {filteredActivities.map((act) => (
                  <option key={act.id} value={act.id}>{act.judul}</option>
                ))}
                {filteredActivities.length === 0 && (
                  <option value="">{t('pages.panitiaNoEvents')}</option>
                )}
              </select>
            </div>
          </div>

          {/* STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: activeRecords.length, label: t('pages.panitiaAttendanceRegisteredTotal'), color: 'text-[#062863]', bg: 'bg-[#EEF2FF]' },
              { num: activeRecords.filter(r => r.statusKehadiran === 'Hadir').length, label: t('pages.panitiaPresent'), color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { num: activeRecords.filter(r => r.statusKehadiran === 'Belum Hadir').length, label: t('pages.panitiaNotPresent'), color: 'text-amber-600', bg: 'bg-amber-50' },
              { num: activeRecords.length > 0 ? `${Math.round((activeRecords.filter(r => r.statusKehadiran === 'Hadir').length / activeRecords.length) * 100)}%` : '0%', label: t('pages.panitiaAttendanceRate'), color: 'text-[#062863]', bg: 'bg-indigo-50' }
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

          {/* TABLE LIST CARD */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center justify-between w-full">
                <div className="space-y-1">
                  <h4 className="font-extrabold text-xs text-[#062863] leading-none">{t('pages.panitiaAttendanceForEvent')} {currentEventTitle || t('pages.panitiaNoEventSelected')}</h4>
                  <p className="text-[9px] text-gray-400 font-semibold">{t('pages.panitiaAttendanceTableDescription')}</p>
                </div>
                <button
                  onClick={() => downloadCSV(
                    filtered,
                    ['nama', 'nim', 'prodi', 'waktuScan', 'statusKehadiran'],
                    `Absensi_${currentEventTitle.replace(/\s+/g, '_')}.csv`
                  )}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider flex items-center gap-1 cursor-pointer shadow-sm font-bold"
                >
                  {t('pages.panitiaExportCsv')}
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-gray-400 font-bold">{t('pages.panitiaFilter')}</span>
                {(['Semua', 'Hadir', 'Belum Hadir'] as const).map((pill) => (
                  <button
                    key={pill}
                    onClick={() => setFilterMode(pill)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider transition-all cursor-pointer ${
                      filterMode === pill 
                        ? 'bg-[#062863] text-white' 
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {pill === 'Semua' ? t('pages.panitiaCategoryAll') : pill === 'Hadir' ? t('pages.panitiaPresent') : t('pages.panitiaNotPresent')}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                    <th className="py-3">{t('pages.panitiaName')}</th>
                    <th className="py-3">{t('pages.panitiaStudentId')}</th>
                    <th className="py-3">{t('pages.panitiaStudyProgram')}</th>
                    <th className="py-3">{t('pages.panitiaScanTime')}</th>
                    <th className="py-3">{t('pages.panitiaAttendance')}</th>
                    <th className="py-3 text-right">{t('pages.panitiaActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                  {filtered.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/50 transition-all">
                      <td className="py-4 font-bold text-[#062863]">{row.nama}</td>
                      <td className="py-4 font-semibold text-[10px] text-gray-500">{row.nim}</td>
                      <td className="py-4 font-semibold text-[10px] text-gray-500">{row.prodi}</td>
                      <td className="py-4 font-semibold text-[10px] text-gray-500">{row.waktuScan}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                          row.statusKehadiran === 'Hadir' 
                            ? 'bg-blue-50 text-blue-700 border-blue-100' 
                            : 'bg-red-50 text-red-700 border-red-100'
                        }`}>
                          {row.statusKehadiran === 'Hadir' ? t('pages.panitiaPresent') : t('pages.panitiaNotPresent')}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        {row.statusKehadiran === 'Belum Hadir' ? (
                          <button
                            onClick={() => handleMarkPresent(row.user_id)}
                            className="bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider cursor-pointer font-bold"
                          >
                            {t('pages.panitiaMarkPresent')}
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-400 font-semibold">{t('pages.panitiaPresentRecorded')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-xs text-gray-400 font-semibold italic">
                        {t('pages.panitiaNoAttendance')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-4">
              <span className="text-[9px] text-gray-400 font-bold">{t('pages.panitiaShowingRecords').replace('{count}', String(filtered.length))}</span>
              <div className="flex items-center gap-1.5">
                <button className="w-7 h-7 bg-[#062863] text-white text-[10px] font-extrabold rounded-lg flex items-center justify-center">1</button>
              </div>
            </div>
          </div>

        </main>
      </div>

    </div>
  );
}
