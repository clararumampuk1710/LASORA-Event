"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications, UINovaNotification } from '@/hooks/useNotifications';
import { 
  Search, 
  CheckCircle,
  AlertTriangle,
  Bell,
  Volume2,
  Tag,
  GraduationCap,
  Clock,
  ExternalLink,
  Download,
  Check
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';

export default function NotifikasiSaya() {
  const { user } = useAuth('mahasiswa');
  const router = useRouter();
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications();
  const { t } = useLanguage();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'semua' | 'pengingat' | 'kegiatan_baru' | 'sertifikat'>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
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


  const studentName = user?.nama || "Shofwatunnisa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : t('pages.defaultStudentInfo');
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  // Filter list
  const filteredNotifications = notifications.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          n.message.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === 'semua') return matchesSearch;
    if (activeTab === 'pengingat') return matchesSearch && n.type === 'pengingat';
    if (activeTab === 'kegiatan_baru') return matchesSearch && n.type === 'kegiatan_baru';
    if (activeTab === 'sertifikat') return matchesSearch && n.type === 'sertifikat';
    return matchesSearch;
  });

  const downloadMockPDF = (filename: string) => {
    const blob = new Blob([
      "%PDF-1.4\n1 0 obj\n<< /Title (Sertifikat UINova) /Creator (UINova) >>\nendobj\nstream\nSelamat! Ini adalah file PDF Sertifikat UINova resmi Anda.\nendstream\nendobj\nxref\n0 1\n0000000000 65535 f\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
    ], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="notifikasi" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.notificationSearch')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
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
        <main className="p-4 md:p-10 space-y-8 w-full">
          {/* Header Title Block */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('pages.notificationsTitle')}</h2>
              <p className="text-gray-400 text-sm font-semibold mt-1">{t('pages.notificationsDescription')}</p>
            </div>
            
            <button
              onClick={markAllAsRead}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-[#062863] text-[#062863] hover:bg-[#062863]/5 font-bold rounded-full text-xs transition-all cursor-pointer shadow-sm shrink-0 w-fit"
            >
              <Check className="w-4 h-4" />
              <span>{t('pages.markAllRead')}</span>
            </button>
          </div>

          {/* Subtabs Filter */}
          <div className="flex items-center gap-2 border-b border-gray-100 pb-px overflow-x-auto scrollbar-none">
            {[
              { id: 'semua' as const, label: t('common.all') },
              { id: 'pengingat' as const, label: t('pages.reminders') },
              { id: 'kegiatan_baru' as const, label: t('pages.newActivities') },
              { id: 'sertifikat' as const, label: t('nav.certificates') }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-5 text-xs font-bold border-b-2 -mb-px transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#062863] text-[#062863]'
                    : 'border-transparent text-gray-400 hover:text-[#062863]/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notifications Stack */}
          <div className="space-y-4">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notif) => {
                // Determine left border styling & icons
                let leftBorder = 'border-l-[6px] border-blue-600';
                let iconBg = 'bg-blue-50 text-blue-600';
                let Icon = Tag;
                let badgeText = t('common.pending').toUpperCase();

                if (notif.type === 'pengingat') {
                  if (notif.isUrgent) {
                    leftBorder = 'border-l-[6px] border-red-600';
                    iconBg = 'bg-red-50 text-red-600';
                    Icon = Clock;
                    badgeText = t('pages.urgentReminder');
                  } else {
                    leftBorder = 'border-l-[6px] border-blue-600';
                    iconBg = 'bg-blue-50 text-blue-600';
                    Icon = Tag;
                    badgeText = t('pages.reminders').toUpperCase();
                  }
                } else if (notif.type === 'sertifikat') {
                  leftBorder = 'border-l-[6px] border-[#9A7828]';
                  iconBg = 'bg-yellow-50 text-[#9A7828]';
                  Icon = GraduationCap;
                  badgeText = t('nav.certificates').toUpperCase();
                } else if (notif.type === 'kegiatan_baru') {
                  leftBorder = 'border-l-[6px] border-sky-400';
                  iconBg = 'bg-sky-50 text-sky-500';
                  Icon = Volume2;
                  badgeText = t('pages.newActivities').toUpperCase();
                } else if (notif.type === 'pendaftaran') {
                  leftBorder = 'border-l-[6px] border-emerald-500';
                  iconBg = 'bg-emerald-50 text-emerald-600';
                  Icon = CheckCircle;
                  badgeText = t('pages.registration').toUpperCase();
                }

                return (
                  <div 
                    key={notif.id}
                    onClick={() => {
                      if (!notif.isRead) markAsRead(notif.id);
                      if (notif.link) router.push(notif.link);
                    }}
                    className={`bg-white p-6 rounded-[24px] border border-gray-150 overflow-hidden shadow-sm flex items-start gap-4 transition-all duration-300 relative group cursor-pointer ${leftBorder} ${
                      !notif.isRead ? 'bg-[#EEF2FF]/10 shadow-md shadow-[#EEF2FF]/5 border-gray-200' : 'opacity-85'
                    }`}
                  >
                    {/* Unread circle dot badge */}
                    {!notif.isRead && (
                      <span className="absolute top-6 right-6 h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    )}

                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex-grow space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className={`text-[8px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider w-fit ${
                          notif.isUrgent 
                            ? 'bg-red-500 text-white' 
                            : notif.type === 'sertifikat' 
                            ? 'bg-[#FAF5E6] text-[#9A7828]'
                            : notif.type === 'kegiatan_baru'
                            ? 'bg-sky-50 text-sky-600'
                            : notif.type === 'pendaftaran'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-blue-50 text-blue-600'
                        }`}>
                          {badgeText}
                        </span>
                        <span className="text-[10px] text-gray-400 font-semibold">{notif.time}</span>
                      </div>

                      <h3 className="font-extrabold text-[#062863] text-sm leading-snug">
                        {notif.title}
                      </h3>
                      
                      <p className="text-gray-400 text-[11px] leading-relaxed max-w-2xl">
                        {notif.message}
                      </p>

                      {/* Download PDF button (for certificates) */}
                      {notif.showDownload && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadMockPDF(`${notif.title.replace(/\s+/g, '_')}.pdf`);
                          }}
                          className="mt-2 text-[10px] font-bold text-[#9A7828] hover:text-[#7d5f1d] flex items-center gap-1.5 cursor-pointer underline transition-all w-fit"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t('pages.downloadCertificate')}</span>
                        </button>
                      )}

                      {/* Zoom zoom room action button */}
                      {notif.showZoomBtn && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open("https://zoom.us/join", "_blank");
                          }}
                          className="mt-2 flex items-center gap-1.5 px-4.5 py-2 bg-[#062863] hover:bg-[#0c377d] text-white font-bold rounded-xl text-[10px] transition-all cursor-pointer w-fit shadow-sm"
                        >
                          <span>{t('pages.enterMeeting')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center bg-white p-12 rounded-[24px] border border-gray-150 shadow-sm space-y-4">
                <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto text-[#062863]">
                  <Bell className="w-8 h-8" />
                </div>
                <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.noNotifications')}</h3>
                <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                  {t('pages.noNotificationsDescription')}
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
