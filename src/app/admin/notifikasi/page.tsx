"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { 
  Search, 
  Bell, 
  Check, 
  CheckCircle,
  AlertTriangle,
  Clock,
  Volume2
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { getLS, seedDefaultData } from '@/lib/dataStore';
interface AdminNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'verifikasi' | 'sistem' | 'pengguna';
  link?: string | null;
}

export default function AdminNotifikasi() {
  const { user } = useAuth('admin');
  const { t, language } = useLanguage();
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'semua' | 'verifikasi' | 'pengguna'>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState<AdminNotification[]>(() => { try { seedDefaultData(); return getLS('uinova_admin_notifications', []); } catch { return []; } });
  const [loadingNotifs, setLoadingNotifs] = useState(false);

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

  const fetchNotifs = async () => {
    if (!user) return;
    setLoadingNotifs(true);
    try {
      const response = await fetch('/api/notifikasi');
      const payload = await response.json().catch(() => null);
      const data = response.ok && Array.isArray(payload?.data) ? payload.data : [];
      setNotifications(data.map((n: any) => ({
        id: String(n.id),
        title: n.title || n.judul || t('nav.notifications'),
        message: n.message || n.pesan || '',
        time: n.created_at ? new Date(n.created_at).toLocaleString(language === 'en' ? 'en-US' : 'id-ID') : (language === 'en' ? 'Just now' : 'Baru saja'),
        read: Boolean(n.is_read ?? n.dibaca ?? false),
        type: (n.type === 'verifikasi' || n.type === 'sistem' || n.tipe === 'verifikasi' || n.tipe === 'sistem') ? 'verifikasi' : 'pengguna',
        link: n.link || null
      })));
    } catch {}
    setLoadingNotifs(false);
  };

  useEffect(() => {
    if (user) {
      fetchNotifs();
    }
  }, [user]);


  const adminName = user?.nama || "Keifer Watson";
  const adminInfo = "Admin";
  const adminAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";

  const markAllAsRead = async () => {
    if (!user) return;
    try {
      await fetch('/api/notifikasi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
    } catch {}
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifikasi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {}
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const filtered = notifications.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || n.message.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeTab === 'semua') return matchesSearch;
    return matchesSearch && n.type === activeTab;
  });

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <AdminSidebar activeTab="beranda" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              placeholder={t('pages.adminNotificationSearch')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher />
            <button className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all">
              <Bell className="w-4.5 h-4.5 text-gray-500 animate-pulse" />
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
          
          {/* TITLE & MARK READ */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('pages.adminNotificationsTitle')}</h2>
              <p className="text-gray-400 text-xs font-semibold mt-1">{t('pages.adminNotificationsDescription')}</p>
            </div>
            
            <button 
              onClick={markAllAsRead}
              className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-[#062863] font-extrabold px-4 py-2.5 rounded-2xl text-xs transition-all shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" /> {t('pages.adminMarkAllRead')}
            </button>
          </div>

          {/* TABS FILTER */}
          <div className="flex items-center gap-6 border-b border-gray-100">
            <button 
              onClick={() => setActiveTab('semua')}
              className={`pb-3 text-xs font-bold transition-all cursor-pointer relative ${activeTab === 'semua' ? 'text-[#062863]' : 'text-gray-400'}`}
            >
              {t('pages.adminNotificationsAll')}
              {activeTab === 'semua' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#062863]"></span>}
            </button>
            <button 
              onClick={() => setActiveTab('verifikasi')}
              className={`pb-3 text-xs font-bold transition-all cursor-pointer relative ${activeTab === 'verifikasi' ? 'text-[#062863]' : 'text-gray-400'}`}
            >
              {t('pages.adminNotificationsVerify')}
              {activeTab === 'verifikasi' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#062863]"></span>}
            </button>
            <button 
              onClick={() => setActiveTab('pengguna')}
              className={`pb-3 text-xs font-bold transition-all cursor-pointer relative ${activeTab === 'pengguna' ? 'text-[#062863]' : 'text-gray-400'}`}
            >
              {t('pages.adminNotificationsUsers')}
              {activeTab === 'pengguna' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#062863]"></span>}
            </button>
          </div>

          {/* NOTIFICATION CARDS LIST */}
          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="text-center bg-white p-12 rounded-[24px] border border-gray-150 shadow-sm space-y-4">
                <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto text-[#062863]">
                  <Bell className="w-8 h-8" />
                </div>
                <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.adminNotificationsEmpty')}</h3>
                <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
                  {t('pages.adminNotificationsEmptyDescription')}
                </p>
              </div>
            ) : (
              filtered.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => {
                    if (!item.read) markAsRead(item.id);
                    if (item.link) router.push(item.link);
                  }}
                  className={`p-6 rounded-[24px] border transition-all flex items-start gap-4 cursor-pointer hover:shadow-sm ${
                    item.read ? 'bg-white border-gray-150' : 'bg-[#EEF2FF] border-[#2B6CB0]/20 shadow-sm'
                  }`}
                >
                  <div className="w-10 h-10 bg-[#002D72] text-white rounded-xl flex items-center justify-center shrink-0">
                    <Volume2 className="w-5 h-5" />
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-xs text-[#062863]">{item.title}</h4>
                      <span className="text-[9px] text-gray-400 font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {item.time}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-semibold">{item.message}</p>
                    
                    {!item.read && (
                      <button 
                        onClick={() => markAsRead(item.id)}
                        className="text-[9px] font-black text-blue-600 uppercase tracking-wider pt-2 hover:underline cursor-pointer"
                      >
                        {t('pages.adminMarkRead')}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

        </main>
      </div>

    </div>
  );
}
