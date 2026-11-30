import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// 1. Read .env.local dynamically
const envPath = path.resolve('.env.local');
if (!fs.existsSync(envPath)) {
  console.error('Error: File .env.local tidak ditemukan di root folder.');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join('=').trim();
  }
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseAnonKey = env['NEXT_PUBLIC_SUPABASE_ANON_KEY'];

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Error: URL Supabase atau Anon Key tidak ditemukan di .env.local.');
  process.exit(1);
}

// 2. Initialize Supabase
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const testUser = {
  email: 'shofwatunnisa.24@mhs.uinjkt.ac.id',
  password: '123456', // Password default untuk testing
  metadata: {
    nama: 'Shofwatunnisa',
    nim: '11240910000024',
    jenis_kelamin: 'Wanita',
    fakultas: 'Fakultas Sains dan Teknologi',
    program_studi: 'Teknik Informatika',
    role: 'mahasiswa',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
  }
};

async function createTestUser() {
  console.log('Mendaftarkan user ke Supabase Auth...');
  
  // Clean up existing user if any (attempts a fresh register)
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: testUser.email,
    password: testUser.password,
    options: {
      data: testUser.metadata
    }
  });

  if (authError) {
    if (authError.message.includes('User already registered')) {
      console.log('User sudah terdaftar di Supabase Auth. Melanjutkan ke sync database...');
      // We don't have the user ID from auth unless we get it, but we can verify login works.
      // Let's sign in to get the user ID for database entry.
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: testUser.email,
        password: testUser.password
      });
      if (signInError) {
        console.error('Gagal sign in:', signInError.message);
        return;
      }
      await syncUserTable(signInData.user.id);
    } else {
      console.error('Gagal registrasi:', authError.message);
    }
    return;
  }

  if (authData.user) {
    console.log('Berhasil daftar di Supabase Auth! ID:', authData.user.id);
    await syncUserTable(authData.user.id);
  }
}

async function syncUserTable(userId) {
  console.log('Sinkronisasi data profil ke tabel users...');
  try {
    const { error: dbError } = await supabase
      .from('users')
      .upsert({
        id: userId,
        nama: testUser.metadata.nama,
        nim: testUser.metadata.nim,
        fakultas: testUser.metadata.fakultas,
        role: testUser.metadata.role,
        email: testUser.email
      });

    if (dbError) {
      console.warn('Peringatan: Gagal menyimpan ke tabel users (mungkin tabel belum ada/skema berbeda):', dbError.message);
    } else {
      console.log('Berhasil sinkronisasi profil ke tabel users!');
    }
  } catch (err) {
    console.warn('Tabel users tidak dapat diakses, auth metadata akan digunakan sebagai cadangan.');
  }

  console.log('\n======================================================');
  console.log('AKUN HASIL AUTO-REGISTRASI:');
  console.log(`Email   : ${testUser.email}`);
  console.log(`Password: ${testUser.password}`);
  console.log('======================================================');
  console.log('Silakan langsung masuk menggunakan kredensial di atas!');
}

createTestUser();
