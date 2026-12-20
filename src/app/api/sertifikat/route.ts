import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { CertificateTemplateError, validateCertificateTemplate } from "@/lib/certificatePdf";

export const runtime = "nodejs";

interface SertifikatRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  user_id: string | number | bigint;
  nomor_sertifikat: string;
  file_url: string | null;
  tanggal_terbit: Date | string;
  kegiatan_judul: string | null;
  kegiatan_kategori: string | null;
  kegiatan_tanggal: Date | string | null;
  kegiatan_image_url: string | null;
}

function mapSertifikat(row: SertifikatRow) {
  return {
    id: String(row.id),
    kegiatan_id: String(row.kegiatan_id),
    user_id: String(row.user_id),
    nomor_sertifikat: row.nomor_sertifikat,
    file_url: row.file_url,
    tanggal_terbit:
      row.tanggal_terbit instanceof Date
        ? row.tanggal_terbit.toISOString()
        : String(row.tanggal_terbit),
    kegiatan_judul: row.kegiatan_judul ?? "Sertifikat Kegiatan",
    kegiatan_kategori: row.kegiatan_kategori ?? "Seminar",
    kegiatan_tanggal:
      row.kegiatan_tanggal instanceof Date
        ? row.kegiatan_tanggal.toISOString().slice(0, 10)
        : row.kegiatan_tanggal
          ? String(row.kegiatan_tanggal)
          : "",
    kegiatan_image_url: row.kegiatan_image_url,
  };
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get("kegiatan_id");
    const requestedUserId = searchParams.get("user_id");

    const conditions: string[] = [];
    const params: (string | number | boolean | null)[] = [];

    if (auth.user.role === "mahasiswa") {
      conditions.push("s.user_id = ?");
      params.push(auth.user.id);
    } else if (requestedUserId) {
      conditions.push("s.user_id = ?");
      params.push(requestedUserId);
    }

    if (kegiatanId) {
      conditions.push("s.kegiatan_id = ?");
      params.push(kegiatanId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await db.execute<SertifikatRow[]>(
      `SELECT s.id, s.kegiatan_id, s.user_id, s.nomor_sertifikat, s.file_url, s.tanggal_terbit,
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori,
              k.tanggal AS kegiatan_tanggal, k.image_url AS kegiatan_image_url
       FROM sertifikat s
       LEFT JOIN kegiatan k ON k.id = s.kegiatan_id
       ${whereClause}
       ORDER BY s.tanggal_terbit DESC`,
      params,
    );

    return NextResponse.json({ data: rows.map(mapSertifikat) });
  } catch (error) {
    console.error("MySQL sertifikat list error:", error);
    return NextResponse.json({ error: "Data sertifikat tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data sertifikat tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const kegiatanId =
      typeof record.kegiatan_id === "string" || typeof record.kegiatan_id === "number"
        ? String(record.kegiatan_id).trim()
        : "";
    const targetUserId =
      auth.user.role !== "mahasiswa" &&
      (typeof record.user_id === "string" || typeof record.user_id === "number")
        ? String(record.user_id).trim()
        : auth.user.id;

    if (!kegiatanId) {
      return NextResponse.json({ error: "ID kegiatan wajib diisi." }, { status: 400 });
    }

    const [existingRows] = await db.execute<SertifikatRow[]>(
      `SELECT s.id, s.kegiatan_id, s.user_id, s.nomor_sertifikat, s.file_url, s.tanggal_terbit,
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori,
              k.tanggal AS kegiatan_tanggal, k.image_url AS kegiatan_image_url
       FROM sertifikat s
       LEFT JOIN kegiatan k ON k.id = s.kegiatan_id
       WHERE s.kegiatan_id = ? AND s.user_id = ?
       LIMIT 1`,
      [kegiatanId, targetUserId],
    );

    if (existingRows.length > 0) {
      return NextResponse.json({ data: mapSertifikat(existingRows[0]) });
    }

    const fileUrl =
      typeof record.file_url === "string" ? record.file_url.trim() : "";
    if (!fileUrl) {
      return NextResponse.json(
        { error: "Unggah atau pilih template sertifikat sebelum menerbitkan sertifikat." },
        { status: 400 },
      );
    }
    try {
      await validateCertificateTemplate(fileUrl);
    } catch (error) {
      if (error instanceof CertificateTemplateError) {
        return NextResponse.json({ error: error.message }, { status: error.statusCode });
      }
      throw error;
    }

    const [kRows] = await db.execute<RowDataPacket[]>(
      "SELECT judul FROM kegiatan WHERE id = ? LIMIT 1",
      [kegiatanId],
    );
    if (!kRows[0] || typeof kRows[0].judul !== "string") {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    const kegiatanJudul = kRows[0].judul;
    const nomor = `CERT-FST-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

    const [insertResult] = await db.execute<ResultSetHeader>(
      `INSERT INTO sertifikat (kegiatan_id, user_id, nomor_sertifikat, file_url)
       VALUES (?, ?, ?, ?)`,
      [kegiatanId, targetUserId, nomor, fileUrl],
    );

    await db.execute(
      `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
       VALUES (?, '🎓 Sertifikat Tersedia!', ?, 'sertifikat', 0, '/mahasiswa/sertifikat')`,
      [targetUserId, `Sertifikat "${kegiatanJudul}" sudah terbit dan dapat diunduh.`],
    );

    const [rows] = await db.execute<SertifikatRow[]>(
      `SELECT s.id, s.kegiatan_id, s.user_id, s.nomor_sertifikat, s.file_url, s.tanggal_terbit,
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori,
              k.tanggal AS kegiatan_tanggal, k.image_url AS kegiatan_image_url
       FROM sertifikat s
       LEFT JOIN kegiatan k ON k.id = s.kegiatan_id
       WHERE s.id = ? LIMIT 1`,
      [insertResult.insertId],
    );

    return NextResponse.json(
      { data: rows[0] ? mapSertifikat(rows[0]) : null },
      { status: 201 },
    );
  } catch (error) {
    console.error("MySQL create sertifikat error:", error);
    return NextResponse.json({ error: "Sertifikat gagal diterbitkan." }, { status: 500 });
  }
}
