-- Skema database LASORA untuk Supabase.
-- Jalankan seluruh file ini melalui Supabase Dashboard > SQL Editor.
-- Bucket Storage yang dibuat: poster (publik), makalah (privat), sertifikat (publik).

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  nim TEXT,
  nip TEXT,
  no_telepon TEXT,
  telp TEXT,
  fakultas TEXT NOT NULL DEFAULT '',
  program_studi TEXT,
  unit_organisasi TEXT,
  role TEXT NOT NULL DEFAULT 'mahasiswa'
    CHECK (role IN ('mahasiswa', 'panitia', 'admin')),
  status TEXT NOT NULL DEFAULT 'Aktif',
  avatar_url TEXT,
  jenis_kelamin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS nama TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS nim TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS nip TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS no_telepon TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS telp TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS fakultas TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS program_studi TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS unit_organisasi TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'mahasiswa';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Aktif';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS jenis_kelamin TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS public.kegiatan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul TEXT NOT NULL DEFAULT 'Kegiatan Baru',
  deskripsi TEXT NOT NULL DEFAULT '',
  kategori TEXT NOT NULL DEFAULT 'Seminar',
  fakultas TEXT NOT NULL DEFAULT 'FST',
  program_studi TEXT NOT NULL DEFAULT '',
  tanggal TEXT NOT NULL DEFAULT '',
  jam TEXT NOT NULL DEFAULT '',
  lokasi TEXT NOT NULL DEFAULT '',
  kuota INTEGER NOT NULL DEFAULT 100 CHECK (kuota >= 0),
  peserta_terdaftar INTEGER NOT NULL DEFAULT 0 CHECK (peserta_terdaftar >= 0),
  narasumber TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  dibuat_oleh UUID REFERENCES public.users(id) ON DELETE SET NULL,
  pengumpulan_makalah BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.kegiatan ADD COLUMN IF NOT EXISTS pengumpulan_makalah BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.pendaftaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  kode_registrasi TEXT NOT NULL DEFAULT '',
  tanggal_daftar TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pendaftaran_kegiatan_user_unique UNIQUE (kegiatan_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.absensi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  waktu_scan TIMESTAMPTZ NOT NULL DEFAULT now(),
  status_kehadiran TEXT NOT NULL DEFAULT 'Hadir'
    CHECK (status_kehadiran IN ('Hadir', 'Izin', 'Alpa')),
  CONSTRAINT absensi_kegiatan_user_unique UNIQUE (kegiatan_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.sertifikat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  nomor_sertifikat TEXT NOT NULL DEFAULT '',
  file_url TEXT,
  tanggal_terbit TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sertifikat_kegiatan_user_unique UNIQUE (kegiatan_id, user_id)
);

ALTER TABLE public.sertifikat ADD COLUMN IF NOT EXISTS file_url TEXT;

CREATE TABLE IF NOT EXISTS public.notifikasi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  judul TEXT NOT NULL DEFAULT '',
  pesan TEXT NOT NULL DEFAULT '',
  tipe TEXT NOT NULL DEFAULT 'info',
  dibaca BOOLEAN NOT NULL DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifikasi ADD COLUMN IF NOT EXISTS link TEXT;

CREATE TABLE IF NOT EXISTS public.pembicara (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  foto_url TEXT NOT NULL DEFAULT '',
  institusi TEXT NOT NULL DEFAULT '',
  jabatan TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rundown_sesi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  tanggal DATE NOT NULL,
  waktu_mulai TIME NOT NULL,
  waktu_selesai TIME NOT NULL,
  urutan INTEGER NOT NULL DEFAULT 1 CHECK (urutan > 0),
  pembicara_id UUID REFERENCES public.pembicara(id) ON DELETE SET NULL,
  moderator TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT rundown_waktu_valid CHECK (waktu_selesai > waktu_mulai),
  CONSTRAINT rundown_urutan_unique UNIQUE (kegiatan_id, tanggal, urutan)
);

CREATE TABLE IF NOT EXISTS public.pengumpulan_makalah (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kegiatan_id UUID NOT NULL REFERENCES public.kegiatan(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  judul TEXT NOT NULL DEFAULT '',
  nama_file TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  ukuran_file BIGINT NOT NULL CHECK (ukuran_file > 0 AND ukuran_file <= 20971520),
  status TEXT NOT NULL DEFAULT 'menunggu_review'
    CHECK (status IN ('menunggu_review', 'diterima', 'perlu_revisi')),
  catatan_review TEXT,
  reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pengumpulan_makalah_kegiatan_user_unique UNIQUE (kegiatan_id, user_id),
  CONSTRAINT pengumpulan_makalah_pdf_path CHECK (
    storage_path ~* ('^' || user_id::text || '/' || kegiatan_id::text || '/[^/]+[.]pdf$')
  )
);

CREATE INDEX IF NOT EXISTS kegiatan_status_created_at_idx
  ON public.kegiatan (status, created_at DESC);
CREATE INDEX IF NOT EXISTS pendaftaran_user_id_idx
  ON public.pendaftaran (user_id);
CREATE INDEX IF NOT EXISTS absensi_kegiatan_id_idx
  ON public.absensi (kegiatan_id);
CREATE INDEX IF NOT EXISTS sertifikat_user_id_idx
  ON public.sertifikat (user_id);
CREATE INDEX IF NOT EXISTS notifikasi_user_created_at_idx
  ON public.notifikasi (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS rundown_kegiatan_tanggal_urutan_idx
  ON public.rundown_sesi (kegiatan_id, tanggal, urutan);
CREATE INDEX IF NOT EXISTS pengumpulan_makalah_status_idx
  ON public.pengumpulan_makalah (status, submitted_at DESC);

CREATE OR REPLACE FUNCTION public.is_lasora_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
      AND status = 'Aktif'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_lasora_staff()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = (SELECT auth.uid())
      AND role IN ('admin', 'panitia')
      AND status = 'Aktif'
  );
$$;

CREATE OR REPLACE FUNCTION public.create_lasora_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.users (id, nama, email, nim, no_telepon, telp, fakultas, program_studi, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'nama', NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, ''),
    NULLIF(NEW.raw_user_meta_data ->> 'nim', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'no_telepon', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'telp', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'fakultas', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'program_studi', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'avatar_url', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_lasora ON auth.users;
CREATE TRIGGER on_auth_user_created_lasora
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_lasora_user();

INSERT INTO public.users (id, nama, email)
SELECT
  id,
  COALESCE(raw_user_meta_data ->> 'nama', raw_user_meta_data ->> 'full_name', ''),
  COALESCE(email, '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.protect_lasora_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) = OLD.id
     AND NOT public.is_lasora_admin()
     AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'Hanya admin yang dapat mengubah role atau status pengguna.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_lasora_user_role_trigger ON public.users;
CREATE TRIGGER protect_lasora_user_role_trigger
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.protect_lasora_user_role();

CREATE OR REPLACE FUNCTION public.protect_kegiatan_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_lasora_admin() THEN
    RAISE EXCEPTION 'Hanya admin yang dapat mengubah status persetujuan kegiatan.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_kegiatan_status_trigger ON public.kegiatan;
CREATE TRIGGER protect_kegiatan_status_trigger
  BEFORE UPDATE ON public.kegiatan
  FOR EACH ROW EXECUTE FUNCTION public.protect_kegiatan_status();

CREATE OR REPLACE FUNCTION public.validate_rundown_sesi()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.waktu_selesai <= NEW.waktu_mulai THEN
    RAISE EXCEPTION 'Waktu selesai harus setelah waktu mulai.';
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended(NEW.kegiatan_id::text || ':' || NEW.tanggal::text, 0)
  );

  IF EXISTS (
    SELECT 1
    FROM public.rundown_sesi AS existing
    WHERE existing.kegiatan_id = NEW.kegiatan_id
      AND existing.tanggal = NEW.tanggal
      AND existing.id IS DISTINCT FROM NEW.id
      AND NEW.waktu_mulai < existing.waktu_selesai
      AND NEW.waktu_selesai > existing.waktu_mulai
  ) THEN
    RAISE EXCEPTION 'Jadwal sesi bertabrakan dengan sesi lain.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_rundown_sesi_trigger ON public.rundown_sesi;
CREATE TRIGGER validate_rundown_sesi_trigger
  BEFORE INSERT OR UPDATE ON public.rundown_sesi
  FOR EACH ROW EXECUTE FUNCTION public.validate_rundown_sesi();

CREATE OR REPLACE FUNCTION public.set_pengumpulan_makalah_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.reviewed_at = CASE WHEN NEW.status = 'menunggu_review' THEN NULL ELSE now() END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_pengumpulan_makalah_updated_at_trigger ON public.pengumpulan_makalah;
CREATE TRIGGER set_pengumpulan_makalah_updated_at_trigger
  BEFORE UPDATE ON public.pengumpulan_makalah
  FOR EACH ROW EXECUTE FUNCTION public.set_pengumpulan_makalah_updated_at();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kegiatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pendaftaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.absensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sertifikat ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifikasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pembicara ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rundown_sesi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengumpulan_makalah ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_read ON public.users;
CREATE POLICY users_read ON public.users
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS users_insert_self ON public.users;
CREATE POLICY users_insert_self ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()) AND role = 'mahasiswa' AND status = 'Aktif');
DROP POLICY IF EXISTS users_update_self_or_admin ON public.users;
CREATE POLICY users_update_self_or_admin ON public.users
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_lasora_admin())
  WITH CHECK (id = (SELECT auth.uid()) OR public.is_lasora_admin());

DROP POLICY IF EXISTS kegiatan_read_published_or_owner ON public.kegiatan;
DROP POLICY IF EXISTS kegiatan_approved_read ON public.kegiatan;
CREATE POLICY kegiatan_read_published_or_owner ON public.kegiatan
  FOR SELECT TO anon, authenticated
  USING (
    status = 'approved'
    OR dibuat_oleh = (SELECT auth.uid())
    OR public.is_lasora_admin()
  );
DROP POLICY IF EXISTS kegiatan_insert_staff ON public.kegiatan;
DROP POLICY IF EXISTS kegiatan_insert ON public.kegiatan;
CREATE POLICY kegiatan_insert_staff ON public.kegiatan
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_lasora_staff()
    AND (dibuat_oleh = (SELECT auth.uid()) OR public.is_lasora_admin())
  );
DROP POLICY IF EXISTS kegiatan_update_staff ON public.kegiatan;
DROP POLICY IF EXISTS kegiatan_update ON public.kegiatan;
CREATE POLICY kegiatan_update_staff ON public.kegiatan
  FOR UPDATE TO authenticated
  USING (dibuat_oleh = (SELECT auth.uid()) OR public.is_lasora_admin())
  WITH CHECK (dibuat_oleh = (SELECT auth.uid()) OR public.is_lasora_admin());
DROP POLICY IF EXISTS kegiatan_delete_staff ON public.kegiatan;
DROP POLICY IF EXISTS kegiatan_delete ON public.kegiatan;
CREATE POLICY kegiatan_delete_staff ON public.kegiatan
  FOR DELETE TO authenticated
  USING (dibuat_oleh = (SELECT auth.uid()) OR public.is_lasora_admin());

DROP POLICY IF EXISTS pendaftaran_read_self_or_staff ON public.pendaftaran;
DROP POLICY IF EXISTS pendaftaran_all ON public.pendaftaran;
CREATE POLICY pendaftaran_read_self_or_staff ON public.pendaftaran
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS pendaftaran_insert_self ON public.pendaftaran;
CREATE POLICY pendaftaran_insert_self ON public.pendaftaran
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.kegiatan AS k
      WHERE k.id = kegiatan_id AND k.status = 'approved'
    )
  );
DROP POLICY IF EXISTS pendaftaran_delete_self_or_staff ON public.pendaftaran;
CREATE POLICY pendaftaran_delete_self_or_staff ON public.pendaftaran
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());

DROP POLICY IF EXISTS qr_tokens_read_registered_or_staff ON public.qr_tokens;
DROP POLICY IF EXISTS qr_tokens_all ON public.qr_tokens;
CREATE POLICY qr_tokens_read_registered_or_staff ON public.qr_tokens
  FOR SELECT TO authenticated
  USING (
    public.is_lasora_staff()
    OR EXISTS (
      SELECT 1 FROM public.pendaftaran AS p
      WHERE p.kegiatan_id = qr_tokens.kegiatan_id
        AND p.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS qr_tokens_manage_staff ON public.qr_tokens;
CREATE POLICY qr_tokens_manage_staff ON public.qr_tokens
  FOR ALL TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());

DROP POLICY IF EXISTS absensi_read_self_or_staff ON public.absensi;
DROP POLICY IF EXISTS absensi_all ON public.absensi;
CREATE POLICY absensi_read_self_or_staff ON public.absensi
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS absensi_insert_self ON public.absensi;
CREATE POLICY absensi_insert_self ON public.absensi
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pendaftaran AS p
      WHERE p.kegiatan_id = absensi.kegiatan_id
        AND p.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS absensi_update_staff ON public.absensi;
CREATE POLICY absensi_update_staff ON public.absensi
  FOR UPDATE TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());

DROP POLICY IF EXISTS sertifikat_read_self_or_staff ON public.sertifikat;
DROP POLICY IF EXISTS sertifikat_all ON public.sertifikat;
CREATE POLICY sertifikat_read_self_or_staff ON public.sertifikat
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS sertifikat_manage_staff ON public.sertifikat;
CREATE POLICY sertifikat_manage_staff ON public.sertifikat
  FOR ALL TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());

DROP POLICY IF EXISTS notifikasi_read_self ON public.notifikasi;
DROP POLICY IF EXISTS notifikasi_all ON public.notifikasi;
CREATE POLICY notifikasi_read_self ON public.notifikasi
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS notifikasi_insert_self_or_staff ON public.notifikasi;
CREATE POLICY notifikasi_insert_self_or_staff ON public.notifikasi
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS notifikasi_update_self ON public.notifikasi;
CREATE POLICY notifikasi_update_self ON public.notifikasi
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS pembicara_read_authenticated ON public.pembicara;
CREATE POLICY pembicara_read_authenticated ON public.pembicara
  FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS pembicara_manage_staff ON public.pembicara;
CREATE POLICY pembicara_manage_staff ON public.pembicara
  FOR ALL TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());

DROP POLICY IF EXISTS rundown_read_authenticated ON public.rundown_sesi;
CREATE POLICY rundown_read_authenticated ON public.rundown_sesi
  FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS rundown_manage_staff ON public.rundown_sesi;
CREATE POLICY rundown_manage_staff ON public.rundown_sesi
  FOR ALL TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());

DROP POLICY IF EXISTS makalah_read_owner_or_staff ON public.pengumpulan_makalah;
CREATE POLICY makalah_read_owner_or_staff ON public.pengumpulan_makalah
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_lasora_staff());
DROP POLICY IF EXISTS makalah_insert_owner ON public.pengumpulan_makalah;
CREATE POLICY makalah_insert_owner ON public.pengumpulan_makalah
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'menunggu_review'
    AND reviewer_id IS NULL
    AND catatan_review IS NULL
    AND EXISTS (
      SELECT 1 FROM public.kegiatan AS k
      JOIN public.pendaftaran AS p ON p.kegiatan_id = k.id
      WHERE k.id = pengumpulan_makalah.kegiatan_id
        AND k.pengumpulan_makalah = true
        AND p.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS makalah_update_revision_owner ON public.pengumpulan_makalah;
CREATE POLICY makalah_update_revision_owner ON public.pengumpulan_makalah
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND status = 'perlu_revisi')
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'menunggu_review'
    AND reviewer_id IS NULL
    AND catatan_review IS NULL
    AND EXISTS (
      SELECT 1 FROM public.kegiatan AS k
      JOIN public.pendaftaran AS p ON p.kegiatan_id = k.id
      WHERE k.id = pengumpulan_makalah.kegiatan_id
        AND k.pengumpulan_makalah = true
        AND p.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS makalah_review_staff ON public.pengumpulan_makalah;
CREATE POLICY makalah_review_staff ON public.pengumpulan_makalah
  FOR UPDATE TO authenticated
  USING (public.is_lasora_staff())
  WITH CHECK (public.is_lasora_staff());
DROP POLICY IF EXISTS makalah_delete_staff ON public.pengumpulan_makalah;
CREATE POLICY makalah_delete_staff ON public.pengumpulan_makalah
  FOR DELETE TO authenticated
  USING (public.is_lasora_staff());

GRANT EXECUTE ON FUNCTION public.is_lasora_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_lasora_staff() TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated;
GRANT SELECT ON public.kegiatan TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.kegiatan TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.pendaftaran TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.qr_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.absensi TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sertifikat TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifikasi TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pembicara TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rundown_sesi TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pengumpulan_makalah TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('poster', 'poster', true, 10485760, NULL)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('makalah', 'makalah', false, 20971520, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('sertifikat', 'sertifikat', true, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS poster_read_public ON storage.objects;
CREATE POLICY poster_read_public ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'poster');
DROP POLICY IF EXISTS poster_insert_staff ON storage.objects;
CREATE POLICY poster_insert_staff ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'poster' AND public.is_lasora_staff());
DROP POLICY IF EXISTS poster_update_staff ON storage.objects;
CREATE POLICY poster_update_staff ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'poster' AND public.is_lasora_staff())
  WITH CHECK (bucket_id = 'poster' AND public.is_lasora_staff());
DROP POLICY IF EXISTS poster_delete_staff ON storage.objects;
CREATE POLICY poster_delete_staff ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'poster' AND public.is_lasora_staff());

DROP POLICY IF EXISTS makalah_read_owner_or_staff ON storage.objects;
CREATE POLICY makalah_read_owner_or_staff ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'makalah'
    AND (
      public.is_lasora_staff()
      OR storage.foldername(name)[1] = (SELECT auth.uid())::text
    )
  );
DROP POLICY IF EXISTS makalah_upload_registered_owner ON storage.objects;
CREATE POLICY makalah_upload_registered_owner ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'makalah'
    AND storage.foldername(name)[1] = (SELECT auth.uid())::text
    AND array_length(storage.foldername(name), 1) = 2
    AND lower(storage.extension(name)) = 'pdf'
    AND EXISTS (
      SELECT 1
      FROM public.kegiatan AS k
      JOIN public.pendaftaran AS p ON p.kegiatan_id = k.id
      WHERE k.id::text = storage.foldername(name)[2]
        AND k.pengumpulan_makalah = true
        AND p.user_id = (SELECT auth.uid())
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.pengumpulan_makalah AS m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.kegiatan_id::text = storage.foldername(name)[2]
        AND m.status <> 'perlu_revisi'
    )
  );
DROP POLICY IF EXISTS makalah_replace_revision_owner ON storage.objects;
CREATE POLICY makalah_replace_revision_owner ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'makalah'
    AND storage.foldername(name)[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.pengumpulan_makalah AS m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.kegiatan_id::text = storage.foldername(name)[2]
        AND m.status = 'perlu_revisi'
    )
  )
  WITH CHECK (
    bucket_id = 'makalah'
    AND storage.foldername(name)[1] = (SELECT auth.uid())::text
    AND array_length(storage.foldername(name), 1) = 2
    AND lower(storage.extension(name)) = 'pdf'
    AND EXISTS (
      SELECT 1
      FROM public.kegiatan AS k
      JOIN public.pendaftaran AS p ON p.kegiatan_id = k.id
      WHERE k.id::text = storage.foldername(name)[2]
        AND k.pengumpulan_makalah = true
        AND p.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS makalah_delete_owner_or_staff ON storage.objects;
CREATE POLICY makalah_delete_owner_or_staff ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'makalah'
    AND (
      public.is_lasora_staff()
      OR (
        storage.foldername(name)[1] = (SELECT auth.uid())::text
        AND EXISTS (
          SELECT 1 FROM public.pengumpulan_makalah AS m
          WHERE m.user_id = (SELECT auth.uid())
            AND m.kegiatan_id::text = storage.foldername(name)[2]
            AND m.status = 'perlu_revisi'
        )
      )
    )
  );

DROP POLICY IF EXISTS sertifikat_read_public ON storage.objects;
CREATE POLICY sertifikat_read_public ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'sertifikat');
DROP POLICY IF EXISTS sertifikat_upload_staff ON storage.objects;
CREATE POLICY sertifikat_upload_staff ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sertifikat' AND public.is_lasora_staff());
DROP POLICY IF EXISTS sertifikat_update_staff ON storage.objects;
CREATE POLICY sertifikat_update_staff ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'sertifikat' AND public.is_lasora_staff())
  WITH CHECK (bucket_id = 'sertifikat' AND public.is_lasora_staff());
DROP POLICY IF EXISTS sertifikat_delete_staff ON storage.objects;
CREATE POLICY sertifikat_delete_staff ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'sertifikat' AND public.is_lasora_staff());

-- Promosikan akun panitia/admin secara manual setelah akun tersebut mendaftar:
-- UPDATE public.users SET role = 'panitia' WHERE email = 'panitia@contoh.ac.id';
-- UPDATE public.users SET role = 'admin' WHERE email = 'admin@contoh.ac.id';
