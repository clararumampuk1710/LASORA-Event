export const FAKULTAS_LIST = [
  'Fakultas Sains dan Teknologi',
  'Fakultas Ekonomi dan Bisnis',
  'Fakultas Ushuluddin',
  'Fakultas Tarbiyah dan Keguruan',
  'Fakultas Syariah dan Hukum',
  'Fakultas Ilmu Dakwah dan Ilmu Komunikasi',
  'Fakultas Adab dan Humaniora',
  'Fakultas Ilmu Sosial dan Ilmu Politik',
  'Fakultas Psikologi',
  'Fakultas Dirasat Islamiyah',
  'Fakultas Kedokteran',
  'Fakultas Ilmu Kesehatan',
];

export const PRODI_MAP: Record<string, string[]> = {
  'Fakultas Sains dan Teknologi': ['Teknik Informatika', 'Sistem Informasi', 'Fisika', 'Matematika', 'Kimia', 'Biologi', 'Agribisnis'],
  'Fakultas Ekonomi dan Bisnis': ['Manajemen', 'Akuntansi', 'Ekonomi Pembangunan', 'Perbankan Syariah'],
  'Fakultas Ushuluddin': ['Ilmu Al-Quran dan Tafsir', 'Studi Agama-Agama', 'Tasawuf dan Psikoterapi'],
  'Fakultas Tarbiyah dan Keguruan': ['Pendidikan Agama Islam', 'Pendidikan Bahasa Inggris', 'Pendidikan Matematika', 'Manajemen Pendidikan'],
  'Fakultas Syariah dan Hukum': ['Ilmu Hukum', 'Hukum Keluarga', 'Perbandingan Mazhab'],
};

export const ROLE_LABELS: Record<string, string> = {
  mahasiswa: 'Mahasiswa',
  panitia: 'Panitia Fakultas',
  admin: 'Administrator',
};

export const SEMINAR_TYPE_COLORS: Record<string, string> = {
  'Seminar': 'bg-red-600',
  'Webinar': 'bg-blue-600',
  'Workshop': 'bg-orange-500',
  'Kuliah Umum': 'bg-purple-600',
};
