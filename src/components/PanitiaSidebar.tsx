"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { 
  LayoutDashboard, 
  BookOpen, 
  Plus, 
  Users, 
  Award, 
  TrendingUp, 
  User, 
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  CheckSquare,
  QrCode,
  ClipboardList,
  Mic2,
  CalendarRange,
  FileText
} from 'lucide-react';

interface SidebarProps {
  activeTab: 'beranda' | 'kelola' | 'tambah' | 'peserta' | 'absensi-qr' | 'data-absensi' | 'sertifikat' | 'statistik' | 'profil' | 'profil-pembicara' | 'rundown-acara' | 'makalah';
}

export default function PanitiaSidebar({ activeTab }: SidebarProps) {
  const { logout } = useAuth('panitia');
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_panitia_sidebar_collapsed');
      setIsCollapsed(stored === 'true');
    }
  }, []);

  const toggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    localStorage.setItem('uinova_panitia_sidebar_collapsed', String(nextState));
    window.dispatchEvent(new Event('uinova_panitia_sidebar_toggle'));
  };

  const menuItems = [
    {
      key: 'beranda' as const,
      href: '/panitia/dashboard',
      label: t('nav.dashboard'),
      icon: LayoutDashboard
    },
    {
      key: 'kelola' as const,
      href: '/panitia/kelola-seminar',
      label: t('nav.manageEvents'),
      icon: BookOpen
    },
    {
      key: 'profil-pembicara' as const,
      href: '/panitia/profil-pembicara',
      label: t('nav.speakers'),
      icon: Mic2
    },
    {
      key: 'rundown-acara' as const,
      href: '/panitia/rundown-acara',
      label: t('nav.rundown'),
      icon: CalendarRange
    },
    {
      key: 'peserta' as const,
      href: '/panitia/data-peserta',
      label: t('nav.participants'),
      icon: Users
    },
    {
      key: 'makalah' as const,
      href: '/panitia/makalah',
      label: language === 'en' ? 'Paper Review' : 'Pemeriksaan Makalah',
      icon: FileText
    },
    {
      key: 'absensi-qr' as const,
      href: '/panitia/absensi-qr',
      label: t('nav.attendanceQr'),
      icon: QrCode
    },
    {
      key: 'data-absensi' as const,
      href: '/panitia/data-absensi',
      label: t('nav.attendanceData'),
      icon: ClipboardList
    },
    {
      key: 'sertifikat' as const,
      href: '/panitia/sertifikat',
      label: t('nav.certificates'),
      icon: Award
    },
    {
      key: 'statistik' as const,
      href: '/panitia/statistik',
      label: t('nav.statistics'),
      icon: TrendingUp
    },
    {
      key: 'profil' as const,
      href: '/panitia/profil',
      label: t('nav.profile'),
      icon: User
    }
  ];

  return (
    <>
      {mounted &&
        createPortal(
          <LanguageSwitcher className="fixed top-4 right-44 z-[60] max-sm:right-24" />,
          document.body,
        )}
      {/* Mobile Hamburger Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-[#062863] text-white lg:hidden shadow-lg border border-white/10 cursor-pointer hover:bg-[#0c377d] transition-all flex items-center justify-center"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)} 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden backdrop-blur-sm transition-all duration-300"
        />
      )}

      {/* Main Sidebar Panel */}
      <aside className={`bg-[#062863] flex flex-col justify-between fixed h-full z-45 text-white shadow-xl transition-all duration-300 ${
        isCollapsed ? 'w-20' : 'w-68'
      } ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        
        {isCollapsed ? (
          /* COLLAPSED SIDEBAR VIEW */
          <div className="flex flex-col items-center py-6 gap-8 h-full justify-between">
            <div className="flex flex-col items-center gap-8 w-full">
              {/* Logo / Trigger to expand */}
              <div className="relative group">
                <button 
                  onClick={toggleCollapse}
                  className="w-10 h-10 object-contain bg-white rounded-full p-0.5 cursor-pointer hover:scale-105 transition-transform flex items-center justify-center shadow-md relative"
                >
                  <img 
                    src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
                    alt="UINova Logo" 
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-black/10 rounded-full opacity-0 hover:opacity-100 transition-opacity" />
                </button>
                <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-gray-800 text-white text-[10px] font-bold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-lg">
                  Buka sidebar
                </div>
              </div>

              {/* Navigation Icons only */}
              <nav className="flex flex-col items-center gap-3 w-full px-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;
                  return (
                    <div key={item.key} className="relative group w-full flex justify-center">
                      <Link 
                        href={item.href} 
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-150 ${
                          isActive 
                            ? 'bg-white text-[#062863] shadow-md shadow-black/10' 
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${isActive ? 'text-[#062863]' : 'text-white/70'}`} />
                      </Link>
                      <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-gray-800 text-white text-[10px] font-bold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-lg">
                        {item.label}
                      </div>
                    </div>
                  );
                })}
              </nav>
            </div>

            {/* Logout Collapsed */}
            <div className="flex flex-col items-center gap-3 border-t border-white/5 pt-4">
              <div className="relative group w-full flex justify-center">
              <button
                onClick={logout}
                className="flex items-center justify-center w-12 h-12 rounded-2xl text-white/70 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
              >
                <LogOut className="w-5 h-5 text-white/70" />
              </button>
              <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-gray-800 text-white text-[10px] font-bold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-lg">
                {t('common.logout')}
              </div>
              </div>
            </div>
          </div>

        ) : (
          /* EXPANDED SIDEBAR VIEW */
          <div className="flex flex-col justify-between h-full p-6">
            <div className="space-y-8">
              {/* Header logo & collapse button */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img 
                    src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
                    alt="UINova Logo" 
                    className="w-10 h-10 object-contain bg-white rounded-full"
                  />
                  <div>
                    <span className="font-black text-white text-lg font-display tracking-tight leading-none">UINova</span>
                    <p className="text-[7.5px] text-white/50 font-bold tracking-wider uppercase mt-0.5">PORTAL PANITIA FAKULTAS</p>
                  </div>
                </div>

                <div className="relative group">
                  <button 
                    onClick={toggleCollapse}
                    className="p-1.5 rounded-lg text-white/60 hover:bg-white/10 hover:text-white cursor-pointer transition-all flex items-center justify-center"
                  >
                    <PanelLeftClose className="w-5 h-5" />
                  </button>
                  <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-gray-800 text-white text-[10px] font-bold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-lg">
                    Tutup sidebar
                  </div>
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1.5">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;
                  return (
                    <Link 
                      key={item.key}
                      href={item.href} 
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center gap-3.5 px-4 py-3.5 text-xs font-bold rounded-2xl transition-all duration-150 ${
                        isActive 
                          ? 'bg-white text-[#062863] shadow-md shadow-black/10' 
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'text-[#062863]' : 'text-white/70'}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Logout */}
            <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-4">
              <button
                onClick={logout}
                className="flex items-center gap-3.5 px-4 py-3.5 text-xs font-bold rounded-2xl text-white/70 hover:bg-white/10 hover:text-white transition-all flex-1 text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-white/70" />
                <span>{t('common.logout')}</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
