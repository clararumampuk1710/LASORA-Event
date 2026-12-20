"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Bell, 
  User, 
  Shield, 
  Lock, 
  Mail, 
  Phone, 
  Calendar, 
  PenTool, 
  Activity,
  History,
  CheckCircle,
  FileEdit,
  Trash2
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { updateUser } from '@/lib/dataStore';

export default function AdminProfil() {
  const { user, setUser } = useAuth('admin');
  const router = useRouter();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Form states
  const [name, setName] = useState('Keifer Watson');
  const [email, setEmail] = useState('admin@uinova.ac.id');
  const [phone, setPhone] = useState('+62 812-3456-7890');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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

  // Sync state with loaded user profile if available
  useEffect(() => {
    if (user) {
      setName(user.nama);
      setEmail(user.email);
      if (user.no_telepon) {
        setPhone(user.no_telepon);
      }
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);


  const handleSave = async () => {
    if (!user) return;
    const saved = await updateUser(user.id, {
      nama: name,
      email,
      no_telepon: phone,
      avatar_url: avatarUrl,
    });
    if (!saved) {
      alert('Profil gagal diperbarui.');
      return;
    }
    setUser({ ...user, nama: name, email, no_telepon: phone, avatar_url: avatarUrl });
    alert('Informasi profil berhasil diperbarui!');
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleUpdatePassword = () => {
    if (!newPassword || newPassword !== confirmPassword) {
      alert('Sandi baru tidak cocok atau kosong!');
      return;
    }
    // Update local storage credentials
    if (typeof window !== 'undefined') {
      const localUsersStr = localStorage.getItem('uinova_registered_users');
      const localUsers = localUsersStr ? JSON.parse(localUsersStr) : [];
      const updatedUsers = localUsers.map((u: any) => 
        u.email.toLowerCase() === email.toLowerCase() ? { ...u, password: newPassword } : u
      );
      localStorage.setItem('uinova_registered_users', JSON.stringify(updatedUsers));
    }
    alert('Sandi akun berhasil diperbarui! Anda dapat login menggunakan sandi baru ini.');
    setNewPassword('');
    setConfirmPassword('');
  };

  const adminName = user?.nama || "Keifer Watson";
  const adminInfo = "Admin";
  const adminAvatar = avatarUrl || user?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <AdminSidebar activeTab="profil" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher />
            <button 
              onClick={() => router.push('/admin/notifikasi')}
              className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5 text-gray-500" />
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
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">Profil Admin</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                Kelola informasi akun administrator dan pengaturan keamanan sistem.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* COLUMN 1: PHOTO & SECURITY CARD */}
            <div className="space-y-8">
              
              {/* ADMIN PROFILE CARD */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm flex flex-col items-center justify-between text-center min-h-[300px]">
                <div className="relative w-28 h-28 mt-4">
                  <div className="w-full h-full rounded-full overflow-hidden border-4 border-slate-100 shadow-inner">
                    <img src={adminAvatar} alt="admin photo" className="w-full h-full object-cover" />
                  </div>
                  <label className="absolute bottom-1 right-1 w-7 h-7 bg-[#2B6CB0] text-white rounded-full flex items-center justify-center border border-white text-xs shadow-md cursor-pointer hover:bg-[#1B5C9D] transition-colors">
                    Edit
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  </label>
                </div>

                <div className="space-y-1.5 mt-4">
                  <h3 className="font-extrabold text-sm text-[#062863] font-display">{name}</h3>
                  <p className="text-[10px] text-gray-400 font-semibold">{email}</p>
                  <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-[9px] font-black border border-amber-100 inline-block uppercase tracking-wider">
                    Status: Aktif
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-gray-100 w-full pt-4 mt-6">
                  <div className="space-y-0.5">
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">LEVEL</span>
                    <p className="text-[#062863] text-[10px] font-black leading-none">{adminInfo}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[8px] text-gray-400 font-extrabold uppercase">DIVISI</span>
                    <p className="text-[#062863] text-[10px] font-black leading-none">TI & Akademik</p>
                  </div>
                </div>
              </div>

              {/* KEAMANAN AKUN CARD */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 shadow-sm space-y-4">
                <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">
                  Keamanan Akun
                </h3>

                <div className="space-y-4 pt-2">
                  <div>
                    <label className="block text-[8px] font-extrabold text-gray-400 uppercase tracking-wider mb-2">Password Baru</label>
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full text-xs px-4 py-2.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[8px] font-extrabold text-gray-400 uppercase tracking-wider mb-2">Konfirmasi Password</label>
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full text-xs px-4 py-2.5 border border-gray-200 bg-gray-50/50 rounded-xl focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={handleUpdatePassword}
                    className="w-full py-2.5 bg-gray-250 hover:bg-gray-300 text-[#062863] font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer"
                  >
                    Perbarui Password
                  </button>
                </div>
              </div>

            </div>

            {/* COLUMN 2 & 3: PERSONAL INFO & RECENT LOGS */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* INFORMASI PERSONAL */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-4">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">
                    Informasi Personal
                  </h3>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase flex items-center gap-1">
                    Terdaftar: 12 Jan 2026
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Nama Lengkap</label>
                    <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Email Institusi</label>
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Nomor Telepon</label>
                    <input 
                      type="text" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl focus:border-[#062863] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold text-[#062863] uppercase tracking-wider mb-2">Tanggal Bergabung (Read-only)</label>
                    <input 
                      type="text" 
                      disabled
                      value="12 Januari 2026"
                      className="w-full text-xs px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-400 font-semibold cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-50">
                  <button 
                    onClick={() => router.back()}
                    className="px-5 py-2.5 text-gray-400 hover:text-gray-600 font-extrabold text-xs cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    onClick={handleSave}
                    className="px-6 py-2.5 bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold text-xs uppercase rounded-xl transition-all shadow-md cursor-pointer tracking-wider"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>

              {/* RIWAYAT AKTIVITAS TERBARU */}
              <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <h3 className="font-extrabold text-xs text-[#062863] tracking-wide uppercase">
                    Riwayat Aktivitas Terbaru
                  </h3>
                  <button
                    onClick={() => router.push('/admin/verifikasi')}
                    className="text-[10px] font-bold text-[#2B6CB0] hover:underline cursor-pointer"
                  >
                    Lihat Semua
                  </button>
                </div>

                <div className="space-y-6 pt-2">
                  {[
                    { id: '1', title: 'Berhasil memverifikasi kegiatan "Seminar Internasional ICT"', subtitle: 'Status kegiatan diubah menjadi: Terverifikasi', time: '10 menit yang lalu', icon: <CheckCircle className="w-5 h-5 text-blue-600" />, bg: 'bg-blue-50' },
                    { id: '2', title: 'Memperbarui hak akses pengguna "Rahmat Hidayat"', subtitle: 'Perubahan peran dari Dosen ke Kaprodi.', time: '2 jam yang lalu', icon: <FileEdit className="w-5 h-5 text-indigo-600" />, bg: 'bg-indigo-50' },
                    { id: '3', title: 'Menghapus draf kegiatan "Workshop UI/UX 2026"', subtitle: 'Tindakan permanen dilakukan pada database manajemen kegiatan.', time: 'Kemarin, 14:20', icon: <Trash2 className="w-5 h-5 text-amber-600" />, bg: 'bg-amber-50' }
                  ].map((log) => (
                    <div key={log.id} className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${log.bg} shrink-0 mt-0.5`}>
                        {log.icon}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-black text-[#002D72] leading-snug">{log.title}</p>
                        <p className="text-[10px] text-gray-500 font-medium leading-relaxed">{log.subtitle}</p>
                        <p className="text-[8px] text-gray-400 mt-1 font-semibold">{log.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </main>
      </div>

    </div>
  );
}
