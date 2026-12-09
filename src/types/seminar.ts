export type SeminarStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'completed';
export type SeminarType = 'Seminar' | 'Webinar' | 'Workshop' | 'Kuliah Umum';

export interface Seminar {
  id: string;
  judul: string;
  deskripsi: string;
  tipe: SeminarType;
  fakultas: string;
  program_studi?: string;
  tanggal: string;
  waktu_mulai: string;
  waktu_selesai: string;
  lokasi: string;
  kuota: number;
  peserta_terdaftar: number;
  poster_url?: string;
  status: SeminarStatus;
  created_by: string;
  created_at: string;
}
