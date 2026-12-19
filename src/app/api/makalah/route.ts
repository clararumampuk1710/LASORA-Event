import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireApiUser } from "@/lib/apiAuth";
import { db } from "@/lib/db";
import { getKegiatanById } from "@/lib/kegiatanRepository";
import {
  getMakalahById,
  getMakalahRowByKegiatanAndUser,
  isNumericId,
  isPdfBuffer,
  isValidMakalahStatus,
  mapMakalah,
  MAX_MAKALAH_SIZE_BYTES,
  removeMakalahPdfFile,
  sanitizeFileName,
  saveMakalahPdfFile,
  SELECT_MAKALAH,
  summarizeMakalah,
  type MakalahRow,
} from "@/lib/makalahRepository";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get("kegiatan_id")?.trim() || "";
    const statusReview = searchParams.get("status_review")?.trim() || "";

    const conditions: string[] = [];
    const params: string[] = [];

    if (auth.user.role === "mahasiswa") {
      conditions.push("pm.user_id = ?");
      params.push(String(auth.user.id));
    }

    if (kegiatanId) {
      if (!isNumericId(kegiatanId)) {
        return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
      }
      conditions.push("pm.kegiatan_id = ?");
      params.push(kegiatanId);
    }

    if (statusReview) {
      if (!isValidMakalahStatus(statusReview)) {
        return NextResponse.json({ error: "Status review tidak valid." }, { status: 400 });
      }
      conditions.push("pm.status_review = ?");
      params.push(statusReview);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await db.execute<MakalahRow[]>(
      `${SELECT_MAKALAH} ${whereClause} ORDER BY pm.submitted_at DESC, pm.id DESC`,
      params,
    );

    const data = rows.map(mapMakalah);
    return NextResponse.json({ data, summary: summarizeMakalah(data) });
  } catch (error) {
    console.error("MySQL makalah list error:", error);
    return NextResponse.json({ error: "Daftar makalah tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let newStoragePath: string | null = null;

  try {
    const auth = await requireApiUser(["mahasiswa"]);
    if (auth.response) return auth.response;

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: "Form upload makalah tidak valid." }, { status: 400 });
    }

    const rawKegiatanId = formData.get("kegiatan_id");
    const rawJudul = formData.get("judul");
    const file = formData.get("file");

    const kegiatanId = typeof rawKegiatanId === "string" ? rawKegiatanId.trim() : "";
    const judul = typeof rawJudul === "string" ? rawJudul.trim() : "";

    if (!isNumericId(kegiatanId)) {
      return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
    }
    if (!judul || judul.length > 255) {
      return NextResponse.json(
        { error: "Judul makalah wajib diisi (maksimal 255 karakter)." },
        { status: 400 },
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File makalah PDF wajib dipilih." }, { status: 400 });
    }

    const kegiatan = await getKegiatanById(kegiatanId);
    if (!kegiatan) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    if (kegiatan.status !== "approved" || kegiatan.is_draft) {
      return NextResponse.json(
        { error: "Kegiatan ini belum dibuka untuk pengumpulan makalah." },
        { status: 400 },
      );
    }
    if (!kegiatan.pengumpulan_makalah) {
        const [regRows] = await db.execute<RowDataPacket[]>(
  `SELECT id FROM pendaftaran
   WHERE kegiatan_id = ? AND user_id = ? AND status_pendaftaran = 'diterima'
   LIMIT 1`,
  [kegiatanId, String(auth.user.id)],
);
if (regRows.length === 0) {
  return NextResponse.json(
    { error: "Anda harus terdaftar pada kegiatan ini sebelum mengunggah makalah." },
    { status: 403 },
  );
}
      return NextResponse.json(
        { error: "Kegiatan ini tidak membuka pengumpulan makalah." },
        { status: 400 },
      );
    }

    const isPdfName = file.name.toLowerCase().endsWith(".pdf");
    const isPdfMime =
      !file.type || file.type === "application/pdf" || file.type === "application/x-pdf";

    if (!isPdfName || !isPdfMime) {
      return NextResponse.json(
        { error: "Format file tidak valid. Hanya file PDF (.pdf) yang diperbolehkan." },
        { status: 400 },
      );
    }
    if (file.size <= 0) {
      return NextResponse.json({ error: "File PDF tidak boleh kosong." }, { status: 400 });
    }
    if (file.size > MAX_MAKALAH_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file terlalu besar. Maksimal ukuran file adalah 5 MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isPdfBuffer(buffer)) {
      return NextResponse.json(
        { error: "Isi file bukan dokumen PDF yang valid." },
        { status: 400 },
      );
    }

    const userId = String(auth.user.id);
    const namaFile = sanitizeFileName(file.name);
    const existing = await getMakalahRowByKegiatanAndUser(kegiatanId, userId);

    if (existing && existing.status_review === "diterima") {
      return NextResponse.json(
        { error: "Makalah Anda sudah diterima dan tidak dapat diunggah ulang." },
        { status: 409 },
      );
    }

    newStoragePath = await saveMakalahPdfFile(kegiatanId, userId, buffer);

    if (existing) {
      await db.execute<ResultSetHeader>(
        `UPDATE pengumpulan_makalah
         SET judul = ?,
             nama_file = ?,
             storage_path = ?,
             ukuran_file = ?,
             status_review = 'menunggu_review',
             catatan_review = NULL,
             reviewer_id = NULL,
             reviewed_at = NULL,
             submitted_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?`,
        [judul, namaFile, newStoragePath, buffer.byteLength, String(existing.id), userId],
      );

      const oldPath = existing.storage_path;
      newStoragePath = null; // sudah terpakai oleh DB
      await removeMakalahPdfFile(oldPath);

      const updated = await getMakalahById(String(existing.id));
      if (!updated) {
        return NextResponse.json(
          { error: "Makalah diperbarui tetapi gagal dimuat kembali." },
          { status: 500 },
        );
      }
      return NextResponse.json({ data: updated });
    }

    const [insert] = await db.execute<ResultSetHeader>(
      `INSERT INTO pengumpulan_makalah
         (kegiatan_id, user_id, judul, nama_file, storage_path, ukuran_file, status_review, submitted_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'menunggu_review', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [kegiatanId, userId, judul, namaFile, newStoragePath, buffer.byteLength],
    );

    newStoragePath = null; // sudah terpakai oleh DB
    const created = await getMakalahById(String(insert.insertId));
    if (!created) {
      return NextResponse.json(
        { error: "Makalah tersimpan tetapi gagal dimuat kembali." },
        { status: 500 },
      );
    }
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    if (newStoragePath) {
      await removeMakalahPdfFile(newStoragePath);
    }
    const err = error as { code?: string };
    if (err?.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Makalah untuk kegiatan ini sudah dikirim. Silakan muat ulang halaman." },
        { status: 409 },
      );
    }
    console.error("MySQL makalah upload error:", error);
    return NextResponse.json({ error: "Makalah gagal diunggah." }, { status: 500 });
  }
}