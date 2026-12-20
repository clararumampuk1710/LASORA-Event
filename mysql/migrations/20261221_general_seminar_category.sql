ALTER TABLE kegiatan
  MODIFY COLUMN kategori ENUM(
    'Seminar',
    'Seminar Nasional',
    'Seminar Internasional',
    'Workshop',
    'Webinar',
    'Konferensi'
  ) NOT NULL DEFAULT 'Seminar';
