export type KegiatanStatus = "pending" | "approved" | "rejected";
export type KegiatanPelaksanaanStatus = "pendaftaran" | "berlangsung" | "selesai";

export interface Kegiatan {
  id: string;
  judul: string;
  tema: string;
  deskripsi: string;
  kategori: string;
  fakultas: string;
  program_studi: string;
  tanggal: string;
  jam: string;
  lokasi: string;
  biaya_pendaftaran: number;
  kuota: number;
  peserta_terdaftar: number;
  narasumber: string;
  image_url: string;
  status: KegiatanStatus;
  is_draft: boolean;
  status_pelaksanaan: KegiatanPelaksanaanStatus;
  pengumpulan_makalah: boolean;
  dibuat_oleh: string | null;
  penyelenggara_nama?: string;
  penyelenggara_avatar_url?: string;
  created_at?: string;
}

export interface Pembicara {
  id: string;
  nama: string;
  foto_url: string;
  institusi: string;
  jabatan: string;
  bio: string;
  created_at: string;
  updated_at?: string;
}

export interface RundownSesi {
  id: string;
  kegiatan_id: string;
  judul: string;
  tanggal: string;
  waktu_mulai: string;
  waktu_selesai: string;
  urutan: number;
  pembicara_id: string | null;
  moderator: string;
  created_at: string;
  updated_at?: string;
}
