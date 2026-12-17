"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell,
  Edit2,
  Users,
  Award,
  Calendar,
  X,
  Camera,
  LogOut
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { getPendaftaranByUser, getAllSertifikatList } from '@/lib/dataStore';

const FAKULTAS_LIST = [
  "Fakultas Sains dan Teknologi",
  "Fakultas Ekonomi dan Bisnis",
  "Fakultas Psikologi",
  "Fakultas Kedokteran",
  "Fakultas Ilmu Tarbiyah dan Keguruan (FITK)",
  "Fakultas Adab dan Humaniora",
  "Fakultas Ushuluddin",
  "Fakultas Syariah dan Hukum",
  "Fakultas Ilmu Dakwah dan Ilmu Komunikasi",
  "Fakultas Dirasat Islamiyah",
  "Fakultas Ilmu Kesehatan",
  "Fakultas Ilmu Sosial dan Ilmu Politik"
];

const PRODI_BY_FAKULTAS: Record<string, string[]> = {
  "Fakultas Sains dan Teknologi": [
    "Teknik Informatika",
    "Sistem Informasi",
    "Matematika",
    "Fisika",
    "Kimia",
    "Biologi",
    "Agribisnis",
    "Teknik Pertambangan"
  ],
  "Fakultas Ekonomi dan Bisnis": [
    "Manajemen",
    "Akuntansi",
    "Ekonomi Pembangunan",
    "Perbankan Syariah"
  ],
  "Fakultas Psikologi": ["Psikologi"],
  "Fakultas Kedokteran": ["Pendidikan Dokter"],
  "Fakultas Ilmu Tarbiyah dan Keguruan (FITK)": [
    "Manajemen Pendidikan",
    "Pendidikan Agama Islam",
    "Pendidikan Bahasa Arab",
    "Pendidikan Guru Madrasah Ibtidaiyah (PGMI)",
    "Pendidikan Islam Anak Usia Dini (PIAUD)",
    "Pendidikan Matematika",
    "Tadris Bahasa Indonesia",
    "Tadris Bahasa Inggris",
    "Pendidikan IPS",
    "Pendidikan Biologi",
    "Pendidikan Kimia",
    "Pendidikan Fisika"
  ],
  "Fakultas Adab dan Humaniora": [
    "Bahasa dan Sastra Arab",
    "Sejarah Peradaban Islam",
    "Tarjamah",
    "Sastra Inggris",
    "Ilmu Perpustakaan"
  ],
  "Fakultas Ushuluddin": [
    "Studi Agama-Agama",
    "Aqidah dan Filsafat Islam",
    "Ilmu Al-Qur'an dan Tafsir",
    "Ilmu Hadis",
    "Tasawuf dan Psikoterapi"
  ],
  "Fakultas Syariah dan Hukum": [
    "Perbandingan Mazhab",
    "Hukum Keluarga",
    "Hukum Ekonomi Syariah",
    "Hukum Tata Negara",
    "Hukum Pidana Islam",
    "Ilmu Hukum"
  ],
  "Fakultas Ilmu Dakwah dan Ilmu Komunikasi": [
    "Komunikasi dan Penyiaran Islam",
    "Jurnalistik",
    "Bimbingan dan Penyuluhan Islam",
    "Manajemen Dakwah",
    "Pengembangan Masyarakat Islam",
    "Kesejahteraan Sosial"
  ],
  "Fakultas Dirasat Islamiyah": ["Dirasat Islamiyah"],
  "Fakultas Ilmu Kesehatan": [
    "Kesehatan Masyarakat",
    "Farmasi",
    "Ilmu Keperawatan"
  ],
  "Fakultas Ilmu Sosial dan Ilmu Politik": [
    "Sosiologi",
    "Ilmu Politik",
    "Hubungan Internasional"
  ]
};

export default function ProfilSaya() {
  const { user, logout } = useAuth('mahasiswa');
  const { t } = useLanguage();
  const router = useRouter();
  const { unreadCount } = useNotifications();
  
  // Layout Collapse State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Modal states
  const [showZoomModal, setShowZoomModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form states
  const [editNama, setEditNama] = useState('');
  const [editNim, setEditNim] = useState('');
  const [editFakultas, setEditFakultas] = useState('');
  const [editProdi, setEditProdi] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [resendKey, setResendKey] = useState('');

  // Activity summary stats count
  const [registeredCount, setRegisteredCount] = useState(0);
  const [sertifikatCount, setSertifikatCount] = useState(0);
  const [upcomingCount, setUpcomingCount] = useState(0);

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

  // Sync profile edits with session states
  useEffect(() => {
    if (user) {
      setEditNama(user.nama || '');
      setEditNim(user.nim || '12409011050121');
      setEditFakultas(user.fakultas || 'Fakultas Sains dan Teknologi');
      setEditProdi(user.program_studi || 'Teknik Informatika');
      setEditEmail(user.email || 'sofwa.nisa@mhs.uinjkt.ac.id');
      setEditPhone(user.no_telepon || '+62 812 3456 7890');
      setEditAvatar(user.avatar_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80');

      // Fetch actual registered events & certificates count dynamically
      const regs = getPendaftaranByUser(user.id);
      setRegisteredCount(regs.length);
      setUpcomingCount(regs.length);

      getAllSertifikatList().then(sList => {
        const userSerts = sList.filter(s => s.user_id === user.id);
        setSertifikatCount(userSerts.length);
      }).catch(() => setSertifikatCount(0));

      // Load Resend API key
      const key = localStorage.getItem('uinova_resend_api_key') || '';
      setResendKey(key);
    }
  }, [user]);


  const studentName = user?.nama || "Sofwatunnisa";
  const studentNim = user?.nim || "12409011050121";
  const studentFaculty = user?.fakultas || "Sains dan Teknologi";
  const studentProdi = user?.program_studi || "Teknik Informatika";
  const studentEmail = user?.email || "sofwa.nisa@mhs.uinjkt.ac.id";
  const studentPhone = user?.no_telepon || "+62 812 3456 7890";
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFakultasChange = (newFakultas: string) => {
    setEditFakultas(newFakultas);
    const prodis = PRODI_BY_FAKULTAS[newFakultas] || [];
    if (prodis.length > 0) {
      setEditProdi(prodis[0]);
    } else {
      setEditProdi('');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    setTimeout(() => {
      if (typeof window !== 'undefined') {
        const updatedUser = {
          ...user,
          nama: editNama,
          nim: editNim,
          fakultas: editFakultas,
          program_studi: editProdi,
          email: editEmail,
          no_telepon: editPhone,
          avatar_url: editAvatar
        };

        // Save back to session demo user profile
        localStorage.setItem('uinova_demo_user', JSON.stringify(updatedUser));
        localStorage.setItem('uinova_resend_api_key', resendKey);

        // Update uinova_registered_users list
        const registeredUsers = localStorage.getItem('uinova_registered_users');
        if (registeredUsers) {
          try {
            const list = JSON.parse(registeredUsers);
            const index = list.findIndex((u: any) => u.email.toLowerCase() === user?.email?.toLowerCase());
            if (index !== -1) {
              list[index] = {
                ...list[index],
                nama: editNama,
                nim: editNim,
                fakultas: editFakultas,
                program_studi: editProdi,
                email: editEmail,
                no_telepon: editPhone,
                avatar_url: editAvatar
              };
              localStorage.setItem('uinova_registered_users', JSON.stringify(list));
            }
          } catch {}
        }

        // Trigger session update event
        window.dispatchEvent(new Event('storage'));
        setShowEditModal(false);
        setSaving(false);
        router.refresh();
      }
    }, 1000);
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="profil" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.profileSearch')}
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-sm focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            <LanguageSwitcher />
            <Link href="/mahasiswa/notifikasi" className="relative rounded-full p-2.5 text-gray-400 hover:bg-gray-50 transition-all">
              <Bell className="w-5 h-5 text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-3.5 border-l border-gray-100 pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-[#062863] font-display leading-tight">{studentName}</p>
                <p className="text-[10px] text-gray-400 font-semibold">{studentProdi} - {studentFaculty}</p>
              </div>
              <div className="relative h-11 w-11 overflow-hidden rounded-2xl border-2 border-[#062863]/10 shadow-sm">
                <img 
                  src={studentAvatar} 
                  alt={t('pages.profilePhoto')}
                  className="w-full h-full object-cover cursor-pointer hover:opacity-85"
                  onClick={() => setShowZoomModal(true)}
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-10 space-y-8 w-full">
          <div>
            <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('pages.studentProfile')}</h2>
            <p className="text-gray-400 text-sm font-semibold mt-1">{t('pages.profileDescription')}</p>
          </div>

          {/* PROFILE DETAIL BOX */}
          <div className="bg-white p-8 rounded-[32px] border border-gray-150 shadow-sm space-y-8 relative">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                {/* Photo container */}
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-[#062863]/10 shadow-sm bg-slate-50 shrink-0 group">
                  <img 
                    src={studentAvatar} 
                    alt={t('pages.profilePhoto')}
                    className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-all duration-300" 
                    onClick={() => setShowZoomModal(true)}
                    title={t('pages.viewPhoto')}
                  />
                  <button 
                    onClick={() => setShowEditModal(true)}
                    className="absolute bottom-0 inset-x-0 bg-black/40 text-white text-[9px] py-1 text-center font-bold flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{t('pages.change')}</span>
                  </button>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-[#062863] font-display">{studentName}</h3>
                  <span className="inline-block mt-1 bg-[#EEF2FF] text-[#062863] text-[9.5px] font-extrabold px-3 py-1 rounded-full uppercase">
                    {studentNim}
                  </span>
                </div>
              </div>

              {/* Edit button */}
              <button 
                onClick={() => setShowEditModal(true)}
                className="flex items-center gap-2 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold px-5 py-3 rounded-2xl text-xs tracking-wider uppercase transition-all shadow-md shadow-[#062863]/10 cursor-pointer w-fit self-start md:self-center"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>{t('pages.editProfile')}</span>
              </button>
            </div>

            {/* Form list fields grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 border-t border-gray-50 pt-8">
              <div>
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">{t('common.faculty')}</p>
                <p className="text-xs font-bold text-[#062863] mt-1">{studentFaculty}</p>
              </div>

              <div>
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">{t('common.studyProgram')}</p>
                <p className="text-xs font-bold text-[#062863] mt-1">{studentProdi}</p>
              </div>

              <div>
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Email</p>
                <p className="text-xs font-bold text-[#062863] mt-1">{studentEmail}</p>
              </div>

              <div>
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">{t('pages.phoneNumber')}</p>
                <p className="text-xs font-bold text-[#062863] mt-1">{studentPhone}</p>
              </div>
            </div>
          </div>

          {/* ACTIVITY SUMMARY STATS (RINGKASAN AKTIVITAS) */}
          <div className="space-y-5">
            <h3 className="font-extrabold text-[#062863] text-sm tracking-wide uppercase">{t('pages.activitySummary')}</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Card 1 */}
              <div className="bg-white p-6 rounded-[28px] border border-gray-150 shadow-sm flex items-start gap-4 justify-between relative group hover:shadow-md transition-all">
                <div className="space-y-3">
                  <div className="w-10 h-10 bg-[#EEF2FF] rounded-2xl flex items-center justify-center text-[#062863]">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-[#062863] font-display">{registeredCount}</p>
                    <p className="text-[9px] text-gray-400 font-extrabold tracking-wider uppercase mt-1">{t('pages.eventsAttended')}</p>
                  </div>
                </div>
                <span className="text-gray-100 text-4xl font-black font-display opacity-80 group-hover:text-blue-100 transition-all select-none">01</span>
                {/* Progress bar line */}
                <div className="absolute bottom-0 inset-x-6 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: '80%' }}></div>
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white p-6 rounded-[28px] border border-gray-150 shadow-sm flex items-start gap-4 justify-between relative group hover:shadow-md transition-all">
                <div className="space-y-3">
                  <div className="w-10 h-10 bg-[#FAF5E6] rounded-2xl flex items-center justify-center text-[#9A7828]">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-[#062863] font-display">{sertifikatCount}</p>
                    <p className="text-[9px] text-gray-400 font-extrabold tracking-wider uppercase mt-1">{t('pages.certificatesOwned')}</p>
                  </div>
                </div>
                <span className="text-gray-100 text-4xl font-black font-display opacity-80 group-hover:text-yellow-100 transition-all select-none">02</span>
                {/* Progress bar line */}
                <div className="absolute bottom-0 inset-x-6 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#9A7828] rounded-full" style={{ width: '60%' }}></div>
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white p-6 rounded-[28px] border border-gray-150 shadow-sm flex items-start gap-4 justify-between relative group hover:shadow-md transition-all">
                <div className="space-y-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-[#062863] font-display">{upcomingCount}</p>
                    <p className="text-[9px] text-gray-400 font-extrabold tracking-wider uppercase mt-1">{t('pages.upcomingSeminars')}</p>
                  </div>
                </div>
                <span className="text-gray-100 text-4xl font-black font-display opacity-80 group-hover:text-slate-200 transition-all select-none">03</span>
                {/* Progress bar line */}
                <div className="absolute bottom-0 inset-x-6 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-500 rounded-full" style={{ width: '40%' }}></div>
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>

      {/* MODAL 1: FULL SIZE AVATAR PREVIEW */}
      {showZoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative bg-white rounded-[32px] overflow-hidden max-w-sm w-full p-6 space-y-4 shadow-2xl flex flex-col items-center">
            <button 
              onClick={() => setShowZoomModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-50 rounded-full cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-extrabold text-[#062863] text-sm tracking-tight text-center mt-2">{t('pages.profilePhoto')} {studentName}</h3>
            <div className="w-64 h-64 rounded-full overflow-hidden border-4 border-[#062863]/10 shadow-md bg-slate-50">
              <img src={studentAvatar} alt={t('pages.profilePhoto')} className="w-full h-full object-cover" />
            </div>
            <button 
              onClick={() => setShowZoomModal(false)}
              className="px-6 py-2 bg-gray-150 hover:bg-gray-250 text-gray-700 font-bold rounded-xl text-xs transition-all cursor-pointer"
            >
              {t('pages.closePreview')}
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT PROFILE FORM */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative bg-[#FAF8F5] rounded-[32px] w-full max-w-lg shadow-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setShowEditModal(false)}
              className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100 rounded-full cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-xl font-extrabold text-[#062863] font-display">{t('pages.editYourProfile')}</h3>
              <p className="text-sm text-gray-400 font-semibold mt-1">{t('pages.editProfileDescription')}</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              
              {/* Photo Upload Input */}
              <div className="flex flex-col items-center justify-center py-2 space-y-2">
                <div className="relative w-20 h-20">
                  <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#062863]/15 shadow-sm bg-slate-50">
                    <img src={editAvatar} alt="Edit Avatar Preview" className="w-full h-full object-cover" />
                  </div>
                  <label 
                    htmlFor="avatar-upload"
                    className="absolute bottom-0 right-0 bg-[#062863] hover:bg-[#1B2D5B] text-white p-1.5 rounded-full cursor-pointer transition-all shadow-md border-2 border-white translate-x-1 translate-y-1"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input 
                      type="file" 
                      id="avatar-upload" 
                      accept="image/*" 
                      onChange={handleAvatarFileChange} 
                      className="hidden" 
                    />
                  </label>
                </div>
                <span className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider">{t('pages.changeProfilePhoto')}</span>
              </div>

              {/* Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">{t('pages.fullName')}</label>
                  <input 
                    type="text" 
                    required 
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">{t('auth.nimLabel')}</label>
                  <input 
                    type="text" 
                    required 
                    value={editNim}
                    onChange={(e) => setEditNim(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">{t('common.faculty')}</label>
                  <select 
                    value={editFakultas}
                    onChange={(e) => handleFakultasChange(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold cursor-pointer"
                  >
                    {FAKULTAS_LIST.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">{t('common.studyProgram')}</label>
                  <select 
                    value={editProdi}
                    onChange={(e) => setEditProdi(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold cursor-pointer"
                  >
                    {(PRODI_BY_FAKULTAS[editFakultas] || []).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">Email</label>
                  <input 
                    type="email" 
                    required 
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-[#062863] uppercase tracking-wider mb-1.5">{t('pages.phoneNumber')}</label>
                  <input 
                    type="text" 
                    required 
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:ring-1 focus:ring-[#062863] focus:outline-none transition-all text-gray-800 font-semibold"
                  />
                </div>

                <div className="md:col-span-2 border-t border-dashed border-gray-200 pt-4 mt-2">
                  <label className="block text-[10px] font-extrabold text-amber-600 uppercase tracking-wider mb-1">
                    {t('pages.optionalEmailKey')}
                  </label>
                  <input 
                    type="password" 
                    placeholder="re_xxxxxxxxxxxxxxxx"
                    value={resendKey}
                    onChange={(e) => setResendKey(e.target.value)}
                    className="w-full text-xs px-4 py-3 border border-amber-200 bg-amber-50/20 rounded-xl focus:border-amber-500 focus:outline-none transition-all text-gray-800 font-mono"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">
                    {t('pages.emailKeyDescription')}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-4 border-t border-gray-150">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-3 border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                >
                  {t('pages.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md shadow-[#062863]/10 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? t('common.saving') : t('pages.saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
