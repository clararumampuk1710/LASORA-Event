"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  Settings, 
  Download, 
  GraduationCap, 
  Users, 
  TrendingUp, 
  Activity,
  ChevronDown,
  BookOpen
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { downloadCSV } from '@/lib/exportHelpers';
import { 
  getAllUsers, 
  getAllKegiatan, 
  getAllPendaftaran, 
  seedDefaultData, 
  getLS, 
  KEY_PENDAFTARAN, 
  type UserProfile, 
  type Kegiatan, 
  type Pendaftaran, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  updatePendaftaranStatus
} from '@/lib/dataStore';

interface ParticipantRecord {
  id: string;
  nama: string;
  nim: string;
  email: string;
  telp: string;
  prodi: string;
  tanggalReg: string;
  kegiatanJudul: string;
  statusPendaftaran: Pendaftaran['status_pendaftaran'];
}

export default function DataPeserta() {
  const { user } = useAuth('panitia');
  const { t } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Filtering states
  const [selectedKegiatan, setSelectedKegiatan] = useState('all');
  const [selectedProdi, setSelectedProdi] = useState('Semua Prodi');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [currentKegiatan, setCurrentKegiatan] = useState('all');
  const [currentProdi, setCurrentProdi] = useState('Semua Prodi');
  const [currentQuery, setCurrentQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // DB States
  const [usersList, setUsersList] = useState<UserProfile[]>(() => { try { seedDefaultData(); return getLS('uinova_registered_users', []); } catch { return []; } });
  const [kegiatanList, setKegiatanList] = useState<Kegiatan[]>([]);
  const [pendaftaranList, setPendaftaranList] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  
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
      const [u, k, p] = await Promise.all([
        getAllUsers(),
        getAllKegiatan(),
        getAllPendaftaran()
      ]);
      setUsersList(u);
      
      setKegiatanList(k);
      setPendaftaranList(p);
    } catch (e) {
      console.error(e);
    } finally {
          }
  };

  useEffect(() => {
    loadData();
    const intervalId = setInterval(loadData, 15000);
    return () => clearInterval(intervalId);
  }, [user]);

  const handleApplyFilters = () => {
    setCurrentKegiatan(selectedKegiatan);
    setCurrentProdi(selectedProdi);
    setCurrentQuery(searchQuery);
    setCurrentPage(1);
  };

  // Map pendaftaran list to participant records
  const allParticipants: ParticipantRecord[] = pendaftaranList
    .map(p => {
      const matchedUser = usersList.find(u => u.id === p.user_id);
      const matchedKegiatan = kegiatanList.find(k => k.id === p.kegiatan_id);
      
      if (!matchedKegiatan) return null;

      // Format date
      const regDate = p.tanggal_daftar 
        ? new Date(p.tanggal_daftar).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) 
        : 'TBD';

      return {
        id: p.id,
        nama: matchedUser ? matchedUser.nama : 'Fattah Syach',
        nim: matchedUser ? (matchedUser.nim || '-') : '11230001',
        email: matchedUser ? matchedUser.email : 'fattah.syach@uinjkt.ac.id',
        telp: matchedUser ? (matchedUser.no_telepon || '-') : '081234567801',
        prodi: matchedUser ? (matchedUser.program_studi || 'Teknik Informatika') : 'Teknik Informatika',
        tanggalReg: regDate,
        kegiatanJudul: matchedKegiatan.judul,
        statusPendaftaran: p.status_pendaftaran,
      };
    })
    .filter((p): p is ParticipantRecord => p !== null);

  // Filter dynamically based on selections
  const filteredParticipants = allParticipants.filter(p => {
    const matchesSearch = p.nama.toLowerCase().includes(currentQuery.toLowerCase()) || p.nim.includes(currentQuery);
    const matchesProdi = currentProdi === 'Semua Prodi' || p.prodi === currentProdi;
    const matchesKegiatan = currentKegiatan === 'all' || p.kegiatanJudul === kegiatanList.find(k => k.id === currentKegiatan)?.judul;
    
    return matchesSearch && matchesProdi && matchesKegiatan;
  });

  // Pagination calculations
  const totalItems = filteredParticipants.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedParticipants = filteredParticipants.slice(indexOfFirstItem, indexOfLastItem);

  // Calculate dynamic metrics for selected activity
  const activeKegiatan = kegiatanList.find(k => k.id === currentKegiatan);
  const totalKuota = activeKegiatan 
    ? activeKegiatan.kuota 
    : kegiatanList.reduce((sum, k) => sum + (k.kuota || 0), 0);

  const terdaftarCount = activeKegiatan
    ? pendaftaranList.filter(p => p.kegiatan_id === activeKegiatan.id).length
    : filteredParticipants.length;

  const sisaKuota = Math.max(0, totalKuota - terdaftarCount);

  const handlePaymentStatus = async (
    id: string,
    status: Pendaftaran['status_pendaftaran'],
  ) => {
    const saved = await updatePendaftaranStatus(id, status);
    if (saved) await loadData();
  };


  const committeeName = user?.nama || "Raisa Marrie";
  const committeeInfo = "Panitia FST";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="peserta" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-150 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.panitiaParticipantSearch')}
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
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl z-10">
              <h1 className="text-2xl md:text-3xl font-black font-display tracking-tight leading-none font-bold">
                Data Peserta Kegiatan Akademik
              </h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                Pantau jumlah pendaftar kegiatan, cek sisa kuota, dan ekspor daftar pendaftar secara real-time.
              </p>
            </div>
            
            <button 
              onClick={() => downloadCSV(
                filteredParticipants,
                ['nama', 'nim', 'email', 'telp', 'prodi', 'tanggalReg', 'kegiatanJudul'],
                'Daftar_Peserta_Kegiatan.csv'
              )}
              className="bg-[#2B6CB0] hover:bg-[#2B6CB0]/90 text-white font-extrabold px-6 py-3.5 rounded-2xl text-[11px] uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer shrink-0 z-10 font-bold"
            >
              <Download className="w-4 h-4" /> {t('pages.panitiaExportParticipants')}
            </button>
          </div>

          {/* FILTER CONTROLS BOX */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-end">
              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-2 font-bold">{t('pages.panitiaSelectEvent')}</label>
                <div className="relative">
                  <select
                    value={selectedKegiatan}
                    onChange={(e) => setSelectedKegiatan(e.target.value)}
                    className="appearance-none w-full text-xs px-4 py-3.5 border border-gray-255 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer font-bold"
                  >
                    <option value="all">{t('pages.panitiaAllEvents')}</option>
                    {kegiatanList.map(k => (
                      <option key={k.id} value={k.id}>{k.judul}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-2 font-bold">{t('pages.panitiaStudyProgram')}</label>
                <div className="relative">
                  <select
                    value={selectedProdi}
                    onChange={(e) => setSelectedProdi(e.target.value)}
                    className="appearance-none w-full text-xs px-4 py-3.5 border border-gray-255 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                  >
                    <option value="Semua Prodi">{t('pages.panitiaAllProgramsShort')}</option>
                    <option value="Teknik Informatika">Teknik Informatika</option>
                    <option value="Biologi">Biologi</option>
                    <option value="Kimia">Kimia</option>
                    <option value="Agribisnis">Agribisnis</option>
                    <option value="Sistem Informasi">Sistem Informasi</option>
                    <option value="Teknik Pertambangan">Teknik Pertambangan</option>
                    <option value="Matematika">Matematika</option>
                    <option value="Fisika">Fisika</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-2 font-bold">{t('pages.panitiaSearchParticipant')}</label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder={t('pages.panitiaNameOrId')}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full text-xs px-4 py-3.5 border border-gray-255 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                  />
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                </div>
              </div>

              <button
                onClick={handleApplyFilters}
                className="w-full py-3.5 bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer tracking-wider font-bold"
              >
                {t('pages.panitiaApplyFilters')}
              </button>
            </div>
          </div>

          {/* DYNAMIC STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalKuota, label: t('pages.panitiaQuotaCapacity'), icon: <BookOpen className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
              { num: terdaftarCount, label: t('pages.panitiaRegisteredTotal'), icon: <Users className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' },
              { num: sisaKuota, label: t('pages.panitiaQuotaRemaining'), icon: <GraduationCap className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' },
              { num: activeKegiatan ? `${Math.round((terdaftarCount / totalKuota) * 100) || 0}%` : '100%', label: t('pages.panitiaRegistrationPercentage'), icon: <Activity className="w-4 h-4 text-purple-600" />, bg: 'bg-purple-50' }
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
                </div>
              </div>
            ))}
          </div>

          {/* DATA MAHASISWA TABLE WITH BIRDONG HEADER */}
          <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm flex flex-col">
            
            {/* Dark Blue Header Banner */}
            <div className="bg-[#002D72] text-white p-6 md:p-8 flex flex-col justify-center">
              <h3 className="font-extrabold text-lg font-display text-white font-bold">{t('pages.panitiaVerifiedParticipants')}</h3>
              <p className="text-[10px] text-blue-100/90 font-medium mt-1">
                {t('pages.panitiaVerifiedParticipantsDescription').replace('{shown}', String(filteredParticipants.length)).replace('{total}', String(terdaftarCount))}
              </p>
            </div>

            {/* Table Area (White Background) */}
            <div className="p-6 md:p-8 space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[#062863] font-black uppercase tracking-wider text-[9.5px] pb-3">
                      <th className="py-3.5 pl-4 w-16">{t('pages.panitiaNumber')}</th>
                      <th className="py-3.5">{t('pages.panitiaParticipantName')}</th>
                      <th className="py-3.5">{t('pages.panitiaStudentId')}</th>
                      <th className="py-3.5">{t('pages.panitiaStudyProgram')}</th>
                      <th className="py-3.5">{t('pages.panitiaEventName')}</th>
                      <th className="py-3.5">{t('pages.panitiaPaymentStatus')}</th>
                      <th className="py-3 text-right pr-4">{t('pages.panitiaRegistrationTime')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-[#062863] font-semibold">
                    {paginatedParticipants.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-all">
                        <td className="py-5 pl-4 w-16 text-[#062863] font-extrabold">{indexOfFirstItem + idx + 1}</td>
                        <td className="py-5 text-[#062863] font-bold">{row.nama}</td>
                        <td className="py-5 text-[#062863]">{row.nim}</td>
                        <td className="py-5 text-[#062863] font-bold">{row.prodi}</td>
                        <td className="py-5 text-gray-500 font-medium truncate max-w-xs">{row.kegiatanJudul}</td>
                        <td className="py-5">
                          {row.statusPendaftaran === 'menunggu_verifikasi' ? (
                            <div className="flex gap-2">
                              <button
                                onClick={() => void handlePaymentStatus(row.id, 'diterima')}
                                className="rounded-lg bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700"
                              >
                                {t('pages.panitiaAccept')}
                              </button>
                              <button
                                onClick={() => void handlePaymentStatus(row.id, 'ditolak')}
                                className="rounded-lg bg-red-50 px-2 py-1 text-[9px] font-bold text-red-700"
                              >
                                {t('pages.panitiaReject')}
                              </button>
                            </div>
                          ) : (
                            <span className={row.statusPendaftaran === 'diterima' ? 'text-emerald-700' : 'text-red-700'}>
                              {row.statusPendaftaran === 'diterima' ? t('pages.panitiaAccepted') : t('pages.panitiaRejected')}
                            </span>
                          )}
                        </td>
                        <td className="py-5 text-right pr-4 text-[#062863] font-medium">{row.tanggalReg}</td>
                      </tr>
                    ))}
                    {paginatedParticipants.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-16 text-center font-bold text-gray-400 italic">
                          {t('pages.panitiaNoParticipantsForEvent')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="flex items-center justify-between border-t border-gray-100 pt-6">
                <span className="text-[9px] text-gray-400 font-bold">{t('pages.panitiaPageOf').replace('{current}', String(currentPage)).replace('{total}', String(totalPages))}</span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 border border-gray-200 rounded-lg text-gray-400 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-7.5 h-7.5 text-[10px] font-extrabold rounded-lg flex items-center justify-center cursor-pointer transition-all ${
                          currentPage === page 
                            ? 'bg-[#062863] text-white shadow-md' 
                            : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button 
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1.5 border border-gray-200 rounded-lg text-gray-400 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                    >
                      &gt;
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
