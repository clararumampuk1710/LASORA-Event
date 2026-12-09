CREATE TABLE IF NOT EXISTS kegiatan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    judul TEXT NOT NULL DEFAULT 'Kegiatan Baru',
    deskripsi TEXT DEFAULT '',
    kategori TEXT DEFAULT 'Seminar',
    fakultas TEXT DEFAULT 'FST',
    program_studi TEXT DEFAULT '',
    tanggal TEXT DEFAULT '',
    jam TEXT DEFAULT '',
    lokasi TEXT DEFAULT '',
    kuota INT DEFAULT 100,
    peserta_terdaftar INT DEFAULT 0,
    narasumber TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    dibuat_oleh UUID,
    created_at TIMESTAMPTZ DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS pendaftaran (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_id UUID REFERENCES kegiatan(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    kode_registrasi TEXT DEFAULT '',
    tanggal_daftar TIMESTAMPTZ DEFAULT now()
  );

CREATE UNIQUE INDEX IF NOT EXISTS pendaftaran_kegiatan_user_unique ON pendaftaran(kegiatan_id, user_id);

CREATE TABLE IF NOT EXISTS qr_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_id UUID REFERENCES kegiatan(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
    aktif BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
  );

CREATE TABLE IF NOT EXISTS absensi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_id UUID REFERENCES kegiatan(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    waktu_scan TIMESTAMPTZ DEFAULT now(),
    status_kehadiran TEXT DEFAULT 'Hadir'
  );

CREATE UNIQUE INDEX IF NOT EXISTS absensi_kegiatan_user_unique ON absensi(kegiatan_id, user_id);

CREATE TABLE IF NOT EXISTS sertifikat (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_id UUID REFERENCES kegiatan(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    nomor_sertifikat TEXT DEFAULT '',
    tanggal_terbit TIMESTAMPTZ DEFAULT now()
  );

CREATE UNIQUE INDEX IF NOT EXISTS sertifikat_kegiatan_user_unique ON sertifikat(kegiatan_id, user_id);

CREATE TABLE IF NOT EXISTS notifikasi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    judul TEXT DEFAULT '',
    pesan TEXT DEFAULT '',
    tipe TEXT DEFAULT 'info',
    dibaca BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
  );

ALTER TABLE kegiatan ENABLE ROW LEVEL SECURITY;

ALTER TABLE pendaftaran ENABLE ROW LEVEL SECURITY;

ALTER TABLE absensi ENABLE ROW LEVEL SECURITY;

ALTER TABLE sertifikat ENABLE ROW LEVEL SECURITY;

ALTER TABLE notifikasi ENABLE ROW LEVEL SECURITY;

ALTER TABLE qr_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kegiatan_approved_read" ON kegiatan;

CREATE POLICY "kegiatan_approved_read" ON kegiatan FOR SELECT USING (status = 'approved' OR auth.uid() = dibuat_oleh);

DROP POLICY IF EXISTS "kegiatan_insert" ON kegiatan;

CREATE POLICY "kegiatan_insert" ON kegiatan FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "kegiatan_update" ON kegiatan;

CREATE POLICY "kegiatan_update" ON kegiatan FOR UPDATE USING (true);

DROP POLICY IF EXISTS "kegiatan_delete" ON kegiatan;

CREATE POLICY "kegiatan_delete" ON kegiatan FOR DELETE USING (true);

DROP POLICY IF EXISTS "pendaftaran_all" ON pendaftaran;

CREATE POLICY "pendaftaran_all" ON pendaftaran FOR ALL USING (true);

DROP POLICY IF EXISTS "absensi_all" ON absensi;

CREATE POLICY "absensi_all" ON absensi FOR ALL USING (true);

DROP POLICY IF EXISTS "sertifikat_all" ON sertifikat;

CREATE POLICY "sertifikat_all" ON sertifikat FOR ALL USING (true);

DROP POLICY IF EXISTS "notifikasi_all" ON notifikasi;

CREATE POLICY "notifikasi_all" ON notifikasi FOR ALL USING (true);

DROP POLICY IF EXISTS "qr_tokens_all" ON qr_tokens;

CREATE POLICY "qr_tokens_all" ON qr_tokens FOR ALL USING (true);

ALTER TABLE users ADD COLUMN IF NOT EXISTS jenis_kelamin TEXT DEFAULT 'Pria';

ALTER TABLE users ADD COLUMN IF NOT EXISTS no_telepon TEXT DEFAULT '';

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '';

ALTER TABLE users ADD COLUMN IF NOT EXISTS program_studi TEXT DEFAULT '';

ALTER TABLE users ADD COLUMN IF NOT EXISTS fakultas TEXT DEFAULT '';

ALTER TABLE users ADD COLUMN IF NOT EXISTS nim TEXT DEFAULT '';