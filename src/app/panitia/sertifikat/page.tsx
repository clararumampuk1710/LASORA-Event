"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  Calendar, 
  Users, 
  Send, 
  UploadCloud, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import PanitiaSidebar from '@/components/PanitiaSidebar';
import { 
  getAllKegiatan, 
  getAllUsers, 
  getAllPendaftaran, 
  getAllAbsensi, 
  getAllSertifikatList, 
  seedDefaultData, 
  generateSertifikat, 
  type Kegiatan, 
  type UserProfile, 
  type Pendaftaran, 
  type Absensi, 
  type Sertifikat, 
  getLS, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  getPendaftaranByUser
} from '@/lib/dataStore';

interface Activity {
  id: string;
  title: string;
  category: string;
  date: string;
  participants: number;
  status: 'Selesai' | 'Berlangsung';
  location: string;
  organizer: string;
}

function getStoredTemplateUrl(
  certificates: Sertifikat[],
  activityId: string,
): string {
  return certificates.find(
    (certificate) =>
      certificate.kegiatan_id === activityId &&
      typeof certificate.file_url === "string" &&
      /^\/uploads\/sertifikat\/\d+-[a-f0-9]{8}-[\w-]+\.(?:pdf|png|jpe?g|webp|gif)$/i.test(
        certificate.file_url,
      ),
  )?.file_url ?? "";
}

export default function PanitiaSertifikat() {
  const { user } = useAuth('panitia');
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(85);
  const templateFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedTemplate, setUploadedTemplate] = useState<{
    activityId: string;
    name: string;
    url: string;
  } | null>(null);

  const [distributing, setDistributing] = useState(false);

  const handleDistributeCertificates = async () => {
    if (!selectedActivityId) return;
    const templateUrl =
      uploadedTemplate?.activityId === selectedActivityId
        ? uploadedTemplate.url
        : getStoredTemplateUrl(sertifikats, selectedActivityId);
    if (!templateUrl) {
      alert("Unggah template sertifikat untuk kegiatan ini sebelum menerbitkan sertifikat.");
      return;
    }

    setDistributing(true);
    try {
      // 1. Fetch fresh registrations & check-ins
      const [allP, allA] = await Promise.all([
        getAllPendaftaran(),
        getAllAbsensi()
      ]);
      
      const matchedPendaftaran = allP.filter(p => p.kegiatan_id === selectedActivityId);
      const matchedAbsensi = allA.filter(a => a.kegiatan_id === selectedActivityId);
      
      // Match: registered AND attended
      const eligibleUsers = matchedPendaftaran.filter(p => matchedAbsensi.some(a => a.user_id === p.user_id));
      
      if (eligibleUsers.length === 0) {
        alert("Belum ada peserta yang memenuhi syarat (pendaftaran & absensi hadir).");
        setDistributing(false);
        return;
      }
      
      // 2. Generate certificate for each eligible user
      for (const reg of eligibleUsers) {
        const result = await generateSertifikat(
          selectedActivityId,
          reg.user_id,
          selectedActivity?.title || 'Kegiatan',
          templateUrl,
        );
        if (!result.success) {
          throw new Error(result.error || "Sertifikat gagal diterbitkan.");
        }
      }
      
      // Reload lists
      const sList = await getAllSertifikatList();
      setSertifikats(sList);

      setShowSuccessModal(true);
    } catch (err) {
      console.error("Gagal mendistribusikan sertifikat:", err);
      alert(err instanceof Error ? err.message : "Terjadi kesalahan saat membuat sertifikat.");
    } finally {
      setDistributing(false);
    }
  };

  // Database states
  const [activities, setActivities] = useState<Activity[]>([]);
  const [rawKegiatans, setRawKegiatans] = useState<Kegiatan[]>([]);
  const [pendaftarans, setPendaftarans] = useState<Pendaftaran[]>(() => { try { seedDefaultData(); return getLS(KEY_PENDAFTARAN, []); } catch { return []; } });
  const [absensis, setAbsensis] = useState<Absensi[]>(() => { try { seedDefaultData(); return getLS(KEY_ABSENSI, []); } catch { return []; } });
  const [sertifikats, setSertifikats] = useState<Sertifikat[]>(() => { try { seedDefaultData(); return getLS(KEY_SERTIFIKAT, []); } catch { return []; } });
  
  const handleTemplateFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('folder', 'sertifikat');
    formData.append('file', file);
    const response = await fetch('/api/upload', { method: 'POST', body: formData });
    const payload = await response.json() as { data?: { url?: string }; error?: string };
    if (!response.ok || !payload.data?.url) {
      alert(payload.error || 'Template sertifikat gagal diunggah.');
      return;
    }
    setUploadedTemplate({
      activityId: selectedActivityId,
      name: file.name,
      url: payload.data.url,
    });
  };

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

  useEffect(() => {
    async function loadData() {
      seedDefaultData();
      try {
        const [kList, pList, aList, sList] = await Promise.all([
          getAllKegiatan(),
          Promise.resolve(getAllPendaftaran()),
          Promise.resolve(getAllAbsensi()),
          Promise.resolve(getAllSertifikatList())
        ]);
        setRawKegiatans(kList);
        setPendaftarans(pList);
        setAbsensis(aList);
        setSertifikats(sList);

        const approved = kList.filter(k => k.status === 'approved');
        const formatted: Activity[] = approved.map(k => {
          const attendeeCount = aList.filter(a => a.kegiatan_id === k.id).length;
          return {
            id: k.id,
            title: k.judul,
            category: k.kategori,
            date: k.tanggal ? new Date(k.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'TBD',
            participants: attendeeCount,
            status: 'Selesai',
            location: k.lokasi,
            organizer: 'Fakultas Sains & Teknologi'
          };
        });
        setActivities(formatted);
        if (formatted.length > 0) {
          setSelectedActivityId(formatted[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
              }
    }
    loadData();
  }, []);

  const selectedActivity = activities.find(a => a.id === selectedActivityId) || activities[0];
  const storedTemplateUrl = selectedActivityId
    ? getStoredTemplateUrl(sertifikats, selectedActivityId)
    : "";
  const selectedTemplate =
    uploadedTemplate?.activityId === selectedActivityId
      ? uploadedTemplate
      : storedTemplateUrl
        ? {
            activityId: selectedActivityId,
            name: storedTemplateUrl.split("/").pop() || "Template sertifikat",
            url: storedTemplateUrl,
          }
        : null;
  const filteredActivities = activities.filter((activity) =>
    `${activity.title} ${activity.category} ${activity.location}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase()),
  );


  const committeeName = user?.nama || "Raisa Marrie";
  const committeeInfo = "Panitia FST";
  const committeeAvatar = user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540] relative">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <PanitiaSidebar activeTab="sertifikat" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari kegiatan..." 
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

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
                  alt="Profile Avatar" 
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
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">Kelola Sertifikat</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                Kelola, generate, dan distribusikan sertifikat kegiatan akademik secara otomatis.
              </p>
            </div>
          </div>

          {/* METRIC BOXES ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: rawKegiatans.filter(k => k.status === 'approved').length, label: 'TOTAL KEGIATAN', detail: 'Tahun 2026', icon: '📅' },
              { num: absensis.length, label: 'PESERTA HADIR', detail: 'Real-time database', icon: '👤' },
              { num: sertifikats.length, label: 'SERTIFIKAT DIBUAT', detail: 'Sistem UINova', icon: '✨' },
              { num: sertifikats.length, label: 'TERDISTRIBUSI', detail: 'Terkirim via Portal/Email', icon: '📩' }
            ].map((box, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm flex flex-col justify-center h-[105px]">
                <span className="text-[8px] font-extrabold text-gray-400 tracking-wider uppercase">{box.label}</span>
                <div className="flex items-baseline justify-between mt-2.5">
                  <p className="text-2xl font-black text-[#062863] font-display leading-none">{box.num}</p>
                  <span className="text-[14px]">{box.icon}</span>
                </div>
                <p className="text-[8px] text-gray-400 mt-1 font-bold">{box.detail}</p>
              </div>
            ))}
          </div>

          {/* DYNAMIC PROGRESS TIMELINE STEPS */}
          <div className="bg-white rounded-[24px] border border-gray-150 p-6 flex items-center justify-between shadow-sm overflow-x-auto gap-4">
            {[
              { step: 1, name: 'Pilih Kegiatan' },
              { step: 2, name: 'Upload Template' },
              { step: 3, name: 'Preview Sertifikat' },
              { step: 4, name: 'Generate' },
              { step: 5, name: 'Distribusi' }
            ].map((s, idx) => (
              <React.Fragment key={s.step}>
                <div className="flex items-center gap-3 shrink-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    currentStep === s.step 
                      ? 'bg-[#062863] text-white ring-4 ring-[#062863]/10' 
                      : currentStep > s.step 
                      ? 'bg-emerald-500 text-white' 
                      : 'bg-gray-100 text-gray-400'
                  }`}>
                    {currentStep > s.step ? '✓' : s.step}
                  </div>
                  <span className={`text-[10px] font-bold tracking-wide uppercase ${
                    currentStep === s.step ? 'text-[#062863]' : 'text-gray-400'
                  }`}>{s.name}</span>
                </div>
                {idx < 4 && <div className="h-0.5 w-16 bg-gray-100 shrink-0"></div>}
              </React.Fragment>
            ))}
          </div>

          {/* STEP 1: SELECT ACTIVITY */}
          {currentStep === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* LEFT 2 COLUMNS: TABLE LIST */}
              <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">Pilih Kegiatan</h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                        <th className="py-3">Nama Kegiatan</th>
                        <th className="py-3">Kategori</th>
                        <th className="py-3">Tanggal</th>
                        <th className="py-3">Kehadiran</th>
                        <th className="py-3">Status</th>
                        <th className="py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                      {filteredActivities.map((act) => (
                        <tr key={act.id} className={`hover:bg-gray-50/50 transition-all ${selectedActivityId === act.id ? 'bg-indigo-50/30' : ''}`}>
                          <td className="py-4 font-bold text-[#062863]">{act.title}</td>
                          <td className="py-4">
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[8px] font-black uppercase border border-blue-100">
                              {act.category}
                            </span>
                          </td>
                          <td className="py-4 font-semibold text-[10px] text-gray-500">{act.date}</td>
                          <td className="py-4 text-[#062863] font-bold">{act.participants} Orang</td>
                          <td className="py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase border bg-emerald-50 text-emerald-700 border-emerald-100">
                              {act.status}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            <button 
                              onClick={() => setSelectedActivityId(act.id)}
                              className={`text-[9px] font-extrabold uppercase px-3 py-1.5 rounded-xl cursor-pointer ${
                                selectedActivityId === act.id 
                                  ? 'bg-[#062863] text-white font-bold' 
                                  : 'border border-gray-200 text-gray-500 hover:bg-gray-50 font-bold'
                              }`}
                            >
                              {selectedActivityId === act.id ? 'Terpilih ✓' : 'Pilih'}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {activities.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-6 italic text-gray-400">Tidak ada kegiatan untuk diproses.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* RIGHT 1 COLUMN: PREVIEW PANEL */}
              {selectedActivity && (
                <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm flex flex-col justify-between min-h-[400px]">
                  <div className="space-y-4">
                    <div className="h-44 bg-slate-100 rounded-2xl overflow-hidden relative border border-gray-200">
                      <img 
                        src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80" 
                        alt="Seminar" 
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="text-[8px] text-gray-400 font-extrabold uppercase">Detail Kegiatan</span>
                      <h3 className="font-extrabold text-sm text-[#062863] leading-tight">{selectedActivity.title}</h3>
                      <div className="space-y-1 pt-2 text-[10px] text-gray-600 font-semibold">
                        <p>Kategori: {selectedActivity.category}</p>
                        <p>Penyelenggara: {selectedActivity.organizer}</p>
                        <p>Waktu: {selectedActivity.date}</p>
                        <p>Lokasi: {selectedActivity.location}</p>
                        <p>Hadir: {selectedActivity.participants} Orang</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex gap-2.5 text-blue-700 text-[10px] leading-relaxed mt-4">
                    <AlertCircle className="w-4.5 h-4.5 shrink-0 text-blue-600" />
                    <p>Kegiatan siap diproses untuk pembuatan sertifikat. Pastikan data kehadiran telah divalidasi sebelum melanjutkan.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: UPLOAD TEMPLATE */}
          {currentStep === 2 && selectedActivity && (
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-8">
              
              {/* Event Select Box Info Banner */}
              <div className="bg-[#002D72] text-white p-6 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Kegiatan Terpilih</span>
                  <h4 className="font-extrabold text-sm text-white font-display mt-0.5">{selectedActivity.title}</h4>
                </div>
                <div className="text-right">
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Kehadiran</span>
                  <p className="font-bold text-xs mt-0.5">{selectedActivity.participants} Peserta Hadir</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">Upload Template Sertifikat</h3>
                  <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                    Unggah desain sertifikat yang akan digunakan untuk peserta kegiatan ini.
                  </p>

                  <input 
                    type="file"
                    ref={templateFileInputRef}
                    onChange={handleTemplateFileChange}
                    accept="image/*,application/pdf"
                    className="hidden"
                  />
                  <div 
                    onClick={() => templateFileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 hover:border-[#062863] rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3 bg-slate-50/50 cursor-pointer transition-all hover:bg-slate-100/50"
                  >
                    <UploadCloud className="w-10 h-10 text-gray-400" />
                    <div>
                      <p className="text-xs font-bold text-[#062863]">Tarik dan lepas file di sini atau <span className="text-blue-600 underline">Pilih File</span></p>
                      <p className="text-[9px] text-gray-400 font-semibold mt-1">Format yang didukung: PNG, JPG, PDF (Maksimal 10 MB)</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 flex flex-col justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">Preview Template</h3>
                    
                    <div className="border border-gray-150 rounded-2xl h-48 mt-4 flex items-center justify-center bg-slate-50/50 text-center p-6">
                      {selectedTemplate ? (
                        <div className="space-y-2">
                          <span className="text-3xl">📄</span>
                          <p className="text-xs font-bold text-[#062863]">{selectedTemplate.name}</p>
                          <p className="text-[9px] text-emerald-600 font-extrabold uppercase">Template siap digunakan ✓</p>
                        </div>
                      ) : (
                        <div className="text-gray-400 text-xs font-bold space-y-1">
                          <p>Template belum dipilih</p>
                          <p className="text-[9px] font-medium leading-relaxed">Silakan pilih template dari library atau unggah file baru untuk melihat pratinjau di sini.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PREVIEW CERTIFICATE */}
          {currentStep === 3 && selectedActivity && (
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-8">
              
              <div className="bg-[#002D72] text-white p-6 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Tahap Preview Data</span>
                  <h4 className="font-extrabold text-sm text-white font-display mt-0.5">{selectedActivity.title}</h4>
                </div>
                <div className="text-right">
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Total Peserta</span>
                  <p className="font-bold text-xs mt-0.5">{selectedActivity.participants} Hadir</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Left side: Certificate preview canvas */}
                <div className="border border-gray-200 rounded-2xl p-6 bg-slate-100 relative flex flex-col justify-between min-h-[350px]">
                  <div className="bg-white border border-gray-250 p-8 rounded-xl shadow-sm text-center space-y-4">
                    <span className="text-2xl">🎓</span>
                    <h3 className="text-lg font-black text-[#002D72] font-display">Seminar Nasional</h3>
                    <p className="text-[8px] text-gray-400 uppercase tracking-widest leading-none">Sertifikat Penghargaan</p>
                    <div className="py-2">
                      <p className="text-[9px] text-gray-500 font-semibold">Diberikan kepada:</p>
                      <h4 className="text-xl font-black text-[#062863] font-display mt-1">Sofwa Tunnisa</h4>
                      <p className="text-[9px] text-gray-400 font-bold mt-0.5">NIM: 1123040109</p>
                    </div>
                    <p className="text-[10px] text-slate-700 leading-relaxed font-semibold">
                      Atas partisipasinya sebagai Peserta Terbaik dalam kegiatan <br />
                      <strong className="text-[#062863]">"{selectedActivity.title}"</strong>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <button className="flex items-center gap-1 text-[10px] font-extrabold text-gray-500 hover:text-[#062863] cursor-pointer">
                      <ChevronLeft className="w-4 h-4" /> Sebelumnya
                    </button>
                    <span className="text-[9px] font-bold text-gray-400">Pratinjau Peserta 1 dari {selectedActivity.participants || 1}</span>
                    <button className="flex items-center gap-1 text-[10px] font-extrabold text-gray-500 hover:text-[#062863] cursor-pointer">
                      Berikutnya <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Right side: Validasi data fields */}
                <div className="space-y-6">
                  <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase flex items-center gap-2">
                    📋 Validasi Data
                  </h3>
                  <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                    Sistem telah melakukan pengecekan otomatis terhadap pemetaan data (data mapping) pada template yang Anda unggah.
                  </p>

                  <div className="space-y-3">
                    {[
                      { label: 'Nama ditemukan', stat: 'OK' },
                      { label: 'NIM ditemukan', stat: 'OK' },
                      { label: 'Nama kegiatan ditemukan', stat: 'OK' },
                      { label: 'Semua data valid', stat: 'PASS' }
                    ].map((val, idx) => (
                      <div key={idx} className="bg-blue-50 border border-blue-100 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-bold text-blue-700">
                        <span>{val.label}</span>
                        <span className="bg-[#002D72] text-white px-2 py-0.5 rounded text-[8px] font-black">{val.stat}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* STEP 4: GENERATE PROGRESS */}
          {currentStep === 4 && selectedActivity && (
            <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-8">
              
              <div className="bg-[#002D72] text-white p-6 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Proses Pembuatan</span>
                  <h4 className="font-extrabold text-sm text-white font-display mt-0.5">Generate Sertifikat</h4>
                </div>
                <div className="text-right">
                  <span className="text-[8px] text-white/70 font-extrabold uppercase">Unit Penyelenggara</span>
                  <p className="font-bold text-xs mt-0.5">{selectedActivity.organizer}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                {/* Progress Wheel */}
                <div className="md:col-span-2 border border-gray-150 rounded-2xl p-8 flex flex-col items-center justify-center gap-6 min-h-[300px]">
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    {/* SVG Circle indicator */}
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="80" cy="80" r="70" stroke="#EEF2FF" strokeWidth="12" fill="transparent" />
                      <circle cx="80" cy="80" r="70" stroke="#002D72" strokeWidth="12" fill="transparent" 
                        strokeDasharray={440}
                        strokeDashoffset={440 - (440 * generateProgress) / 100}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-3xl font-black text-[#002D72] font-display">{generateProgress}%</span>
                      <span className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider">PROGRESS</span>
                    </div>
                  </div>

                  <div className="text-center space-y-1.5">
                    <p className="text-xs font-bold text-[#062863]">Status: Processing ({selectedActivity.participants} Sertifikat)</p>
                    <p className="text-[9px] text-gray-400 font-semibold leading-relaxed max-w-sm">
                      Sedang memproses sertifikat peserta. Mohon tunggu beberapa saat. Pastikan koneksi internet Anda stabil untuk menghindari kegagalan sinkronisasi data ke cloud storage.
                    </p>
                  </div>
                </div>

                {/* Right side activity log */}
                <div className="bg-slate-50/50 border border-gray-150 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-[9px] font-black text-[#062863] uppercase">Activity Log</span>
                    <RefreshCw className="w-3.5 h-3.5 text-gray-400 animate-spin" />
                  </div>
                  <div className="space-y-4.5 text-[10px] font-semibold text-gray-600">
                    <p className="text-blue-700">✓ Sertifikat generated 2s ago</p>
                    <p className="text-blue-700">✓ Metadata mapping completed</p>
                    <p className="text-blue-700">✓ System status ok</p>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* STEP 5: DISTRIBUTION OPTIONS */}
          {currentStep === 5 && selectedActivity && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* LEFT 2 COLUMNS: DISTRIBUTION METHODS */}
              <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">Opsi Distribusi Sertifikat</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  
                  {[
                    { title: 'Kirim ke Akun UINova', desc: "Sertifikat otomatis masuk ke menu 'Sertifikat Saya' di portal mahasiswa.", icon: '📁' },
                    { title: 'Kirim Email Otomatis', desc: "Sertifikat dikirim ke email terdaftar peserta dengan template institusi.", icon: '📩' },
                    { title: 'Arsip Fakultas', desc: "Salinan digital tersimpan di cloud storage arsip universitas.", icon: '☁️' },
                    { title: 'Download ZIP', desc: "Unduh seluruh file sertifikat sekaligus dalam format ZIP terkompresi.", icon: '📦' }
                  ].map((card, cIdx) => (
                    <div key={cIdx} className="border border-gray-250 p-5 rounded-2xl hover:border-[#002D72] hover:bg-slate-50/50 transition-all flex flex-col justify-between min-h-[140px] cursor-pointer">
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{card.icon}</span>
                        <input type="checkbox" defaultChecked className="rounded text-[#002D72] focus:ring-[#002D72] w-4 h-4 cursor-pointer" />
                      </div>
                      <div className="space-y-1 mt-4">
                        <p className="font-extrabold text-xs text-[#062863]">{card.title}</p>
                        <p className="text-[10px] text-gray-400 font-semibold leading-relaxed">{card.desc}</p>
                      </div>
                    </div>
                  ))}

                </div>
              </div>

              {/* RIGHT 1 COLUMN: DISTRIBUTION SUMMARY */}
              <div className="bg-white rounded-[32px] border border-gray-150 overflow-hidden shadow-sm flex flex-col justify-between min-h-[350px]">
                <div>
                  <div className="bg-[#002D72] text-white p-6">
                    <h4 className="font-extrabold text-sm font-display text-white">Summary Distribusi</h4>
                    <p className="text-[9px] text-blue-100/90 font-medium mt-0.5">Rincian status pengiriman</p>
                  </div>

                  <div className="p-6 space-y-4 text-xs font-semibold text-gray-600">
                    <div className="flex items-center justify-between">
                      <span>Total Peserta Hadir</span>
                      <span className="font-bold text-[#062863]">{selectedActivity.participants}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Email Valid ✓</span>
                      <span className="font-bold text-[#062863]">{selectedActivity.participants}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Tersimpan di UINova</span>
                      <span className="font-bold text-[#062863]">{selectedActivity.participants}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 border-t border-gray-100 space-y-3">
                  <p className="text-[9px] text-gray-400 font-semibold italic">
                    * Peserta yang hadir akan mendapatkan notifikasi sertifikat di portal mereka.
                  </p>
                  <button 
                    onClick={handleDistributeCertificates}
                    disabled={distributing}
                    className="w-full py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 font-bold disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" /> {distributing ? 'Mengirim...' : 'Distribusikan Sertifikat'}
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* BOTTOM STEP CONTROLLERS ROW */}
          <div className="flex items-center justify-between border-t border-gray-150 pt-6">
            <button 
              onClick={() => {
                if (currentStep > 1) setCurrentStep((prev) => (prev - 1) as any);
              }}
              disabled={currentStep === 1}
              className="px-6 py-2.5 border border-gray-250 text-gray-500 rounded-xl font-extrabold text-xs cursor-pointer hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-bold"
            >
              Kembali
            </button>

            {currentStep < 5 && (
              <button 
                onClick={() => setCurrentStep((prev) => (prev + 1) as any)}
                className="px-6 py-2.5 bg-[#062863] hover:bg-[#1B2D5B] text-white rounded-xl font-extrabold text-xs uppercase tracking-wide cursor-pointer transition-all font-bold"
              >
                Lanjut ke Tahap {currentStep + 1}
              </button>
            )}
          </div>

        </main>
      </div>

      {/* OVERLAY DIALOG / SUCCESS MODAL */}
      {showSuccessModal && selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[32px] border border-gray-100 shadow-2xl p-8 max-w-md w-full text-center space-y-6 animate-scale-up">
            
            {/* Big Terkonfirmasi Logo (Dark Blue Circle) */}
            <div className="w-16 h-16 bg-[#002D72] text-white rounded-full flex items-center justify-center mx-auto shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="font-extrabold text-lg text-[#062863] font-display">Sertifikat Berhasil Didistribusikan!</h3>
              <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                Sebanyak {selectedActivity.participants} sertifikat untuk kegiatan <strong className="text-[#062863]">"{selectedActivity.title}"</strong> telah sukses dikirimkan ke akun UINova masing-masing peserta dan terkirim melalui email institusi secara real-time.
              </p>
            </div>

            <button 
              onClick={() => {
                setShowSuccessModal(false);
                setCurrentStep(1); // Reset back to step 1
              }}
              className="w-full py-3.5 bg-[#002D72] hover:bg-[#1B2D5B] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer tracking-wider font-bold"
            >
              Selesai & Kembali ke Beranda
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
