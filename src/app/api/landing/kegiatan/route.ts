import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";

export const runtime = "nodejs";

interface LandingKegiatanRow extends RowDataPacket {
  id: string | number | bigint;
  kategori: string;
  fakultas: string;
  program_studi: string | null;
  judul: string;
  deskripsi: string | null;
  tanggal: string;
  jam: string;
  lokasi: string;
  kuota: number;
  peserta_terdaftar: number;
  image_url: string | null;
  total_pendaftar: number;
}

export async function GET() {
  try {
    const [rows] = await db.execute<LandingKegiatanRow[]>(`
      SELECT k.id, k.kategori, k.fakultas, k.program_studi, k.judul,
             COALESCE(k.deskripsi, '') AS deskripsi,
             DATE_FORMAT(k.tanggal, '%Y-%m-%d') AS tanggal,
             TIME_FORMAT(k.jam, '%H:%i') AS jam, k.lokasi, k.kuota,
             k.peserta_terdaftar, k.image_url,
             (SELECT COUNT(*) FROM pendaftaran p
              WHERE p.kegiatan_id = k.id AND p.status_pendaftaran <> 'ditolak') AS total_pendaftar
      FROM kegiatan k
      WHERE k.status = 'approved'
        AND k.is_draft = 0
        AND k.status_pelaksanaan <> 'selesai'
        AND k.tanggal >= CURDATE()
      ORDER BY total_pendaftar DESC, k.created_at DESC, k.tanggal ASC
      LIMIT 6
    `);

    return NextResponse.json({
      data: rows.map((row) => ({
        id: String(row.id),
        kategori: row.kategori,
        fakultas: row.fakultas,
        program_studi: row.program_studi ?? "",
        judul: row.judul,
        deskripsi: row.deskripsi,
        tanggal: row.tanggal,
        jam: row.jam,
        lokasi: row.lokasi,
        kuota: Number(row.kuota),
        peserta_terdaftar: Number(row.total_pendaftar),
        image_url: row.image_url ?? "",
      })),
    });
  } catch (error) {
    console.error("MySQL landing kegiatan error:", error);
    return NextResponse.json(
      { error: "Kegiatan landing page tidak dapat dimuat." },
      { status: 500 },
    );
  }
}
