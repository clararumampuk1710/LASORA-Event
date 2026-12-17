export type MakalahStatus = "menunggu_review" | "diterima" | "perlu_revisi";

export interface Makalah {
  id: string;
  kegiatan_id: string;
  user_id: string;
  judul: string;
  nama_file: string;
  ukuran_file: number;
  status_review: MakalahStatus;
  catatan_review: string;
  reviewer_id: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  updated_at: string | null;
  nama_peserta?: string;
  email_peserta?: string;
  nim_peserta?: string;
  judul_kegiatan?: string;
  kategori_kegiatan?: string;
  nama_reviewer?: string;
}

export interface MakalahSummary {
  total: number;
  menunggu_review: number;
  diterima: number;
  perlu_revisi: number;
}