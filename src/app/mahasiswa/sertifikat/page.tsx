"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
import { supabase } from '@/lib/supabaseClient';
import MahasiswaSidebar from '@/components/MahasiswaSidebar';
import { useNotifications } from '@/hooks/useNotifications';
import { downloadCertificatePDF } from '@/lib/exportHelpers';
import { getSertifikatByUser, seedDefaultData } from '@/lib/dataStore';

export default function SertifikatSaya() {
  const { user } = useAuth('mahasiswa');
  const { unreadCount } = useNotifications();
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [certificates, setCertificates] = useState<any[]>([]);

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
      seedDefaultData();
      try {
        const data = await getSertifikatByUser(user.id);
        const formatted = data.map((cert) => ({
          id: cert.id,
          title: cert.kegiatan_judul || "Sertifikat Kegiatan",
          number: cert.nomor_sertifikat || "UINOVA-CERT-2026",
          date: cert.tanggal_terbit ? new Date(cert.tanggal_terbit).toLocaleDateString('id-ID', {day:'numeric',month:'long',year:'numeric'}) : "2026",
          image_url: "https://images.unsplash.com/photo-1589330694653-ded6df53f7ec?w=400&auto=format&fit=crop&q=80",
          file_url: cert.file_url || null,
        }));
        setCertificates(formatted);
      } catch (err) {
        console.error(err);
      }
    }

    if (user) {
      fetchCertificates();

      // Subscribe to real-time updates on sertifikat table
      const channel = supabase
        .channel('sertifikat_realtime_mahasiswa')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sertifikat' }, async () => {
          console.log('Realtime change detected in sertifikat table');
          fetchCertificates();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);
  
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleDownload = async (id: string) => {
    const cert = certificates.find(c => c.id === id);
    if (!cert) return;
    setDownloadingId(id);
    try {
      if (cert.file_url && cert.file_url.startsWith('http')) {
        // Real download from Supabase Storage
        const response = await fetch(cert.file_url);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Sertifikat_${cert.title.replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        // Fallback: generate PDF locally
        downloadCertificatePDF(
          studentName,
          user?.nim || '1123012345',
          user?.program_studi || 'Teknik Informatika',
          cert.title,
          `Sertifikat_${cert.title.replace(/\s+/g, '_')}.pdf`
        );
      }
    } catch (err) {
      console.error("Download error:", err);
      // Final fallback
      downloadCertificatePDF(studentName, user?.nim || '1123012345', user?.program_studi || 'Teknik Informatika', cert.title, `Sertifikat_${cert.title.replace(/\s+/g, '_')}.pdf`);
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
  const studentInfo = user?.program_studi ? `${user.program_studi} - ${user.fakultas}` : "Teknik Informatika - Fakultas Sains dan Teknologi";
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
              placeholder="Cari sertifikat..." 
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-6">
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
                  alt="Profile Avatar" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-10 space-y-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#062863] font-display tracking-tight">Sertifikat Saya</h2>
            <p className="text-gray-400 text-xs font-semibold mt-1">
              Kumpulan sertifikat digital dari kegiatan akademik yang telah kamu ikuti. Simpan dan bagikan pencapaian akademikmu dengan mudah.
            </p>
          </div>

          {filteredCertificates.length === 0 ? (
            <div className="text-center bg-white p-12 rounded-[24px] border border-gray-155 shadow-sm space-y-4">
              <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto text-[#062863]">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-base text-[#062863] font-display">Belum Ada Sertifikat</h3>
              <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
                Sertifikat belum ditemukan. Selesaikan seminar atau workshop yang terdaftar untuk mendapatkan sertifikat digital.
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
                        title="Salin Kode Sertifikat"
                      >
                        {copiedId === cert.id ? (
                          <Check className="w-4 h-4 text-emerald-500 animate-scale" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-2">
                      <button 
                        onClick={() => alert('Pratinjau Sertifikat dibuka!')}
                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#9A7828] bg-white text-[#9A7828] hover:bg-[#9A7828]/5 text-[11px] font-bold transition-all cursor-pointer text-center"
                      >
                        Lihat Sertifikat
                      </button>
                      <button 
                        onClick={() => handleDownload(cert.id)}
                        disabled={downloadingId === cert.id}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-[#062863] hover:bg-[#1B2D5B] text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === cert.id ? 'Loading...' : 'Download PDF'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PAGINATION BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100 text-xs font-semibold text-gray-500 bg-white p-5 rounded-2xl shadow-sm">
            <p className="text-[11px] text-gray-400">Menampilkan 4 dari 10 sertifikat</p>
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
