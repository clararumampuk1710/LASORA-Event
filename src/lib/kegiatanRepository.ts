import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import type { Kegiatan, KegiatanPelaksanaanStatus } from "@/types/management";

export interface KegiatanRow extends RowDataPacket {
  id: string | number | bigint;
  judul: string;
  tema: string;
  deskripsi: string | null;
  kategori: string;
  fakultas: string;
  program_studi: string | null;
  tanggal: string;
  jam: string;
  lokasi: string;
  biaya_pendaftaran: string | number;
  kuota: number;
  peserta_terdaftar: number;
  image_url: string | null;
  status: Kegiatan["status"];
  is_draft: number | boolean;
  status_pelaksanaan: KegiatanPelaksanaanStatus;
  pengumpulan_makalah: number | boolean;
  dibuat_oleh: string | number | bigint | null;
  created_at: Date | string;
  narasumber: string | null;
}

export const SELECT_KEGIATAN = `
  SELECT k.id, k.judul, k.tema, k.deskripsi, k.kategori, k.fakultas,
         k.program_studi, DATE_FORMAT(k.tanggal, '%Y-%m-%d') AS tanggal,
         TIME_FORMAT(k.jam, '%H:%i') AS jam, k.lokasi, k.biaya_pendaftaran,
         k.kuota, k.peserta_terdaftar, k.image_url, k.status, k.is_draft,
         k.status_pelaksanaan, k.pengumpulan_makalah, k.dibuat_oleh, k.created_at,
         COALESCE((
           SELECT p.nama
           FROM rundown_sesi rs
           JOIN pembicara p ON p.id = rs.pembicara_id
           WHERE rs.kegiatan_id = k.id
           ORDER BY rs.tanggal, rs.urutan, rs.waktu_mulai
           LIMIT 1
         ), '') AS narasumber
  FROM kegiatan k
`;

export function mapKegiatan(row: KegiatanRow): Kegiatan {
  return {
    id: String(row.id),
    judul: row.judul,
    tema: row.tema,
    deskripsi: row.deskripsi ?? "",
    kategori: row.kategori,
    fakultas: row.fakultas,
    program_studi: row.program_studi ?? "",
    tanggal: row.tanggal,
    jam: row.jam,
    lokasi: row.lokasi,
    biaya_pendaftaran: Number(row.biaya_pendaftaran),
    kuota: row.kuota,
    peserta_terdaftar: row.peserta_terdaftar,
    narasumber: row.narasumber ?? "",
    image_url: row.image_url ?? "",
    status: row.status,
    is_draft: Boolean(row.is_draft),
    status_pelaksanaan: row.status_pelaksanaan,
    pengumpulan_makalah: Boolean(row.pengumpulan_makalah),
    dibuat_oleh: row.dibuat_oleh === null ? null : String(row.dibuat_oleh),
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

export async function getKegiatanById(id: string): Promise<Kegiatan | null> {
  const [rows] = await db.execute<KegiatanRow[]>(
    `${SELECT_KEGIATAN} WHERE k.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapKegiatan(rows[0]) : null;
}
