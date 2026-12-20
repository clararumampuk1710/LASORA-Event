"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Download,
  Copy,
  Check,
  Award,
  Bell,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { getSertifikatByUser, type Sertifikat } from '@/lib/dataStore';

type CertificateCard = Sertifikat & {
  title: string;
  number: string;
  date: string;
  image_url: string;
};

export default function SertifikatSaya() {
  const { user } = useAuth('mahasiswa');
  const { t, language } = useLanguage();
  const { unreadCount } = useNotifications();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [certificates, setCertificates] = useState<CertificateCard[]>([]);
  const [loadError, setLoadError] = useState('');
  const [downloadError, setDownloadError] = useState('');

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

  useEffect(() => {
    async function fetchCertificates() {
      if (!user) return;
      setLoadError('');
      try {
        const data = await getSertifikatByUser(user.id);
        const formatted: CertificateCard[] = data.map((cert) => ({
          id: cert.id,
          kegiatan_id: cert.kegiatan_id,
          user_id: cert.user_id,
          nomor_sertifikat: cert.nomor_sertifikat,
          tanggal_terbit: cert.tanggal_terbit,
          title: cert.kegiatan_judul || t('pages.certificateTitle'),
          number: cert.nomor_sertifikat,
          date: cert.tanggal_terbit ? new Date(cert.tanggal_terbit).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {day:'numeric',month:'long',year:'numeric'}) : "",
          image_url: cert.kegiatan_image_url || "/uploads/landing/fst-seminar.jpg",
          kegiatan_image_url: cert.kegiatan_image_url,
          file_url: cert.file_url || null,
        }));
        setCertificates(formatted);
      } catch (err) {
        console.error(err);
        setLoadError(err instanceof Error ? err.message : "Data sertifikat gagal dimuat.");
      }
    }

    if (user) {
      fetchCertificates();
      const intervalId = setInterval(fetchCertificates, 15000);
      return () => clearInterval(intervalId);
    }
  }, [user, language, t]);
  
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleDownload = async (id: string) => {
    const cert = certificates.find(c => c.id === id);
    if (!cert) return;
    setDownloadingId(id);
    setDownloadError('');
    try {
      const response = await fetch(`/api/sertifikat/${encodeURIComponent(id)}/download`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(payload?.error || "Sertifikat gagal diunduh.");
      }

      if (response.headers.get("content-type")?.split(";")[0] !== "application/pdf") {
        throw new Error("Server tidak mengirimkan file PDF sertifikat.");
      }

      const blob = await response.blob();
      if (blob.size === 0 || (await blob.slice(0, 5).text()) !== "%PDF-") {
        throw new Error("File PDF sertifikat kosong atau tidak valid.");
      }

      const disposition = response.headers.get("content-disposition") || "";
      const encodedFilename = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
      let filename = `Sertifikat_${cert.number}.pdf`;
      if (encodedFilename) {
        try {
          filename = decodeURIComponent(encodedFilename);
        } catch {
          filename = `Sertifikat_${cert.number}.pdf`;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error("Download error:", err);
      setDownloadError(err instanceof Error ? err.message : "Sertifikat gagal diunduh.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };


  const studentName = user?.nama || "Shofwatunnisa";
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : t('pages.defaultStudentInfo');
  const studentAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80";

  const filteredCertificates = certificates.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* SIDEBAR */}
      <MahasiswaSidebar activeTab="sertifikat" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[180px] sm:max-w-xs ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('pages.certificateSearch')}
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
        <main className="p-4 md:p-10 space-y-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">{t('pages.myCertificates')}</h2>
            <p className="text-gray-400 text-sm font-semibold mt-1">
              {t('pages.certificatesDescription')}
            </p>
          </div>

          {(loadError || downloadError) && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
              {downloadError || loadError}
            </p>
          )}

          {filteredCertificates.length === 0 ? (
            <div className="text-center bg-white p-12 rounded-[24px] border border-gray-155 shadow-sm space-y-4">
              <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto text-[#062863]">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-base text-[#062863] font-display">{t('pages.noCertificates')}</h3>
              <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
                {t('pages.noCertificatesDescription')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCertificates.map((cert) => (
                <div 
                  key={cert.id}
                  className="bg-white rounded-[24px] border border-gray-150 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                >
                  {/* Certificate Image Mockup */}
                  <div className="relative h-44 w-full bg-slate-100 border-b border-gray-50 overflow-hidden">
                    <img 
                      src={cert.image_url} 
                      alt={cert.title} 
                      className="w-full h-full object-cover"
                      onError={(event) => {
                        if (!event.currentTarget.src.endsWith("/uploads/landing/fst-seminar.jpg")) {
                          event.currentTarget.src = "/uploads/landing/fst-seminar.jpg";
                        }
                      }}
                    />
                  </div>

                  {/* Card Content */}
                  <div className="p-6 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#9A7828] font-bold block">
                        📅 {cert.date}
                      </span>
                      <h3 className="font-extrabold text-[#062863] text-sm leading-snug line-clamp-2 min-h-[40px]">
                        {cert.title}
                      </h3>
                    </div>

                    {/* Copyable code box */}
                    <div className="flex items-center justify-between bg-gray-50 border border-gray-150 px-4 py-2.5 rounded-xl">
                      <code className="text-[10px] text-gray-500 font-mono font-semibold select-all">
                        {cert.number}
                      </code>
                      <button 
                        onClick={() => handleCopy(cert.id, cert.number)}
                        className="text-gray-400 hover:text-[#062863] transition-colors cursor-pointer"
                        title={t('pages.copyCertificateCode')}
                        aria-label={t('pages.copyCertificateCode')}
                      >
                        {copiedId === cert.id ? (
                          <Check className="w-4 h-4 text-emerald-500 animate-scale" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Actions */}
                    <div className="pt-2">
                      <button 
                        onClick={() => handleDownload(cert.id)}
                        disabled={downloadingId === cert.id}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#062863] hover:bg-[#1B2D5B] text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === cert.id ? t('pages.loading') : t('pages.downloadPdf')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PAGINATION BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100 text-xs font-semibold text-gray-500 bg-white p-5 rounded-2xl shadow-sm">
            <p className="text-[11px] text-gray-400">{t('pages.showingCertificates')}</p>
            <div className="flex items-center gap-2">
              <button 
                className="w-8 h-8 border border-gray-255 hover:bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button className="w-8 h-8 bg-[#062863] text-white rounded-xl flex items-center justify-center font-bold text-[11px]">
                1
              </button>
              <button className="w-8 h-8 hover:bg-gray-50 border border-transparent hover:border-gray-200 rounded-xl flex items-center justify-center font-bold text-[11px]">
                2
              </button>
              <button className="w-8 h-8 hover:bg-gray-50 border border-transparent hover:border-gray-200 rounded-xl flex items-center justify-center font-bold text-[11px]">
                3
              </button>
              <button 
                className="w-8 h-8 border border-gray-255 hover:bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </main>
      </div>

    </div>
  );
}
