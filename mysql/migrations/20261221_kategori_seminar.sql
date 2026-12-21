ALTER TABLE kegiatan
  MODIFY kategori ENUM(
    'Seminar',
    'Seminar Nasional',
    'Seminar Internasional',
    'Workshop',
    'Webinar',
    'Konferensi'
  ) NOT NULL DEFAULT 'Seminar';
