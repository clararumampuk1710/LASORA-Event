"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Award, 
  Bell, 
  Calendar, 
  MapPin, 
  Users, 
  Layers, 
  FileText,
  ArrowRight
} from 'lucide-react';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';

export default function LandingPage() {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'beranda' | 'tentang' | 'katalog'>('beranda');
  const [hoveredTab, setHoveredTab] = useState<'beranda' | 'tentang' | 'katalog' | null>(null);
  
  const currentTab = hoveredTab || activeTab;

  const seminars = [
    { 
      type: t('pages.categoryWebinar'),
      fakultas: 'FST • Teknik Informatika', 
      judul: t('pages.demoTitle1'),
      desc: t('pages.demoDesc1'),
      tanggal: `${new Date(2026, 5, 20).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 09.00 WIB`,
      lokasi: 'Auditorium FST Lt. 4', 
      peserta: `0/150 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80'
    },
    { 
      type: t('pages.categoryWebinar'),
      fakultas: 'FEB • Perbankan Syariah', 
      judul: t('pages.demoTitle2'),
      desc: t('pages.demoDesc2'),
      tanggal: `${new Date(2026, 5, 25).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 13.00 WIB`,
      lokasi: 'Zoom Meeting', 
      peserta: `0/500 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=600&auto=format&fit=crop&q=80'
    },
    { 
      type: t('pages.categoryLecture'),
      fakultas: 'FAH • Hubungan Internasional', 
      judul: t('pages.demoTitle3'),
      desc: t('pages.demoDesc3'),
      tanggal: `${new Date(2026, 6, 2).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 10.00 WIB`,
      lokasi: 'Auditorium Utama Harun Nasution', 
      peserta: `0/300 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=600&auto=format&fit=crop&q=80'
    },
    { 
      type: t('pages.categoryWorkshop'),
      fakultas: 'FST • Fisika', 
      judul: t('pages.demoTitle4'),
      desc: t('pages.demoDesc4'),
      tanggal: `${new Date(2026, 5, 20).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 09.00 WIB`,
      lokasi: 'Auditorium FST Lt. 4', 
      peserta: `0/150 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1567168544813-cc03465b4fa8?w=600&auto=format&fit=crop&q=80'
    },
    { 
      type: t('pages.categoryWebinar'),
      fakultas: 'FEB • Manajemen', 
      judul: t('pages.demoTitle5'),
      desc: t('pages.demoDesc5'),
      tanggal: `${new Date(2026, 5, 25).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 13.00 WIB`,
      lokasi: 'Zoom Meeting', 
      peserta: `0/500 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80'
    },
    { 
      type: t('pages.categorySeminar'),
      fakultas: 'FSH • Ilmu Hukum', 
      judul: t('pages.demoTitle6'),
      desc: t('pages.demoDesc6'),
      tanggal: `${new Date(2026, 6, 2).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, 10.00 WIB`,
      lokasi: 'Auditorium Utama Harun Nasution', 
      peserta: `0/300 ${t('common.participants').toLowerCase()}`,
      img: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=600&auto=format&fit=crop&q=80'
    },
  ];
  const fstSeminars = seminars.filter((seminar) => seminar.fakultas.startsWith('FST'));

  return (
    <main className="min-h-screen flex flex-col bg-[#FAF8F5]">
      
      {/* NAVBAR */}
      <nav className="flex items-center justify-between px-4 sm:px-8 md:px-16 py-4 md:py-5 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <img 
            src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
            alt="UINova Logo" 
            className="w-10 h-10 object-contain"
          />
          <span className="font-black text-[#062863] text-xl font-display tracking-tight">{t('common.appName')}</span>
        </div>
        
        <div className="hidden md:flex relative gap-10 text-[13px] font-semibold text-gray-500 pb-1.5 pt-1">
          <button 
            onClick={() => {
              setActiveTab('beranda');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onMouseEnter={() => setHoveredTab('beranda')}
            onMouseLeave={() => setHoveredTab(null)}
            className={`transition-colors duration-200 cursor-pointer ${currentTab === 'beranda' ? 'text-[#062863]' : 'hover:text-[#062863]'}`}
          >
            {t('nav.home')}
          </button>
          
          <a 
            href="#tentang"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('tentang');
              document.getElementById('tentang')?.scrollIntoView({ behavior: 'smooth' });
            }}
            onMouseEnter={() => setHoveredTab('tentang')}
            onMouseLeave={() => setHoveredTab(null)}
            className={`transition-colors duration-200 cursor-pointer ${currentTab === 'tentang' ? 'text-[#062863]' : 'hover:text-[#062863]'}`}
          >
            {t('nav.about')}
          </a>
          
          <a 
            href="#kegiatan"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('katalog');
              document.getElementById('kegiatan')?.scrollIntoView({ behavior: 'smooth' });
            }}
            onMouseEnter={() => setHoveredTab('katalog')}
            onMouseLeave={() => setHoveredTab(null)}
            className={`transition-colors duration-200 cursor-pointer ${currentTab === 'katalog' ? 'text-[#062863]' : 'hover:text-[#062863]'}`}
          >
            {t('nav.catalog')}
          </a>

          {/* Underline Indicator */}
          <div 
            className="absolute bottom-0 h-0.5 bg-[#062863] transition-all duration-300 ease-out-back"
            style={{
              left: currentTab === 'beranda' ? '0px' : currentTab === 'tentang' ? '93px' : '183px',
              width: currentTab === 'beranda' ? '53px' : currentTab === 'tentang' ? '50px' : '108px'
            }}
          />
        </div>
        
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <LanguageSwitcher />
          <Link href="/login" className="text-xs sm:text-sm text-[#062863] font-bold hover:underline whitespace-nowrap">{t('common.login')}</Link>
          <Link href="/register" className="bg-[#062863] text-white text-xs font-bold px-4 sm:px-6 py-2.5 sm:py-3 rounded-full hover:bg-[#1B2D5B] transition-all shadow-md shadow-[#062863]/15 whitespace-nowrap">
            {t('common.register')}
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="px-6 md:px-16 py-16 md:py-20 flex flex-col lg:flex-row items-center gap-16 bg-[#FAF8F5] relative overflow-hidden">
        <div className="flex-1 max-w-2xl space-y-6 relative z-10">
          <span className="inline-flex items-center gap-2 bg-[#EBEBEB] border border-gray-300 rounded-full px-4 py-1.5 text-xs text-[#062863] font-extrabold shadow-sm">
            <svg className="w-3.5 h-3.5 text-[#062863] fill-current" viewBox="0 0 24 24">
              <path d="M12 2 1 7l11 5 9-4.09V17h2V7L12 2z"/>
              <path d="M4.09 11.09v4.73L12 20l7.91-4.18v-4.73L12 15.27l-7.91-4.18z"/>
            </svg>
            {t('landing.badge')}
          </span>
          <h1 className="text-3xl sm:text-[44px] leading-[1.15] font-black text-[#062863] tracking-tight">
            {t('landing.heroTitle1')}<br />
            {t('landing.heroTitle2')}<br />
            <span className="text-[#9A7828]">{t('landing.heroTitleHighlight')}</span> {t('landing.heroTitleSuffix')}
          </h1>
          <p className="text-gray-500 text-sm leading-relaxed max-w-lg">
            {t('landing.heroSubtitle')}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-4">
            <Link 
              href="/register" 
              className="bg-[#062863] text-white px-8 py-4 rounded-full text-xs font-bold hover:bg-[#1B2D5B] transition-all shadow-lg shadow-[#062863]/15"
            >
              {t('landing.registerNow')}
            </Link>
            <Link 
              href="/login" 
              className="border-2 border-[#9A7828] text-[#9A7828] px-8 py-4 rounded-full text-xs font-bold hover:bg-[#9A7828] hover:text-white transition-all"
            >
              {t('landing.exploreCatalog')}
            </Link>
          </div>
        </div>

        {/* Slanted navy background block for the right side of the hero section */}
        <div 
          className="absolute right-0 top-0 bottom-0 w-[42%] lg:w-[48%] bg-[#062863] z-0 pointer-events-none hidden md:block" 
          style={{ clipPath: 'polygon(18% 0, 100% 0, 100% 100%, 0 100%)' }}
        ></div>

        {/* Rotated overlapping image gallery (Mockup 2 Layout) */}
        <div className="flex-1 relative w-full h-[460px] md:h-[500px] max-w-md lg:max-w-lg flex justify-center items-center z-10">

          {/* Main Auditorium Presentation Image (Top Center/Right, Wide Almost-Square Portrait) */}
          <div className="absolute right-[5%] top-[10px] w-[310px] h-[270px] md:w-[360px] md:h-[310px] rounded-[32px] overflow-hidden shadow-xl border-4 border-white transition-all duration-300 z-10 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&auto=format&fit=crop&q=80" 
              alt={t('pages.auditoriumImageAlt')}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Tilted Left Classroom Presentation (Bottom Left, overlapping main image, wide portrait) */}
          <div className="absolute left-[2%] top-[140px] md:top-[160px] w-[195px] h-[225px] md:w-[225px] md:h-[255px] rounded-[28px] overflow-hidden shadow-2xl border-4 border-white transform -rotate-8 hover:rotate-0 hover:scale-105 transition-all duration-300 z-30 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=600&auto=format&fit=crop&q=80" 
              alt={t('pages.presentationSlideAlt')}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Tilted Right Lecture Hall (Bottom Right, overlapping main image, wide portrait) */}
          <div className="absolute right-[2%] top-[155px] md:top-[180px] w-[195px] h-[225px] md:w-[225px] md:h-[255px] rounded-[28px] overflow-hidden shadow-2xl border-4 border-white transform rotate-3 hover:rotate-0 hover:scale-105 transition-all duration-300 z-20 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=80" 
              alt={t('pages.lectureHallImageAlt')}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* KEUNGGULAN SECTION */}
      <section id="tentang" className="px-6 md:px-16 py-20 bg-white text-center">
        <h2 className="text-3xl font-extrabold text-[#062863] tracking-tight">{t('landing.aboutTitle')}</h2>
        <p className="text-gray-400 text-xs font-semibold mt-3 max-w-lg mx-auto leading-relaxed">
          {t('landing.aboutDesc')}
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 text-left max-w-5xl mx-auto">
          {[
            { 
              icon: (
                <svg className="w-5 h-5 text-[#9A7828]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="3.5" fill="currentColor"/>
                  <circle cx="5" cy="17" r="2.5" fill="currentColor"/>
                  <circle cx="19" cy="17" r="2.5" fill="currentColor"/>
                  <circle cx="12" cy="5" r="2.5" fill="currentColor"/>
                  <line x1="12" y1="8.5" x2="12" y2="5"/>
                  <line x1="9.5" y1="14" x2="5" y2="17"/>
                  <line x1="14.5" y1="14" x2="19" y2="17"/>
                </svg>
              ), 
              title: t('landing.feature1Title'), 
              desc: t('landing.feature1Desc') 
            },
            { 
              icon: (
                <svg className="w-5 h-5 text-[#9A7828]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <circle cx="12" cy="8" r="5.5" />
                  <path d="M12 13.5v7.5l3-2 3 2v-7.5" />
                  <path d="M12 13.5v7.5l-3-2-3 2v-7.5" />
                  <polygon points="12 5.5 13 8 15.5 8 13.5 9.5 14 12 12 10.5 10 12 10.5 9.5 8.5 8 11 8" fill="currentColor" />
                </svg>
              ), 
              title: t('landing.feature4Title'), 
              desc: t('landing.feature4Desc') 
            },
            { 
              icon: (
                <svg className="w-5 h-5 text-[#9A7828]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
                </svg>
              ), 
              title: t('landing.feature3Title'), 
              desc: t('landing.feature3Desc') 
            },
          ].map((item, idx) => (
            <div 
              key={idx} 
              className="p-8 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-12 h-12 bg-[#FAF5EE] rounded-2xl flex items-center justify-center mb-6">
                {item.icon}
              </div>
              <h3 className="font-bold text-[#062863] text-[15px] mb-3 leading-snug">{item.title}</h3>
              <p className="text-gray-400 text-[12px] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STATISTICS BANNER */}
      <section className="bg-[#062863] py-14 grid grid-cols-2 lg:grid-cols-4 text-center text-white gap-8 px-16">
        {[
          { num: '12', label: t('pages.facultyStat'), gold: false },
          { num: '50+', label: t('pages.monthlySeminarsStat'), gold: true },
          { num: '1000+', label: t('pages.studentsStat'), gold: false },
          { num: '1', label: t('pages.unifiedPlatformStat'), gold: true }
        ].map((stat, idx) => (
          <div key={idx} className="space-y-1">
            <p className={`text-4xl lg:text-5xl font-black font-display ${stat.gold ? 'text-[#C9A84C]' : 'text-white'}`}>
              {stat.num}
            </p>
            <p className="text-[10px] tracking-widest text-[#FAF8F5]/50 font-bold">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* KEGIATAN TERBARU */}
      <section id="kegiatan" className="px-6 md:px-16 py-20 bg-[#FAF8F5]">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl font-extrabold text-[#062863] tracking-tight">{t('landing.catalogTitle')}</h2>
            <p className="text-gray-400 text-xs font-semibold mt-1">{t('landing.catalogSubtitle')}</p>
          </div>
          <Link 
            href="/login" 
            className="text-[13px] font-bold text-[#062863] hover:underline flex items-center gap-1 transition-all"
          >
            {t('landing.viewAllEvents')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {fstSeminars.map((s, idx) => (
            <div 
              key={idx} 
              className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
            >
              <div className="relative h-48 w-full bg-slate-100 shrink-0">
                <img 
                  src={s.img} 
                  alt={s.judul} 
                  className="w-full h-full object-cover"
                />
                {/* Consistent Mockup 3 Tag Styling */}
                <div className="absolute top-4 left-4 flex gap-2 flex-wrap max-w-[90%]">
                  <span className="bg-[#EEF2FF] text-[#062863] text-[10px] font-extrabold px-3 py-1 rounded-full shadow-sm uppercase">
                    {s.type}
                  </span>
                  <span className="bg-[#062863] text-white text-[10px] font-extrabold px-3 py-1 rounded-full shadow-sm">
                    {s.fakultas}
                  </span>
                </div>
              </div>

              <div className="p-6 flex flex-col flex-1 justify-between">
                <div className="space-y-3">
                  <h3 className="font-bold text-[#062863] text-[15px] leading-snug line-clamp-2">
                    {s.judul}
                  </h3>
                  <p className="text-gray-400 text-[11px] leading-relaxed line-clamp-3">
                    {s.desc}
                  </p>
                </div>

                <div className="space-y-2 border-t border-gray-100 pt-5 mt-5">
                  <div className="flex items-center gap-2.5 text-xs text-gray-500">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="text-[11px] font-medium">{s.tanggal}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-gray-500">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="text-[11px] font-medium">{s.lokasi}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-gray-500">
                    <Users className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="text-[11px] font-medium">{s.peserta}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#062863] px-16 py-16 text-white border-t border-white/5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img 
                src="https://layanan-fst.uinjakarta.id/vendor/adminlte/dist/img/ic_logo_web_pelayanan_prodi_ti.png" 
                alt="UINova Logo" 
                className="w-10 h-10 object-contain bg-white rounded-full"
              />
              <span className="font-black text-xl font-display tracking-tight">UINova</span>
            </div>
            <p className="text-[#FAF8F5]/60 text-xs leading-relaxed max-w-xs">
              {t('landing.footerTagline')}
            </p>
            <div className="grid grid-cols-3 gap-y-4 gap-x-6 w-fit pt-4">
              {/* Instagram SVG */}
              <a 
                href="https://www.instagram.com/sfwatunisaa?utm_source=qr" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              {/* YouTube SVG */}
              <a 
                href="https://youtube.com/@sofwatunisaa?si=5Ferml8qPQUlp8El" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.41 19c1.71.46 8.59.46 8.59.46s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z"></path>
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
                </svg>
              </a>
              {/* WhatsApp SVG */}
              <a 
                href="https://wa.link/y5v0hl" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                </svg>
              </a>
              {/* LinkedIn SVG */}
              <a 
                href="https://www.linkedin.com/in/shofwa-tunnisa-670b22321?utm_source=share_via&utm_content=profile&utm_medium=member_ios" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </a>
              {/* Twitter / X SVG */}
              <a 
                href="https://x.com/awwfoos?s=11" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity flex items-center"
              >
                <svg className="w-5.5 h-5.5 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              {/* Telegram SVG */}
              <a 
                href="https://t.me/iniicaaa1" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white opacity-80 hover:opacity-100 transition-opacity"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m7.5 12.5 3 1.5 5.5-5.5-4 7 4.5 1.5 1.5-10.5-10.5 6z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-sm tracking-wide">{t('landing.footerNav')}</h4>
            <div className="space-y-2.5 text-xs text-[#FAF8F5]/60 flex flex-col items-start">
              <Link href="/login" className="hover:text-white transition-colors">{t('nav.home')}</Link>
              <button 
                onClick={() => document.getElementById('kegiatan')?.scrollIntoView({ behavior: 'smooth' })}
                className="hover:text-white cursor-pointer transition-colors text-left"
              >
                {t('nav.catalog')}
              </button>
              <button 
                onClick={() => document.getElementById('tentang')?.scrollIntoView({ behavior: 'smooth' })}
                className="hover:text-white cursor-pointer transition-colors text-left"
              >
                {t('nav.about')}
              </button>
              <Link href="/login" className="hover:text-white transition-colors">{t('pages.faq')}</Link>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-sm tracking-wide">{t('landing.footerAccess')}</h4>
            <div className="space-y-2.5 text-xs text-[#FAF8F5]/60 flex flex-col items-start">
              <Link href="/login" className="hover:text-white transition-colors">{t('nav.certificates')}</Link>
              <Link href="/login" className="hover:text-white transition-colors">{t('nav.verification')}</Link>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-sm tracking-wide">{t('pages.contact')}</h4>
            <div className="space-y-3 text-xs text-[#FAF8F5]/60">
              <div className="flex items-start gap-2.5">
                {/* MapPin SVG */}
                <svg className="w-4 h-4 text-white shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>{t('pages.address')}</span>
              </div>
              <div className="flex items-center gap-2.5">
                {/* Mail SVG */}
                <svg className="w-4 h-4 text-white shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <span>kontak@uinova.ac.id</span>
              </div>
              <div className="flex items-center gap-2.5">
                {/* Phone SVG */}
                <svg className="w-4 h-4 text-white shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
                <span>+62 821 1157 0074</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/5 pt-8 text-center text-[11px] text-[#FAF8F5]/40 font-medium">
          <p>© 2026 UINova. {t('pages.copyright')}</p>
        </div>
      </footer>

    </main>
  );
}