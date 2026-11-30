import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Parse .env.local
const envPath = path.resolve('.env.local');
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

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function probeCertificatesMore() {
  const possibleColumns = [
    'nomor', 'no_sertifikat', 'no', 'certificate_url', 'file', 'pdf', 'pdf_url', 'url_sertifikat', 'file_path', 'sertifikat'
  ];

  console.log('Probing more potential columns for "certificates" table...');
  for (const col of possibleColumns) {
    try {
      const { error } = await supabase
        .from('certificates')
        .select(col)
        .limit(1);
      
      if (!error) {
        console.log(`- Column "${col}": EXISTS`);
      }
    } catch (err) {
      // Ignore
    }
  }
}

probeCertificatesMore();
