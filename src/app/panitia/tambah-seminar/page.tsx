"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { createKegiatan } from '@/lib/dataStore';
import { 
  ArrowLeft, 
  CheckCircle2, 
  UploadCloud, 
  AlertTriangle,
  Calendar,
  MapPin,
  Settings,
  Bell
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';

export default function TambahSeminar() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== 'panitia' && user.role !== 'admin') {
      router.replace('/unauthorized');
    }
  }, [router, user]);

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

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

  // Form States
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Seminar Nasional');
  const [faculty, setFaculty] = useState('Fakultas Sains dan Teknologi');
  const [prodiOpt, setProdiOpt] = useState('Teknik Informatika');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [quota, setQuota] = useState('');
  const [fee, setFee] = useState('0');
  const [paperSubmission, setPaperSubmission] = useState(false);
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('File poster harus berupa gambar.');
      return;
    }

    setUploading(true);
    setErrorMsg('');
    
    // Upload poster to local storage (/api/upload -> public/uploads/poster)
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'poster');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.data?.url) {
        setImageUrl(payload.data.url);
        setSuccessMsg('Poster berhasil diunggah ke server!');
        setTimeout(() => setSuccessMsg(''), 3000);
        setUploading(false);
        return;
      }
      setErrorMsg(payload?.error || 'Gagal mengunggah poster ke server.');
    } catch (err) {
      console.warn("Local poster upload failed, falling back to base64 loader", err);
    }

    // The MySQL image_url column is TEXT, so only small files fit as a data URL.
    if (file.size > 48_000) {
      setErrorMsg('Unggah poster gagal dan ukuran poster terlalu besar untuk disimpan di MySQL. Masukkan URL poster atau pilih gambar di bawah 48 KB.');
      setUploading(false);
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          setErrorMsg('Gagal membaca file poster.');
          setUploading(false);
          return;
        }
        setImageUrl(reader.result);
        setSuccessMsg('Poster siap disimpan bersama data kegiatan.');
        setTimeout(() => setSuccessMsg(''), 3000);
      };
      reader.onerror = () => {
        setErrorMsg('Gagal membaca file poster.');
        setUploading(false);
      };
      reader.onloadend = () => setUploading(false);
      reader.readAsDataURL(file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? `Gagal memuat poster: ${err.message}` : 'Gagal memuat poster.');
      setUploading(false);
    }
  };

  // UI States
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();
    if (!title.trim() || !date || !time) {
      setErrorMsg('Nama, tanggal, dan waktu kegiatan wajib diisi.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await createKegiatan({
        judul: title.trim(),
        tema: theme.trim() || title.trim(),
        deskripsi: description,
        kategori: type,
        fakultas: faculty,
        program_studi: prodiOpt,
        tanggal: date,
        jam: time,
        lokasi: location,
        kuota: parseInt(quota) || 100,
        biaya_pendaftaran: Number(fee) || 0,
        pengumpulan_makalah: paperSubmission,
        image_url: imageUrl,
        is_draft: isDraft,
      });

      setSuccessMsg(isDraft
        ? '✅ Draft kegiatan berhasil disimpan!'
        : `✅ Kegiatan berhasil diajukan ke Admin untuk verifikasi!`
      );
      setTimeout(() => { router.push('/panitia/kelola-seminar'); }, 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setSaving(false);
    }
  };



  const committeeName = user?.nama || "Dr. Aris Setiawan";
  const committeeInfo = "Dekan Akademik";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="tambah" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.push('/panitia/dashboard')}
              className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#062863] transition-all cursor-pointer ml-12 lg:ml-0"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => router.push('/panitia/notifikasi')}
              className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5 text-gray-500" />
            </button>
            <button className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all">
              <Settings className="w-4.5 h-4.5 text-gray-500" />
            </button>

            <div className="flex items-center gap-3 border-l border-gray-150 pl-4">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{committeeName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">{committeeInfo}</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img 
                  src={committeeAvatar} 
                  alt="Profile Avatar" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-8 space-y-8 max-w-7xl">
          
          {/* HERO BANNER */}
          <div className="bg-[#001F54] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden">
            <div className="space-y-1 z-10 relative">
              <p className="text-[8px] font-extrabold tracking-wider text-amber-500 uppercase">🛡️ Portal Administrasi</p>
              <h1 className="text-xl md:text-2xl font-black font-display tracking-tight mt-1">Buat Kegiatan Akademik Baru</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-1">
                Lengkapi detail informasi kegiatan di bawah ini untuk mempublikasikan seminar, workshop, atau simposium akademik Anda ke seluruh ekosistem UINova.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-50 text-red-600 text-xs px-4 py-3.5 rounded-2xl font-semibold border border-red-200">
              ⚠️ {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-3.5 rounded-2xl font-semibold flex items-center gap-2 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {successMsg}
            </div>
          )}

          {/* TWO COLUMNS FORM & PREVIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* LEFT COLUMN: FORM FIELDS */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* SECTION 1: INFORMASI DASAR */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-5">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase flex items-center gap-2">
                  ℹ️ Informasi Dasar
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Nama Kegiatan</label>
                    <input 
                      type="text" 
                      required 
                      maxLength={255}
                      placeholder="Contoh: Simposium Internasional Teknologi Blockchain"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Tema</label>
                    <input
                      type="text"
                      maxLength={255}
                      placeholder="Tema kegiatan (opsional)"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Kategori</label>
                      <select 
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                      >
                        <option value="Seminar Nasional">Seminar Nasional</option>
                        <option value="Seminar Internasional">Seminar Internasional</option>
                        <option value="Webinar">Webinar</option>
                        <option value="Workshop">Workshop</option>
                        <option value="Konferensi">Konferensi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Fakultas</label>
                      <select 
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                      >
                        <option value="Fakultas Sains dan Teknologi">Fakultas Sains dan Teknologi</option>
                        <option value="Fakultas Teknik & Informatika">Fakultas Teknik & Informatika</option>
                        <option value="Fakultas Ekonomi dan Bisnis">Fakultas Ekonomi dan Bisnis</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Program Studi</label>
                      <select 
                        value={prodiOpt}
                        onChange={(e) => setProdiOpt(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                      >
                        <option value="Teknik Informatika">Teknik Informatika</option>
                        <option value="Sistem Informasi">Sistem Informasi</option>
                        <option value="Matematika">Matematika</option>
                        <option value="Fisika">Fisika</option>
                        <option value="Kimia">Kimia</option>
                        <option value="Biologi">Biologi</option>
                        <option value="Agribisnis">Agribisnis</option>
                        <option value="Teknik Pertambangan">Teknik Pertambangan</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: WAKTU & LOKASI */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-5">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase flex items-center gap-2">
                  📅 Waktu & Lokasi
                </h3>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Tanggal</label>
                      <input 
                        type="date" 
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Waktu Mulai</label>
                      <input 
                        type="time" 
                        required
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Kuota Peserta</label>
                      <input 
                        type="number" 
                        min={1}
                        max={4294967295}
                        placeholder="0"
                        value={quota}
                        onChange={(e) => setQuota(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Biaya Pendaftaran</label>
                      <input
                        type="number"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        value={fee}
                        onChange={(e) => setFee(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Lokasi / Ruangan</label>
                    <input 
                      type="text" 
                      maxLength={255}
                      placeholder="Contoh: Gedung Rektorat Lt. 3, Aula Utama"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: DETAIL KEGIATAN */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-5">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase flex items-center gap-2">
                  📄 Detail Kegiatan
                </h3>

                <div className="space-y-4">
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-[#062863]">
                    Narasumber dikelola per sesi melalui menu <strong>Rundown Acara</strong> setelah kegiatan dibuat.
                  </div>

                  <label className="flex items-center gap-2 text-xs text-gray-700">
                    <input
                      type="checkbox"
                      checked={paperSubmission}
                      onChange={(e) => setPaperSubmission(e.target.checked)}
                    />
                    Membuka pengumpulan makalah
                  </label>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Deskripsi Lengkap</label>
                    <textarea 
                      maxLength={65000}
                      rows={5}
                      placeholder="Jelaskan tujuan, materi, dan manfaat kegiatan ini..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Link Gambar Poster</label>
                    <input 
                      type="url" 
                      placeholder="https://images.unsplash.com/..."
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Upload Poster Kegiatan</label>
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-3 bg-[#FAF8F5]/30 cursor-pointer hover:bg-[#FAF8F5]/80 hover:border-[#062863]/30 transition-all"
                    >
                      <div className="w-12 h-12 bg-[#EEF2FF] rounded-xl flex items-center justify-center text-[#062863]">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#062863]">Klik untuk memilih file poster</p>
                        <p className="text-[9px] text-gray-400 mt-1">Format: JPG, PNG, atau GIF (Maks. 5MB)</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: PREVIEW PANEL */}
            <div className="space-y-6">
              
              {/* LIVE PREVIEW BOX */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm space-y-6">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase flex items-center gap-1.5">
                  👁️ Pratinjau Kegiatan
                </h3>

                {/* Mock card matching UINova details card layout */}
                <div className="border border-gray-100 rounded-3xl overflow-hidden bg-[#FAF8F5]/50 shadow-sm flex flex-col">
                  {/* Poster view area */}
                  <div className="h-44 bg-slate-100 flex flex-col items-center justify-center border-b border-gray-100 p-4 text-center relative">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Poster preview" className="w-full h-full object-cover absolute inset-0" />
                    ) : (
                      <>
                        <span className="bg-[#9A7828] text-white text-[8px] font-extrabold px-2.5 py-0.5 rounded-full absolute top-3 left-3 uppercase tracking-wider">{type}</span>
                        <div className="w-8 h-8 rounded-lg bg-gray-200/80 flex items-center justify-center text-gray-400 mb-2">🖼️</div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Poster Belum Diunggah</p>
                      </>
                    )}
                  </div>

                  {/* Text details area */}
                  <div className="p-5 space-y-4">
                    <div className="space-y-1">
                      <p className="text-[8px] font-extrabold text-[#9A7828] uppercase tracking-wider flex items-center gap-1">
                        🏢 {faculty}
                      </p>
                      <h4 className="text-sm font-black text-[#062863] leading-snug font-display">
                        {title || 'Judul Kegiatan Muncul di Sini'}
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5 border-t border-b border-gray-100/60 py-3.5">
                      <div className="space-y-1">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><Calendar className="w-3 h-3" /> Tanggal</span>
                        <p className="text-[10px] text-gray-700 font-bold leading-none">{date || '-- / -- / ----'}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><MapPin className="w-3 h-3" /> Lokasi</span>
                        <p className="text-[10px] text-gray-700 font-bold leading-none truncate">{location || 'Pilih Lokasi'}</p>
                      </div>
                    </div>

                    <div className="bg-[#FAF5E6] p-3 rounded-2xl flex items-center gap-2 border border-[#EFE6CE]/50">
                      <div className="w-6 h-6 rounded-lg bg-[#9A7828] flex items-center justify-center text-white shrink-0 text-[10px] font-bold">
                        👤
                      </div>
                      <div>
                        <span className="text-[8px] text-[#9A7828] font-extrabold uppercase tracking-wide">Narasumber Utama</span>
                        <p className="text-[10px] font-bold text-[#062863] leading-none">Atur di Rundown Acara</p>
                      </div>
                    </div>

                    <button 
                      type="button"
                      className="w-full text-center py-3 bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#062863] font-black text-[10px] uppercase rounded-xl transition-all cursor-not-allowed tracking-wider"
                    >
                      Daftar Sekarang
                    </button>
                  </div>
                </div>
              </div>

              {/* WARNING BOX */}
              <div className="bg-amber-50/50 border border-amber-100 rounded-[24px] p-5 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#9A7828] shrink-0 mt-0.5" />
                <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">
                  Pastikan semua data sudah sesuai sebelum melakukan publikasi akhir. Pengajuan yang dipublikasikan akan melalui proses verifikasi oleh Dekan Akademik terlebih dahulu.
                </p>
              </div>

            </div>

          </div>

          {/* ACTION BUTTONS FOOTER */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-100">
            <button
              onClick={(e) => handleSubmit(e, true)}
              disabled={saving || uploading}
              className="px-6 py-3 border border-gray-200 bg-white hover:bg-gray-50 text-[#062863] font-extrabold rounded-2xl text-xs transition-all shadow-sm cursor-pointer"
            >
              Simpan Draft
            </button>
            
            <button
              onClick={(e) => handleSubmit(e, false)}
              disabled={saving || uploading}
              className="px-6 py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold rounded-2xl text-xs transition-all shadow-md cursor-pointer uppercase tracking-wider"
            >
              {saving ? 'Memproses...' : 'Publikasikan Kegiatan'}
            </button>
          </div>

        </main>
      </div>

    </div>
  );
}
