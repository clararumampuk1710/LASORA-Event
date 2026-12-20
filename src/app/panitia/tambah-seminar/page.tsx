"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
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
  const { t } = useLanguage();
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
  const [type, setType] = useState('Seminar');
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
      setErrorMsg(t('pages.panitiaPosterMustBeImage'));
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
        setSuccessMsg(t('pages.panitiaPosterUploaded'));
        setTimeout(() => setSuccessMsg(''), 3000);
        setUploading(false);
        return;
      }
      setErrorMsg(payload?.error || t('pages.panitiaPosterUploadFailed'));
    } catch (err) {
      console.warn("Local poster upload failed, falling back to base64 loader", err);
    }

    // The MySQL image_url column is TEXT, so only small files fit as a data URL.
    if (file.size > 48_000) {
      setErrorMsg(t('pages.panitiaPosterTooLarge'));
      setUploading(false);
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          setErrorMsg(t('pages.panitiaPosterReadFailed'));
          setUploading(false);
          return;
        }
        setImageUrl(reader.result);
        setSuccessMsg(t('pages.panitiaPosterReady'));
        setTimeout(() => setSuccessMsg(''), 3000);
      };
      reader.onerror = () => {
        setErrorMsg(t('pages.panitiaPosterReadFailed'));
        setUploading(false);
      };
      reader.onloadend = () => setUploading(false);
      reader.readAsDataURL(file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? `${t('pages.panitiaPosterLoadFailed')}: ${err.message}` : t('pages.panitiaPosterLoadFailed'));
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
      setErrorMsg(t('pages.panitiaRequiredEventFields'));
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
        ? t('pages.panitiaDraftSaved')
        : t('pages.panitiaEventSubmitted')
      );
      setTimeout(() => { router.push('/panitia/kelola-seminar'); }, 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('pages.genericError'));
    } finally {
      setSaving(false);
    }
  };



  const committeeName = user?.nama || "Dr. Aris Setiawan";
  const committeeInfo = t('pages.panitiaAcademicDean');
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
              <ArrowLeft className="w-4 h-4" /> {t('common.back')}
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
                  alt={t('pages.profileAvatar')}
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
              <p className="text-[8px] font-extrabold tracking-wider text-amber-500 uppercase">🛡️ {t('pages.panitiaAdministrationPortal')}</p>
              <h1 className="text-xl md:text-2xl font-black font-display tracking-tight mt-1">{t('pages.panitiaNewEventTitle')}</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-1">
                {t('pages.panitiaNewEventDescription')}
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
                  ℹ️ {t('pages.panitiaBasicInformation')}
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaEventName')}</label>
                    <input 
                      type="text" 
                      required 
                      maxLength={255}
                      placeholder={t('pages.panitiaEventNamePlaceholder')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaEventTheme')}</label>
                    <input
                      type="text"
                      maxLength={255}
                      placeholder={t('pages.panitiaOptionalTheme')}
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaCategory')}</label>
                      <select 
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                      >
                        <option value="Seminar">{t('pages.panitiaCategorySeminar')}</option>
                        <option value="Webinar">{t('pages.panitiaCategoryWebinar')}</option>
                        <option value="Workshop">{t('pages.panitiaCategoryWorkshop')}</option>
                        <option value="Konferensi">{t('pages.panitiaCategoryConference')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaFaculty')}</label>
                      <select 
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 cursor-pointer"
                      >
                        <option value="Fakultas Sains dan Teknologi">Fakultas Sains dan Teknologi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaStudyProgram')}</label>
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
                  📅 {t('pages.panitiaTimeAndLocation')}
                </h3>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaDate')}</label>
                      <input 
                        type="date" 
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaStartTime')}</label>
                      <input 
                        type="time" 
                        required
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaParticipantQuota')}</label>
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
                      <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaRegistrationFee')}</label>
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
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaRoomLocation')}</label>
                    <input 
                      type="text" 
                      maxLength={255}
                      placeholder={t('pages.panitiaLocationPlaceholder')}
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
                  📄 {t('pages.panitiaEventDetailsSection')}
                </h3>

                <div className="space-y-4">
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-[#062863]">
                    {t('pages.panitiaSpeakerManagedInRundown')}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-gray-700">
                    <input
                      type="checkbox"
                      checked={paperSubmission}
                      onChange={(e) => setPaperSubmission(e.target.checked)}
                    />
                    {t('pages.panitiaOpenPaperSubmission')}
                  </label>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaFullDescription')}</label>
                    <textarea 
                      maxLength={65000}
                      rows={5}
                      placeholder={t('pages.panitiaDescriptionPlaceholder')}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaPosterImageLink')}</label>
                    <input 
                      type="url" 
                      placeholder="https://images.unsplash.com/..."
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full text-xs px-4 py-3.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">{t('pages.panitiaUploadPoster')}</label>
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
                        <p className="text-xs font-bold text-[#062863]">{t('pages.panitiaChoosePosterFile')}</p>
                        <p className="text-[9px] text-gray-400 mt-1">{t('pages.panitiaPosterFormats')}</p>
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
                  👁️ {t('pages.panitiaEventPreview')}
                </h3>

                {/* Mock card matching UINova details card layout */}
                <div className="border border-gray-100 rounded-3xl overflow-hidden bg-[#FAF8F5]/50 shadow-sm flex flex-col">
                  {/* Poster view area */}
                  <div className="h-44 bg-slate-100 flex flex-col items-center justify-center border-b border-gray-100 p-4 text-center relative">
                    {imageUrl ? (
                      <img src={imageUrl} alt={t('pages.panitiaEventPoster')} className="w-full h-full object-cover absolute inset-0" />
                    ) : (
                      <>
                        <span className="bg-[#9A7828] text-white text-[8px] font-extrabold px-2.5 py-0.5 rounded-full absolute top-3 left-3 uppercase tracking-wider">{type === 'Seminar' ? t('pages.panitiaCategorySeminar') : type === 'Webinar' ? t('pages.panitiaCategoryWebinar') : type === 'Workshop' ? t('pages.panitiaCategoryWorkshop') : t('pages.panitiaCategoryConference')}</span>
                        <div className="w-8 h-8 rounded-lg bg-gray-200/80 flex items-center justify-center text-gray-400 mb-2">🖼️</div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{t('pages.panitiaPosterNotUploaded')}</p>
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
                        {title || t('pages.panitiaEventTitlePlaceholder')}
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5 border-t border-b border-gray-100/60 py-3.5">
                      <div className="space-y-1">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><Calendar className="w-3 h-3" /> {t('pages.panitiaDate')}</span>
                        <p className="text-[10px] text-gray-700 font-bold leading-none">{date || '-- / -- / ----'}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[8px] text-gray-400 font-extrabold uppercase flex items-center gap-1"><MapPin className="w-3 h-3" /> {t('pages.panitiaLocation')}</span>
                        <p className="text-[10px] text-gray-700 font-bold leading-none truncate">{location || t('pages.panitiaChooseLocation')}</p>
                      </div>
                    </div>

                    <div className="bg-[#FAF5E6] p-3 rounded-2xl flex items-center gap-2 border border-[#EFE6CE]/50">
                      <div className="w-6 h-6 rounded-lg bg-[#9A7828] flex items-center justify-center text-white shrink-0 text-[10px] font-bold">
                        👤
                      </div>
                      <div>
                        <span className="text-[8px] text-[#9A7828] font-extrabold uppercase tracking-wide">{t('pages.panitiaMainSpeaker')}</span>
                        <p className="text-[10px] font-bold text-[#062863] leading-none">{t('pages.panitiaSetInRundown')}</p>
                      </div>
                    </div>

                    <button 
                      type="button"
                      className="w-full text-center py-3 bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#062863] font-black text-[10px] uppercase rounded-xl transition-all cursor-not-allowed tracking-wider"
                    >
                      {t('pages.panitiaListNow')}
                    </button>
                  </div>
                </div>
              </div>

              {/* WARNING BOX */}
              <div className="bg-amber-50/50 border border-amber-100 rounded-[24px] p-5 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#9A7828] shrink-0 mt-0.5" />
                <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">
                  {t('pages.panitiaPublishWarning')}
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
              {t('pages.panitiaSaveDraft')}
            </button>
            
            <button
              onClick={(e) => handleSubmit(e, false)}
              disabled={saving || uploading}
              className="px-6 py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold rounded-2xl text-xs transition-all shadow-md cursor-pointer uppercase tracking-wider"
            >
              {saving ? t('pages.panitiaProcessing') : t('pages.panitiaPublishEvent')}
            </button>
          </div>

        </main>
      </div>

    </div>
  );
}
