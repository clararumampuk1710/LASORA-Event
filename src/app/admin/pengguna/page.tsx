"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search, 
  Bell, 
  ChevronDown, 
  Users, 
  GraduationCap, 
  Building2, 
  Activity,
  RotateCcw,
  Plus,
  Edit,
  UserCheck,
  UserX,
  X,
  Check,
  Mail,
  User as UserIcon,
  BookOpen
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { downloadCSV } from '@/lib/exportHelpers';
import { 
  getAllUsers, 
  seedDefaultData, 
  createUser, 
  updateUser, 
  createNotifikasi, 
  getLS, 
  type UserProfile, 
  KEY_KEGIATAN, 
  KEY_PENDAFTARAN, 
  KEY_ABSENSI, 
  KEY_SERTIFIKAT, 
  DEFAULT_KEGIATAN, 
  getPendaftaranByUser
} from '@/lib/dataStore';
import { useNotifications } from '@/hooks/useNotifications';

export default function AdminPengguna() {
  const { user: currentAdmin, loading } = useAuth('admin');
  const router = useRouter();
  const { unreadCount } = useNotifications();

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'semua' | 'mahasiswa' | 'panitia' | 'admin'>('semua');

  // Database states
  const [usersList, setUsersList] = useState<UserProfile[]>(() => { try { seedDefaultData(); return getLS('uinova_registered_users', []); } catch { return []; } });
  
  // Filters
  const [selectedProdi, setSelectedProdi] = useState('Semua Program Studi');
  const [selectedStatus, setSelectedStatus] = useState('Semua Status');
  const [searchQuery, setSearchQuery] = useState('');

  // Form Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  // Form inputs
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formNim, setFormNim] = useState('');
  const [formProdi, setFormProdi] = useState('Teknik Informatika');
  const [formFakultas, setFormFakultas] = useState('Fakultas Sains dan Teknologi');
  const [formRole, setFormRole] = useState<'mahasiswa' | 'panitia' | 'admin'>('mahasiswa');
  const [formStatus, setFormStatus] = useState('Aktif');
  
  // Feedback states
  const [btnLoading, setBtnLoading] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uinova_admin_sidebar_collapsed');
      setIsSidebarCollapsed(stored === 'true');
      const handleToggle = () => setIsSidebarCollapsed(localStorage.getItem('uinova_admin_sidebar_collapsed') === 'true');
      window.addEventListener('uinova_admin_sidebar_toggle', handleToggle);
      return () => window.removeEventListener('uinova_admin_sidebar_toggle', handleToggle);
    }
  }, []);

  const loadUserData = async () => {
    seedDefaultData();
    const uList = await getAllUsers();
    setUsersList(uList);
      };

  useEffect(() => {
    loadUserData();
  }, []);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast({ show: false, msg: '', type: 'success' }), 3000);
  };


  const prodisList = [
    'Teknik Informatika',
    'Sistem Informasi',
    'Matematika',
    'Fisika',
    'Biologi',
    'Kimia',
    'Agribisnis',
    'Teknik Pertambangan'
  ];

  // Filtering
  const filteredUsers = usersList.filter(u => {
    // Role filter
    if (activeTab !== 'semua' && u.role !== activeTab) return false;

    // Prodi filter
    if (selectedProdi !== 'Semua Program Studi' && u.program_studi !== selectedProdi) return false;

    // Status filter
    if (selectedStatus !== 'Semua Status' && u.status !== selectedStatus) return false;

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = u.nama.toLowerCase().includes(q);
      const emailMatch = u.email.toLowerCase().includes(q);
      const nimMatch = u.nim ? u.nim.includes(q) : false;
      if (!nameMatch && !emailMatch && !nimMatch) return false;
    }

    return true;
  });

  const handleResetFilters = () => {
    setSelectedProdi('Semua Program Studi');
    setSelectedStatus('Semua Status');
    setSearchQuery('');
  };

  // Actions
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail) {
      showToast('Nama dan Email wajib diisi', 'error');
      return;
    }
    setBtnLoading(true);
    try {
      const newId = `user-${Date.now()}`;
      const success = await createUser({
        id: newId,
        nama: formName,
        email: formEmail,
        nim: formNim || undefined,
        program_studi: formProdi,
        fakultas: formFakultas,
        role: formRole,
        status: formStatus,
        avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80`
      });

      if (success) {
        showToast('Pengguna baru berhasil ditambahkan!', 'success');
        setShowAddModal(false);
        // Clear form
        setFormName('');
        setFormEmail('');
        setFormNim('');
        loadUserData();
      } else {
        showToast('Gagal menambahkan pengguna', 'error');
      }
    } catch (err) {
      showToast('Terjadi kesalahan', 'error');
    } finally {
      setBtnLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setBtnLoading(true);
    try {
      const roleChanged = selectedUser.role !== formRole;
      const success = await updateUser(selectedUser.id, {
        nama: formName,
        nim: formNim || undefined,
        role: formRole,
        program_studi: formProdi,
        status: formStatus
      });

      if (success) {
        showToast('Data pengguna berhasil diperbarui!', 'success');
        if (roleChanged) {
          // Notify the user whose role changed
          await createNotifikasi(
            selectedUser.id,
            'sistem',
            'Perubahan Hak Akses Akun 🔑',
            `Akses akun Anda telah diubah menjadi "${formRole.toUpperCase()}". Perubahan ini berlaku pada sesi masuk Anda berikutnya.`,
            `/${formRole}/dashboard`
          );
        }
        setShowEditModal(false);
        loadUserData();
      } else {
        showToast('Gagal memperbarui data pengguna', 'error');
      }
    } catch (err) {
      showToast('Terjadi kesalahan', 'error');
    } finally {
      setBtnLoading(false);
    }
  };

  const handleToggleStatus = async (user: UserProfile) => {
    const nextStatus = user.status === 'Aktif' ? 'Inaktif' : 'Aktif';
    try {
      const success = await updateUser(user.id, { status: nextStatus });
      if (success) {
        showToast(`Akun ${user.nama} berhasil ${nextStatus === 'Aktif' ? 'diaktifkan' : 'dinonaktifkan'}!`, 'success');
        loadUserData();
      } else {
        showToast('Gagal mengubah status akun', 'error');
      }
    } catch (err) {
      showToast('Terjadi kesalahan', 'error');
    }
  };

  const openEditModal = (u: UserProfile) => {
    setSelectedUser(u);
    setFormName(u.nama);
    setFormEmail(u.email);
    setFormNim(u.nim || '');
    setFormProdi(u.program_studi || 'Teknik Informatika');
    setFormRole(u.role as any);
    setFormStatus(u.status || 'Aktif');
    setShowEditModal(true);
  };

  const totalMahasiswa = usersList.filter(u => u.role === 'mahasiswa').length;
  const totalPanitia = usersList.filter(u => u.role === 'panitia').length;
  const totalAdmin = usersList.filter(u => u.role === 'admin').length;
  const totalAktif = usersList.filter(u => u.status === 'Aktif').length;

  const adminName = currentAdmin?.nama || "Keifer Watson";
  const adminAvatar = currentAdmin?.avatar_url || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80";

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      
      {/* COLLAPSIBLE SIDEBAR */}
      <AdminSidebar activeTab="pengguna" />

      {/* CONTENT WRAPPER */}
      <div className={`w-full flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'lg:pl-20 pl-0' : 'lg:pl-68 pl-0'}`}>
        
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="relative w-full max-w-[220px] sm:max-w-md ml-12 lg:ml-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mahasiswa, NIM, atau prodi..." 
              className="w-full rounded-full border border-gray-250 bg-gray-50/50 py-2.5 pl-10 pr-4 text-[11px] focus:border-[#062863] focus:bg-white focus:outline-none transition-all text-gray-800"
            />
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher />
            <button 
              onClick={() => router.push('/admin/notifikasi')}
              className="relative rounded-full p-2 text-gray-400 hover:bg-gray-50 transition-all cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5 text-gray-500" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <div 
              onClick={() => router.push('/admin/profil')}
              className="flex items-center gap-3 border-l border-gray-150 pl-4 cursor-pointer hover:opacity-85 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-[#062863] font-display leading-tight">{adminName}</p>
                <p className="text-[8px] text-gray-400 font-extrabold uppercase tracking-wider">Admin</p>
              </div>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border border-gray-200 shadow-sm bg-slate-100">
                <img src={adminAvatar} alt="Profile Avatar" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="p-4 md:p-8 space-y-8 max-w-7xl">
          
          {/* TOAST NOTIFICATION */}
          {toast.show && (
            <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3.5 rounded-2xl shadow-xl text-xs font-black uppercase tracking-wider text-white transition-all transform translate-y-0 ${
              toast.type === 'success' ? 'bg-emerald-600 border border-emerald-500' : 'bg-red-600 border border-red-500'
            }`}>
              {toast.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
              {toast.msg}
            </div>
          )}

          {/* HERO BANNER CARD */}
          <div className="bg-[#002D72] text-white p-8 md:p-10 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1 z-10 relative">
              <h1 className="text-2xl font-black font-display tracking-tight leading-none">Kelola Pengguna</h1>
              <p className="text-xs text-white/80 leading-relaxed font-medium mt-2">
                Tambah pengguna baru, sesuaikan hak akses, ubah program studi, dan atur status aktif/nonaktif akun.
              </p>
            </div>
            
            <button 
              onClick={() => {
                setFormName('');
                setFormEmail('');
                setFormNim('');
                setFormProdi('Teknik Informatika');
                setFormRole('mahasiswa');
                setFormStatus('Aktif');
                setShowAddModal(true);
              }}
              className="bg-[#2B6CB0] hover:bg-[#1B5C9D] text-white font-extrabold px-6 py-3.5 rounded-2xl text-[11px] uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer shrink-0 z-10"
            >
              <Plus className="w-4.5 h-4.5" /> Tambah Pengguna
            </button>
          </div>

          {/* TABS SELECTOR */}
          <div className="flex items-center gap-6 border-b border-gray-100">
            {[
              { id: 'semua', label: 'Semua', count: usersList.length },
              { id: 'mahasiswa', label: 'Mahasiswa', count: totalMahasiswa },
              { id: 'panitia', label: 'Panitia', count: totalPanitia },
              { id: 'admin', label: 'Admin', count: totalAdmin }
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-3 text-xs font-bold transition-all cursor-pointer relative ${activeTab === tab.id ? 'text-[#062863]' : 'text-gray-400'}`}
              >
                {tab.label} <span className={`text-[10px] px-2 py-0.5 rounded-full ml-1 font-black ${activeTab === tab.id ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-400'}`}>{tab.count}</span>
                {activeTab === tab.id && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#062863]"></span>}
              </button>
            ))}
          </div>

          {/* DYNAMIC STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: totalMahasiswa, label: 'TOTAL MAHASISWA', icon: <GraduationCap className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
              { num: totalPanitia, label: 'TOTAL PANITIA', icon: <Building2 className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50' },
              { num: totalAdmin, label: 'TOTAL ADMINISTRATOR', icon: <UserIcon className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' },
              { num: totalAktif, label: 'AKUN AKTIF', icon: <Activity className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' }
            ].map((stat, idx) => (
              <div 
                key={idx} 
                className="bg-white p-6 rounded-[24px] border border-gray-150 shadow-sm flex flex-col justify-between hover:shadow-md transition-all h-[115px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-extrabold text-gray-400 tracking-wider leading-none uppercase">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.bg} shrink-0`}>
                    {stat.icon}
                  </div>
                </div>
                
                <div className="flex items-end justify-between mt-3">
                  <p className="text-2xl font-black text-[#062863] font-display leading-none">{stat.num}</p>
                </div>
              </div>
            ))}
          </div>

          {/* FILTER CONTROLS BOX */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">Pilihan Prodi</label>
                <select 
                  value={selectedProdi}
                  onChange={(e) => setSelectedProdi(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="Semua Program Studi">Semua Program Studi</option>
                  {prodisList.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <div className="relative">
                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-1.5 font-bold">Status Akun</label>
                <select 
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="appearance-none w-full text-xs px-4 py-2.5 border border-gray-250 bg-gray-50/50 rounded-xl focus:outline-none cursor-pointer text-[#062863] font-bold"
                >
                  <option value="Semua Status">Semua Status</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Inaktif">Inaktif</option>
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-9 pointer-events-none" />
              </div>

              <button 
                onClick={handleResetFilters}
                className="w-full py-2.5 border border-gray-250 hover:bg-gray-50 text-[#062863] font-extrabold text-[10px] uppercase rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filter
              </button>
            </div>
          </div>

          {/* USER TABLE LIST */}
          <div className="bg-white rounded-[32px] border border-gray-150 p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-gray-50 pb-2">
              <h3 className="font-extrabold text-sm text-[#062863] tracking-wide uppercase">Daftar {activeTab.toUpperCase()} Terdaftar</h3>
              <button 
                onClick={() => downloadCSV(
                  filteredUsers,
                  ['nama', 'nim', 'email', 'program_studi', 'role', 'status'],
                  `Daftar_Pengguna_${activeTab}_UINova.csv`
                )}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider flex items-center gap-1 cursor-pointer shadow-sm font-bold"
              >
                Ekspor CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[9px] pb-3">
                    <th className="py-3">Nama Lengkap & Email</th>
                    <th className="py-3">NIM / ID</th>
                    <th className="py-3">Program Studi</th>
                    <th className="py-3">Role</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-600 font-medium">
                  {filteredUsers.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/50 transition-all">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-200 bg-slate-100 shrink-0">
                            <img src={row.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'} alt="avatar" className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="font-bold text-[#062863] text-xs leading-none">{row.nama}</p>
                            <span className="text-[8px] text-gray-400 font-semibold leading-none mt-1 inline-block">{row.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 font-semibold text-[10px] text-gray-500">{row.nim || '-'}</td>
                      <td className="py-4">
                        <span className="text-[10px] text-[#062863] font-bold leading-none">{row.program_studi || 'Pusat FST'}</span>
                      </td>
                      <td className="py-4">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                          row.role === 'admin' ? 'bg-amber-100 text-amber-800' : row.role === 'panitia' ? 'bg-indigo-100 text-indigo-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {row.role}
                        </span>
                      </td>
                      <td className="py-4">
                        <span className="flex items-center gap-1.5 text-xs text-gray-600 font-semibold">
                          <span className={`w-2 h-2 rounded-full inline-block ${row.status === 'Aktif' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                          {row.status || 'Aktif'}
                        </span>
                      </td>
                      <td className="py-4 text-right space-x-2">
                        <button 
                          onClick={() => openEditModal(row)}
                          className="text-[10px] font-extrabold text-[#2B6CB0] hover:underline cursor-pointer inline-flex items-center gap-0.5"
                        >
                          <Edit className="w-3 h-3" /> Edit
                        </button>
                        <button 
                          onClick={() => handleToggleStatus(row)}
                          className={`text-[10px] font-extrabold hover:underline cursor-pointer inline-flex items-center gap-0.5 ${
                            row.status === 'Aktif' ? 'text-red-600' : 'text-emerald-600'
                          }`}
                        >
                          {row.status === 'Aktif' ? (
                            <>
                              <UserX className="w-3 h-3" /> Nonaktifkan
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3" /> Aktifkan
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-gray-400 font-semibold italic">
                        🔍 Data tidak ditemukan
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </main>
      </div>

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-[32px] w-full max-w-lg p-6 md:p-8 space-y-6 shadow-2xl relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-50 transition-all text-gray-400"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-black text-[#062863] font-display flex items-center gap-2">
              <Plus className="w-5 h-5" /> Tambah Pengguna Baru
            </h2>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Nama Lengkap</label>
                <div className="relative">
                  <input 
                    type="text" 
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Contoh: Fattah Syach"
                    className="w-full text-xs px-4 py-2.5 pl-10 border border-gray-250 rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold"
                  />
                  <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Email Resmi</label>
                <div className="relative">
                  <input 
                    type="email" 
                    required
                    value={formEmail}
                    onChange={e => setFormEmail(e.target.value)}
                    placeholder="nama@uinjkt.ac.id"
                    className="w-full text-xs px-4 py-2.5 pl-10 border border-gray-250 rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold"
                  />
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">NIM / ID Pegawai</label>
                  <input 
                    type="text" 
                    value={formNim}
                    onChange={e => setFormNim(e.target.value)}
                    placeholder="Contoh: 11230009"
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Hak Akses (Role)</label>
                  <select 
                    value={formRole}
                    onChange={e => setFormRole(e.target.value as any)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    <option value="mahasiswa">Mahasiswa</option>
                    <option value="panitia">Panitia</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Program Studi</label>
                  <select 
                    value={formProdi}
                    onChange={e => setFormProdi(e.target.value)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    {prodisList.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Status Akun</label>
                  <select 
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Inaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                disabled={btnLoading}
                className="w-full py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 font-bold disabled:opacity-50 mt-4"
              >
                {btnLoading ? 'Menyimpan...' : 'Simpan Pengguna'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-[32px] w-full max-w-lg p-6 md:p-8 space-y-6 shadow-2xl relative">
            <button 
              onClick={() => setShowEditModal(false)}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-50 transition-all text-gray-400"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-black text-[#062863] font-display flex items-center gap-2">
              <Edit className="w-5 h-5" /> Edit Data Pengguna
            </h2>

            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Nama Lengkap</label>
                <div className="relative">
                  <input 
                    type="text" 
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    className="w-full text-xs px-4 py-2.5 pl-10 border border-gray-250 rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold"
                  />
                  <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Email Resmi (Tidak dapat diubah)</label>
                <div className="relative">
                  <input 
                    type="email" 
                    disabled
                    value={formEmail}
                    className="w-full text-xs px-4 py-2.5 pl-10 border border-gray-200 bg-gray-50 rounded-xl text-gray-450 font-bold opacity-75"
                  />
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">NIM / ID Pegawai</label>
                  <input 
                    type="text" 
                    value={formNim}
                    onChange={e => setFormNim(e.target.value)}
                    placeholder="Contoh: 11230009"
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Hak Akses (Role)</label>
                  <select 
                    value={formRole}
                    onChange={e => setFormRole(e.target.value as any)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    <option value="mahasiswa">Mahasiswa</option>
                    <option value="panitia">Panitia</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Program Studi</label>
                  <select 
                    value={formProdi}
                    onChange={e => setFormProdi(e.target.value)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    {prodisList.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Status Akun</label>
                  <select 
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value)}
                    className="w-full text-xs px-4 py-2.5 border border-gray-250 bg-white rounded-xl focus:border-[#062863] focus:outline-none transition-all text-gray-800 font-bold cursor-pointer"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Inaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                disabled={btnLoading}
                className="w-full py-3 bg-[#062863] hover:bg-[#1B2D5B] text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 font-bold disabled:opacity-50 mt-4"
              >
                {btnLoading ? 'Memperbarui...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
