ALTER TABLE kegiatan
  ADD COLUMN is_draft TINYINT(1) NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN status_pelaksanaan ENUM('pendaftaran', 'berlangsung', 'selesai')
    NOT NULL DEFAULT 'pendaftaran' AFTER is_draft;
