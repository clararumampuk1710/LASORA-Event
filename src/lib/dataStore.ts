/**
 * UINova FST — Shared Data Store
 * Single source of truth for all 3 roles.
 * All features are backed by MySQL API routes.
 */
import type {
  Kegiatan,
  KegiatanPelaksanaanStatus,
  KegiatanStatus,
  Pembicara,
  RundownSesi,
} from '@/types/management';

export type {
  Kegiatan,
  KegiatanPelaksanaanStatus,
  KegiatanStatus,
  Pembicara,
  RundownSesi,
} from '@/types/management';

async function managementApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Permintaan pengelolaan gagal.";
    throw new Error(message);
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload)
  ) {
    throw new Error("Respons API kegiatan tidak valid.");
  }
  return payload.data as T;
}

export interface Pendaftaran {
  id: string;
  kegiatan_id: string;
  user_id: string;
  kode_registrasi: string;
  status_pendaftaran: 'menunggu_verifikasi' | 'diterima' | 'ditolak';
  tanggal_daftar: string;
}

export interface QrToken {
  id: string;
  kegiatan_id: string;
  token: string;
  aktif: boolean;
  created_at: string;
}

export interface Absensi {
  id: string;
  kegiatan_id: string;
  user_id: string;
  waktu_scan: string;
  status_kehadiran: 'Hadir' | 'Izin' | 'Alpa';
}

export interface Sertifikat {
  id: string;
  kegiatan_id: string;
  user_id: string;
  nomor_sertifikat: string;
  tanggal_terbit: string;
  // joined fields
  kegiatan_judul?: string;
  kegiatan_kategori?: string;
  kegiatan_tanggal?: string;
  file_url?: string;
}

export interface Notifikasi {
  id: string;
  user_id: string;
  judul: string;
  pesan: string;
  tipe: string;
  dibaca: boolean;
  created_at: string;
  link?: string;
}

// ─── Storage keys ────────────────────────────────────────────────────
export const KEY_KEGIATAN = 'uinova_kegiatan';
export const KEY_PENDAFTARAN = 'uinova_pendaftaran';
export const KEY_QR_TOKENS = 'uinova_qr_tokens';
export const KEY_ABSENSI = 'uinova_absensi';
export const KEY_SERTIFIKAT = 'uinova_sertifikat';
export const KEY_NOTIFIKASI = 'uinova_notifikasi';
export const KEY_USERS = 'uinova_registered_users';
export const KEY_PEMBICARA = 'uinova_pembicara';
export const KEY_RUNDOWN = 'uinova_rundown';

function notifyKegiatanUpdate(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('uinova_kegiatan_updated_at', String(Date.now()));
  window.dispatchEvent(new Event('uinova_kegiatan_update'));
}

// Legacy fixtures retained for non-migrated registration/reporting flows.
const DEFAULT_KEGIATAN_BASE: Array<
  Omit<
    Kegiatan,
    "tema" | "biaya_pendaftaran" | "is_draft" | "status_pelaksanaan" | "pengumpulan_makalah"
  >
> = [
  {
    id: 'evt-001',
    judul: 'Workshop Pengembangan Aplikasi Web Modern dengan Next.js & Supabase',
    deskripsi: 'Workshop praktis untuk mahasiswa yang ingin membangun aplikasi web modern secara end-to-end. Peserta akan belajar membuat frontend dengan Next.js, mengelola database dan autentikasi dengan Supabase, hingga proses deployment ke Vercel.',
    kategori: 'Workshop',
    fakultas: 'FST',
    program_studi: 'Teknik Informatika',
    tanggal: '2026-07-21',
    jam: '09:00 - 12:00 WIB',
    lokasi: 'Auditorium FST Lt. 4, UIN Jakarta',
    kuota: 100,
    peserta_terdaftar: 0,
    narasumber: 'Dr. Ahmad Fauzi, M.Kom',
    image_url: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-002',
    judul: 'Seminar Transformasi Digital & Tata Kelola Sistem Informasi',
    deskripsi: 'Seminar yang membahas bagaimana organisasi merancang strategi transformasi digital serta menerapkan tata kelola sistem informasi yang baik.',
    kategori: 'Seminar',
    fakultas: 'FST',
    program_studi: 'Sistem Informasi',
    tanggal: '2026-07-21',
    jam: '13:00 - 15:30 WIB',
    lokasi: 'Teater FST, UIN Jakarta',
    kuota: 150,
    peserta_terdaftar: 0,
    narasumber: 'Rina Kartika, M.T.I',
    image_url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-003',
    judul: 'Webinar Data Science & Pemodelan Matematika untuk Pengambilan Keputusan',
    deskripsi: 'Webinar daring yang mengupas penerapan konsep matematika dalam data science, mulai dari statistika, aljabar linear, hingga pemodelan prediktif.',
    kategori: 'Webinar',
    fakultas: 'FST',
    program_studi: 'Matematika',
    tanggal: '2026-07-22',
    jam: '09:30 - 11:30 WIB',
    lokasi: 'Online (Zoom Meeting)',
    kuota: 300,
    peserta_terdaftar: 0,
    narasumber: 'Dr. Siti Nurhaliza, M.Si',
    image_url: 'https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-004',
    judul: 'Kuliah Umum Energi Terbarukan & Peran Fisika dalam Transisi Energi Nasional',
    deskripsi: 'Kuliah umum yang membahas peran ilmu fisika dalam pengembangan energi terbarukan seperti surya, angin, dan hidrogen.',
    kategori: 'Kuliah Umum',
    fakultas: 'FST',
    program_studi: 'Fisika',
    tanggal: '2026-07-22',
    jam: '13:00 - 15:00 WIB',
    lokasi: 'Auditorium FST Lt. 4, UIN Jakarta',
    kuota: 200,
    peserta_terdaftar: 0,
    narasumber: 'Prof. Dr. Budi Santoso, M.Sc',
    image_url: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-005',
    judul: 'Seminar Bioteknologi & Inovasi Pertanian Berkelanjutan',
    deskripsi: 'Seminar yang mengupas inovasi bioteknologi dalam mendukung pertanian berkelanjutan dan ketahanan pangan nasional.',
    kategori: 'Seminar',
    fakultas: 'FST',
    program_studi: 'Biologi',
    tanggal: '2026-07-23',
    jam: '09:00 - 11:00 WIB',
    lokasi: 'Ruang Serbaguna FST, Lt. 2',
    kuota: 80,
    peserta_terdaftar: 0,
    narasumber: 'Dr. Rini Fitriani, M.Si',
    image_url: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-006',
    judul: 'Workshop Kimia Komputasi & Simulasi Molekuler',
    deskripsi: 'Workshop mendalami metode komputasi untuk memodelkan reaksi kimia dan interaksi molekuler menggunakan software terkini.',
    kategori: 'Workshop',
    fakultas: 'FST',
    program_studi: 'Kimia',
    tanggal: '2026-07-24',
    jam: '08:00 - 12:00 WIB',
    lokasi: 'Lab Komputer FST, Lt. 3',
    kuota: 50,
    peserta_terdaftar: 0,
    narasumber: 'Dr. Andika Putra, M.T',
    image_url: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-007',
    judul: 'Kuliah Umum Agribisnis Digital & Pemasaran Produk Pertanian Online',
    deskripsi: 'Kuliah umum tentang transformasi agribisnis di era digital dan strategi memasarkan produk pertanian secara online.',
    kategori: 'Kuliah Umum',
    fakultas: 'FST',
    program_studi: 'Agribisnis',
    tanggal: '2026-07-25',
    jam: '10:00 - 12:00 WIB',
    lokasi: 'Aula FST, Lantai 1',
    kuota: 120,
    peserta_terdaftar: 0,
    narasumber: 'Hendra Saputra, S.P, M.M',
    image_url: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
  {
    id: 'evt-008',
    judul: 'Webinar Teknologi Pertambangan & K3 di Industri Mineral',
    deskripsi: 'Webinar tentang penerapan teknologi terkini dalam operasi pertambangan dan pentingnya keselamatan kerja (K3) di industri mineral.',
    kategori: 'Webinar',
    fakultas: 'FST',
    program_studi: 'Teknik Pertambangan',
    tanggal: '2026-07-26',
    jam: '13:00 - 15:00 WIB',
    lokasi: 'Online (Google Meet)',
    kuota: 150,
    peserta_terdaftar: 0,
    narasumber: 'Ir. Fadhil Rahman, M.T',
    image_url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    dibuat_oleh: 'panitia-1',
  },
];

export const DEFAULT_KEGIATAN: Kegiatan[] = DEFAULT_KEGIATAN_BASE.map((kegiatan) => ({
  ...kegiatan,
  tema: kegiatan.judul,
  biaya_pendaftaran: 0,
  is_draft: false,
  status_pelaksanaan: "pendaftaran",
  pengumpulan_makalah: false,
}));

// ─── Helpers ─────────────────────────────────────────────────────────
export function getLS<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export function setLS<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// Seed legacy local account data for non-migrated pages.
export function seedDefaultData(): void {
  if (typeof window === 'undefined') return;

  const existingUsers = getLS<any[]>('uinova_registered_users', []);
  if (existingUsers.length === 0) {
    const seedUsers = [
      { id: '1', nama: "Fattah Syach", nim: "11230001", email: "fattah.syach@uinjkt.ac.id", password: "password123", telp: "081234567801", prodi: "Teknik Informatika", program_studi: "Teknik Informatika", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80" },
      { id: '2', nama: "Muhammad Rizky Pratama", nim: "11230002", email: "rizky.pratama@uinjkt.ac.id", password: "password123", telp: "081234567802", prodi: "Sistem Informasi", program_studi: "Sistem Informasi", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" },
      { id: '3', nama: "Aisyah Ramadhani", nim: "11230003", email: "aisyah.ramadhani@uinjkt.ac.id", password: "password123", telp: "081234567803", prodi: "Matematika", program_studi: "Matematika", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80" },
      { id: '4', nama: "Fajar Nugraha", nim: "11230004", email: "fajar.nugraha@uinjkt.ac.id", password: "password123", telp: "081234567804", prodi: "Fisika", program_studi: "Fisika", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80" },
      { id: '5', nama: "Nabila Putri Maharani", nim: "11230005", email: "nabila.maharani@uinjkt.ac.id", password: "password123", telp: "081234567805", prodi: "Kimia", program_studi: "Kimia", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80" },
      { id: '6', nama: "Dimas Pratama", nim: "11230006", email: "dimas.pratama@uinjkt.ac.id", password: "password123", telp: "081234567806", prodi: "Biologi", program_studi: "Biologi", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" },
      { id: '7', nama: "Siti Khadijah Aulia", nim: "11230007", email: "siti.aulia@uinjkt.ac.id", password: "password123", telp: "081234567807", prodi: "Agribisnis", program_studi: "Agribisnis", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80" },
      { id: '8', nama: "Ahmad Fauzan Ramadhan", nim: "11230008", email: "ahmad.fauzan@uinjkt.ac.id", password: "password123", telp: "081234567808", prodi: "Teknik Pertambangan", program_studi: "Teknik Pertambangan", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&auto=format&fit=crop&q=80" },
      { id: '9', nama: "Shofwatunnisa", nim: "11230009", email: "shofwatunnisa.24@mhs.uinjkt.ac.id", password: "password123", telp: "081234567809", prodi: "Teknik Informatika", program_studi: "Teknik Informatika", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80" },
      { id: '10', nama: "Zara", nim: "11230010", email: "zara@mhs.uinjkt.ac.id", password: "password123", telp: "081234567810", prodi: "Teknik Informatika", program_studi: "Teknik Informatika", fakultas: "Fakultas Sains dan Teknologi", role: "mahasiswa", avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80" },
      
      { id: 'panitia-1', nama: "Raisa Marrie", nim: "19871234", email: "panitia.ti@uinjkt.ac.id", password: "password123", telp: "081234567899", prodi: "Teknik Informatika", program_studi: "Teknik Informatika", fakultas: "Fakultas Sains dan Teknologi", role: "panitia", avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" },
      { id: 'admin-1', nama: "Keifer Watson", nim: "9999", email: "admin@uinova.ac.id", password: "password123", telp: "081234567800", prodi: "Pusat IT", program_studi: "Teknik Informatika", fakultas: "Fakultas Sains dan Teknologi", role: "admin", avatar_url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80" }
    ];
    setLS('uinova_registered_users', seedUsers);
  }
}

// ─── KEGIATAN ────────────────────────────────────────────────────────
export async function getAllKegiatan(scope: "all" | "own" = "all"): Promise<Kegiatan[]> {
  return managementApi<Kegiatan[]>(`/api/kegiatan?scope=${scope}`, { cache: "no-store" });
}

export async function getKegiatanByStatus(
  status: KegiatanStatus | "draft" | "all",
): Promise<Kegiatan[]> {
  const all = await getAllKegiatan();
  if (status === 'all') return all;
  if (status === "draft") return all.filter((kegiatan) => kegiatan.is_draft);
  if (status === "pending") return all.filter((kegiatan) => !kegiatan.is_draft && kegiatan.status === status);
  return all.filter(k => k.status === status);
}

export async function getKegiatanById(id: string): Promise<Kegiatan | null> {
  try {
    return await managementApi<Kegiatan>(`/api/kegiatan/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Kegiatan tidak ditemukan.") return null;
    throw error;
  }
}

export async function createKegiatan(
  data: Omit<
    Kegiatan,
    | "id"
    | "created_at"
    | "status"
    | "status_pelaksanaan"
    | "dibuat_oleh"
    | "peserta_terdaftar"
    | "narasumber"
  >,
): Promise<Kegiatan> {
  const created = await managementApi<Kegiatan>("/api/kegiatan", {
    method: "POST",
    body: JSON.stringify(data),
  });

  notifyKegiatanUpdate();

  try {
    const admins = (await getAllUsers()).filter((user) => user.role === "admin");
    for (const admin of admins) {
      await createNotifikasi(
        admin.id,
        "kegiatan",
        "Kegiatan Baru Menunggu Verifikasi",
        `Kegiatan "${created.judul}" telah diajukan dan menunggu persetujuan.`,
        "/admin/verifikasi",
      );
    }
  } catch (error) {
    console.error("Kegiatan saved, but admin notification failed:", error);
  }

  return created;
}

export async function updateKegiatan(
  id: string,
  updates: Partial<
    Pick<
      Kegiatan,
      | "judul"
      | "tema"
      | "deskripsi"
      | "kategori"
      | "fakultas"
      | "program_studi"
      | "tanggal"
      | "jam"
      | "lokasi"
      | "biaya_pendaftaran"
      | "kuota"
      | "image_url"
      | "pengumpulan_makalah"
      | "is_draft"
      | "status_pelaksanaan"
    >
  >,
): Promise<Kegiatan> {
  return managementApi<Kegiatan>(`/api/kegiatan/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function updateKegiatanStatus(
  id: string,
  status: KegiatanStatus | KegiatanPelaksanaanStatus | "draft",
  panitiId?: string | null,
): Promise<void> {
  const body =
    status === "draft"
      ? { is_draft: true }
      : status === "pendaftaran" || status === "berlangsung" || status === "selesai"
        ? { status_pelaksanaan: status }
        : { status };

  await managementApi<Kegiatan>(`/api/kegiatan/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

  notifyKegiatanUpdate();

  if ((status === "approved" || status === "rejected") && panitiId) {
    const kegiatan = await getKegiatanById(id);
    if (!kegiatan) return;
    try {
      const approved = status === "approved";
      await createNotifikasi(
        panitiId,
        "verifikasi",
        approved ? "✅ Kegiatan Disetujui" : "❌ Kegiatan Ditolak",
        approved
          ? `Kegiatan "${kegiatan.judul}" telah disetujui oleh Admin.`
          : `Kegiatan "${kegiatan.judul}" ditolak oleh Admin.`,
        "/panitia/kelola-seminar",
      );
    } catch (error) {
      console.error("Kegiatan status saved, but notification failed:", error);
    }
  }
}

// ─── PENDAFTARAN ──────────────────────────────────────────────────────
export async function daftarKegiatan(kegiatanId: string, userId: string, _userName: string, _kegiatanTitle: string): Promise<{ success: boolean; kode: string; status: Pendaftaran['status_pendaftaran']; error?: string }> {
  try {
    const data = await managementApi<Pendaftaran>('/api/pendaftaran', {
      method: 'POST',
      body: JSON.stringify({ kegiatan_id: kegiatanId, user_id: userId }),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_notifications_update'));
    }

    return { success: true, kode: data.kode_registrasi, status: data.status_pendaftaran };
  } catch (error) {
    return {
      success: false,
      kode: '',
      status: 'ditolak',
      error: error instanceof Error ? error.message : 'Pendaftaran gagal.',
    };
  }
}

export async function updatePendaftaranStatus(
  id: string,
  status: Pendaftaran['status_pendaftaran'],
): Promise<boolean> {
  try {
    await managementApi<Pendaftaran>('/api/pendaftaran', {
      method: 'PATCH',
      body: JSON.stringify({ id, status_pendaftaran: status }),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_pendaftaran_update'));
    }
    return true;
  } catch {
    return false;
  }
}

export function getPendaftaranByUser(userId: string): Pendaftaran[] {
  return getLS<Pendaftaran[]>(KEY_PENDAFTARAN, []).filter(p => p.user_id === userId);
}

export async function getPendaftaranByUserApi(userId: string): Promise<Pendaftaran[]> {
  try {
    return await managementApi<Pendaftaran[]>(
      `/api/pendaftaran?user_id=${encodeURIComponent(userId)}`,
    );
  } catch {
    return [];
  }
}

export function getPendaftaranByKegiatan(kegiatanId: string): Pendaftaran[] {
  return getLS<Pendaftaran[]>(KEY_PENDAFTARAN, []).filter(p => p.kegiatan_id === kegiatanId);
}

export async function isUserRegistered(kegiatanId: string, userId: string): Promise<boolean> {
  try {
    const rows = await managementApi<Pendaftaran[]>(
      `/api/pendaftaran?kegiatan_id=${encodeURIComponent(kegiatanId)}&user_id=${encodeURIComponent(userId)}`,
    );
    return rows.length > 0;
  } catch {
    return false;
  }

}

export async function getQrTokenForStudent(kegiatanId: string): Promise<string> {
  const data = await managementApi<{ valid: boolean; token?: string }>(
    `/api/absensi/qr?kegiatan_id=${encodeURIComponent(kegiatanId)}`,
  );
  if (!data.token) throw new Error("Token QR kegiatan tidak tersedia.");
  return data.token;
}

// ─── QR TOKENS ───────────────────────────────────────────────────────
export async function generateQrToken(kegiatanId: string): Promise<QrToken> {
  const newToken = await managementApi<QrToken>('/api/absensi/qr', {
    method: 'POST',
    body: JSON.stringify({ kegiatan_id: kegiatanId }),
  });

  if (typeof window !== 'undefined') {
    const existing = getLS<QrToken[]>(KEY_QR_TOKENS, []);
    const updated = existing.map(t => t.kegiatan_id === kegiatanId ? { ...t, aktif: false } : t);
    updated.push(newToken);
    setLS(KEY_QR_TOKENS, updated);
  }

  return newToken;
}

export function getQrToken(kegiatanId: string): QrToken | null {
  const tokens = getLS<QrToken[]>(KEY_QR_TOKENS, []);
  return tokens.find(t => t.kegiatan_id === kegiatanId && t.aktif) || null;
}

export async function validateQrToken(kegiatanId: string, token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await managementApi<{ valid: boolean }>(
      `/api/absensi/qr?kegiatan_id=${encodeURIComponent(kegiatanId)}&token=${encodeURIComponent(token)}`,
    );
    return Boolean(res?.valid);
  } catch {
    return false;
  }
}

// ─── ABSENSI ─────────────────────────────────────────────────────────
export async function recordAbsensi(kegiatanId: string, userId: string, kegiatanTitle: string): Promise<{ success: boolean; error?: string }> {
  try {
    await managementApi<Absensi>('/api/absensi', {
      method: 'POST',
      body: JSON.stringify({
        kegiatan_id: kegiatanId,
        user_id: userId,
        kegiatan_judul: kegiatanTitle,
      }),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_notifications_update'));
    }
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Absensi gagal dicatat.',
    };
  }
}

export function getAbsensiByKegiatan(kegiatanId: string): Absensi[] {
  return getLS<Absensi[]>(KEY_ABSENSI, []).filter(a => a.kegiatan_id === kegiatanId);
}

export async function isUserHadir(kegiatanId: string, userId: string): Promise<boolean> {
  try {
    const rows = await managementApi<Absensi[]>(
      `/api/absensi?kegiatan_id=${encodeURIComponent(kegiatanId)}&user_id=${encodeURIComponent(userId)}`,
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}

export async function getWaktuHadir(kegiatanId: string, userId: string): Promise<string> {
  try {
    const rows = await managementApi<Absensi[]>(
      `/api/absensi?kegiatan_id=${encodeURIComponent(kegiatanId)}&user_id=${encodeURIComponent(userId)}`,
    );
    if (rows[0]?.waktu_scan) {
      return new Date(rows[0].waktu_scan).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    }
  } catch {}
  return '';
}

export async function getAbsensiStats(kegiatanId: string): Promise<{ hadir: number, total: number }> {
  try {
    return await managementApi<{ hadir: number; total: number }>(
      `/api/absensi?stats=true&kegiatan_id=${encodeURIComponent(kegiatanId)}`,
    );
  } catch {
    return { hadir: 0, total: 0 };
  }
}

// ─── SERTIFIKAT ──────────────────────────────────────────────────────
export async function generateSertifikat(
  kegiatanId: string,
  userId: string,
  kegiatanJudul: string,
  templateUrl?: string,
): Promise<{ success: boolean; nomor: string; error?: string }> {
  try {
    const sert = await managementApi<Sertifikat>('/api/sertifikat', {
      method: 'POST',
      body: JSON.stringify({
        kegiatan_id: kegiatanId,
        user_id: userId,
        kegiatan_judul: kegiatanJudul,
        file_url: templateUrl,
      }),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_notifications_update'));
    }
    return { success: true, nomor: sert.nomor_sertifikat };
  } catch (error) {
    return {
      success: false,
      nomor: '',
      error: error instanceof Error ? error.message : 'Sertifikat gagal diterbitkan.',
    };
  }
}

export async function getSertifikatByUser(userId: string): Promise<Sertifikat[]> {
  try {
    return await managementApi<Sertifikat[]>(
      `/api/sertifikat?user_id=${encodeURIComponent(userId)}`,
    );
  } catch {
    return [];
  }
}

export async function getAllPendaftaran(): Promise<Pendaftaran[]> {
  try {
    return await managementApi<Pendaftaran[]>('/api/pendaftaran');
  } catch {
    return [];
  }
}

export async function getAllAbsensi(): Promise<Absensi[]> {
  try {
    return await managementApi<Absensi[]>('/api/absensi');
  } catch {
    return [];
  }
}

export async function getAllSertifikatList(): Promise<Sertifikat[]> {
  try {
    return await managementApi<Sertifikat[]>('/api/sertifikat');
  } catch {
    return [];
  }
}

// ─── NOTIFIKASI ───────────────────────────────────────────────────────
export async function createNotifikasi(userId: string, tipe: string, judul: string, pesan: string, link?: string): Promise<void> {
  try {
    await managementApi<Notifikasi>('/api/notifikasi', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, tipe, judul, pesan, link }),
    });
  } catch (err) {
    console.error('MySQL notifikasi error:', err);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('uinova_notifications_update'));
  }
}

export async function getNotifikasiByUser(userId: string): Promise<Notifikasi[]> {
  try {
    return await managementApi<Notifikasi[]>(
      `/api/notifikasi?user_id=${encodeURIComponent(userId)}`,
    );
  } catch {
    return [];
  }
}

export async function markNotifikasiRead(id: string): Promise<void> {
  try {
    await managementApi<{ updated: boolean }>('/api/notifikasi', {
      method: 'PATCH',
      body: JSON.stringify({ id }),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_notifications_update'));
    }
  } catch {}
}

export function getUnreadNotifCount(userId: string): number {
  return getLS<Notifikasi[]>(KEY_NOTIFIKASI, []).filter(n => n.user_id === userId && !n.dibaca).length;
}

// ─── USERS ───────────────────────────────────────────────────────────
export interface UserProfile {
  id: string;
  nama: string;
  nim?: string;
  email: string;
  program_studi?: string;
  fakultas?: string;
  role: string;
  avatar_url?: string;
  no_telepon?: string;
  status?: string;
}

export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    return await managementApi<UserProfile[]>('/api/users');
  } catch {
    return [];
  }
}

export async function getUserById(id: string): Promise<UserProfile | null> {
  try {
    return await managementApi<UserProfile>(`/api/users/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export async function createUser(params: UserProfile): Promise<boolean> {
  try {
    await managementApi<UserProfile>('/api/users', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return true;
  } catch {
    return false;
  }
}

export async function updateUser(id: string, updates: Partial<UserProfile>): Promise<boolean> {
  try {
    await managementApi<UserProfile>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('uinova_notifications_update'));
    }
    return true;
  } catch {
    return false;
  }
}

export async function deleteKegiatan(id: string): Promise<boolean> {
  await fetch(`/api/kegiatan/${encodeURIComponent(id)}`, { method: "DELETE" }).then(
    async (response) => {
      if (response.ok) return;
      const payload: unknown = await response.json().catch(() => null);
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "Kegiatan gagal dihapus.";
      throw new Error(message);
    },
  );
  return true;
}

// ─── PROFIL PEMBICARA ─────────────────────────────

export async function getAllPembicara(): Promise<Pembicara[]> {
  return managementApi<Pembicara[]>("/api/pembicara", { cache: "no-store" });
}

export async function createPembicara(
  data: Omit<Pembicara, "id" | "created_at" | "updated_at">,
): Promise<Pembicara> {
  return managementApi<Pembicara>("/api/pembicara", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updatePembicara(
  id: string,
  updates: Partial<Omit<Pembicara, "id" | "created_at" | "updated_at">>,
): Promise<Pembicara> {
  return managementApi<Pembicara>(`/api/pembicara/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function deletePembicara(id: string): Promise<void> {
  await managementApi<{ success: boolean }>(`/api/pembicara/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}


// ─── RUNDOWN ACARA ─────────────────────────────────

export async function getRundownByKegiatan(kegiatanId: string): Promise<RundownSesi[]> {
  return managementApi<RundownSesi[]>(
    `/api/rundown?kegiatan_id=${encodeURIComponent(kegiatanId)}`,
    { cache: "no-store" },
  );
}

export async function createRundownSesi(
  data: Omit<RundownSesi, "id" | "created_at" | "updated_at">,
): Promise<RundownSesi> {
  return managementApi<RundownSesi>("/api/rundown", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRundownSesi(
  id: string,
  updates: Partial<Omit<RundownSesi, "id" | "created_at" | "updated_at">>,
): Promise<RundownSesi> {
  return managementApi<RundownSesi>(`/api/rundown/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function deleteRundownSesi(id: string): Promise<void> {
  await managementApi<{ success: boolean }>(`/api/rundown/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

