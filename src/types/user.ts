export type UserRole = 'mahasiswa' | 'panitia' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  nama: string;
  nim?: string;
  nip?: string;
  fakultas: string;
  program_studi?: string;
  unit_organisasi?: string;
  role: UserRole;
  avatar_url?: string;
  no_telepon?: string;
  created_at?: string;
}
