"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Bell,
  Calendar,
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { getAllKegiatan, updateUser, type Kegiatan } from '@/lib/dataStore';

export default function PanitiaProfil() {
  const { user, setUser } = useAuth('panitia');
  const { t, language } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Form states
  const [name, setName] = useState('Raisa Marrie');
  const [email, setEmail] = useState('raisa.marrie@uinjkt.ac.id');
  const [phone, setPhone] = useState('+62 812-3456-7890');
  const [faculty, setFaculty] = useState('Fakultas Sains dan Teknologi');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [activeEvents, setActiveEvents] = useState<Kegiatan[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState('');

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

  // Sync state with loaded user profile if available
  useEffect(() => {
    if (user) {
      setName(user.nama);
      setEmail(user.email);
      if (user.no_telepon) {
        setPhone(user.no_telepon);
      }
      if (user.fakultas) {
        setFaculty(user.fakultas);
      }
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    getAllKegiatan('own')
      .then((events) => {
        if (!active) return;
        const currentEvents = events
          .filter((event) => !event.is_draft && event.status !== 'rejected' && event.status_pelaksanaan !== 'selesai')
          .sort((left, right) => (right.created_at || '').localeCompare(left.created_at || ''));
        setActiveEvents(currentEvents);
      })
      .catch((error: unknown) => {
        if (active) {
          setActivityError(error instanceof Error ? error.message : t('pages.panitiaEventListLoadFailed'));
        }
      })
      .finally(() => {
        if (active) setActivityLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    if (!user) return;
    const saved = await updateUser(user.id, {
      nama: name,
      email,
      no_telepon: phone,
      fakultas: faculty,
      avatar_url: avatarUrl,
    });
    if (!saved) {
      alert(t('pages.panitiaProfileSaveFailed'));
      return;
    }
    setUser({ ...user, nama: name, email, no_telepon: phone, fakultas: faculty, avatar_url: avatarUrl });
    alert(t('pages.panitiaProfileSaved'));
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const committeeName = user?.nama || "Raisa Marrie";
  const committeeInfo = `${t('pages.panitiaCommitteePrefix')} ${faculty}`;
  const committeeAvatar = avatarUrl || user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="profil" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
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
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden">
            <div className="space-y-1 z-10 relative">
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">{t('pages.panitiaProfileTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                {t('pages.panitiaProfileDescription')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* COLUMN 1: PROFILE CARD */}
            <div className="space-y-8">
              
              {/* PANITIA PROFILE CARD */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm flex flex-col items-center justify-between text-center min-h-[300px]">
                <div className="relative w-28 h-28 mt-4">
                  <div className="w-full h-full rounded-full overflow-hidden border-4 border-slate-100 shadow-inner">
                    <img src={committeeAvatar} alt={t('pages.profileAvatar')} className="w-full h-full object-cover" />
                  </div>
                  <label className="absolute bottom-1 right-1 w-7 h-7 bg-[#2B6CB0] text-white rounded-full flex items-center justify-center border border-white text-xs shadow-md cursor-pointer hover:bg-[#1B5C9D] transition-colors">
                    {t('pages.panitiaEdit')}
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  </label>
                </div>

                <div className="space-y-1.5 mt-4">
                  <h3 className="font-extrabold text-sm text-[#062863] font-display">{name}</h3>
                  <p className="text-[10px] text-gray-400 font-semibold">{email}</p>
                  <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-[9px] font-black border border-amber-100 inline-block uppercase tracking-wider">
                    {faculty}
                  </span>
                </div>
              </div>

            </div>

            {/* COLUMN 2 & 3: PERSONAL INFO & ACTIVE EVENTS */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* INFORMASI PERSONAL */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-4">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">
                    {t('pages.panitiaPersonalInfo')}
                  </h3>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase flex items-center gap-1">
                    {faculty}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaFullName')}</label>
                    <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaInstitutionalEmail')}</label>
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaPhone')}</label>
                    <input 
                      type="text" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaFaculty')}</label>
                    <input 
                      type="text" 
                      value={faculty}
                      onChange={(e) => setFaculty(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-50">
                  <button 
                    onClick={() => router.back()}
                    className="px-5 py-2.5 text-gray-400 hover:text-gray-600 font-extrabold text-xs cursor-pointer"
                  >
                    {t('pages.panitiaCancel')}
                  </button>
                  <button 
                    onClick={handleSave}
                    className="px-6 py-2.5 bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer tracking-wider"
                  >
                    {t('profile.saveChanges')}
                  </button>
                </div>
              </div>

              {/* KEGIATAN AKTIF */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">
                    {t('pages.panitiaActiveEvents')}
                  </h3>
                  <button
                    onClick={() => router.push('/panitia/kelola-seminar')}
                    className="text-[10px] font-bold text-[#2B6CB0] hover:underline cursor-pointer"
                  >
                    {t('pages.panitiaViewEvents')}
                  </button>
                </div>

                <div className="space-y-6 pt-2">
                  {activityLoading ? (
                    <p className="text-sm text-gray-500">{t('pages.panitiaLoadingEvents')}</p>
                  ) : activityError ? (
                    <p role="alert" className="text-sm text-red-600">{activityError}</p>
                  ) : activeEvents.length === 0 ? (
                    <p className="text-sm text-gray-500">{t('pages.panitiaNoActiveEvents')}</p>
                  ) : activeEvents.slice(0, 3).map((event) => {
                    const status = event.status === 'pending'
                      ? t('pages.panitiaPendingVerification')
                      : event.status_pelaksanaan === 'berlangsung'
                        ? t('pages.panitiaInProgressStatus')
                        : t('pages.panitiaRegistrationOpen');
                    const eventDate = event.tanggal
                      ? new Date(`${event.tanggal}T00:00:00`).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : t('pages.panitiaDateUndetermined');

                    return (
                      <div key={event.id} className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 shrink-0 mt-0.5">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-black text-[#002D72] leading-snug">{event.judul}</p>
                          <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                            {(event.kategori === 'Seminar' ? t('pages.categorySeminar') : event.kategori === 'Webinar' ? t('pages.categoryWebinar') : event.kategori === 'Workshop' ? t('pages.categoryWorkshop') : event.kategori === 'Kuliah Umum' ? t('pages.categoryLecture') : event.kategori === 'Konferensi' ? t('pages.categoryConference') : event.kategori)} · {eventDate} · {status}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
