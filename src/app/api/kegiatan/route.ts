import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { recordAdminActivity } from "@/lib/adminActivity";
import {
  getKegiatanById,
  mapKegiatan,
  SELECT_KEGIATAN,
  type KegiatanRow,
} from "@/lib/kegiatanRepository";

export const runtime = "nodejs";

const KATEGORI = [
  "Seminar",
  "Seminar Nasional",
  "Seminar Internasional",
  "Workshop",
  "Webinar",
  "Konferensi",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    let rows: KegiatanRow[];
    if (auth.user.role === "admin") {
      [rows] = await db.execute<KegiatanRow[]>(
        `${SELECT_KEGIATAN} WHERE k.is_draft = 0 ORDER BY k.created_at DESC`,
      );
    } else if (auth.user.role === "panitia" && new URL(request.url).searchParams.get("scope") === "own") {
      [rows] = await db.execute<KegiatanRow[]>(
        `${SELECT_KEGIATAN} WHERE k.dibuat_oleh = ? ORDER BY k.created_at DESC`,
        [auth.user.id],
      );
    } else if (auth.user.role === "panitia") {
      [rows] = await db.execute<KegiatanRow[]>(
        `${SELECT_KEGIATAN}
         WHERE (k.fakultas = 'FST' OR k.fakultas = 'Fakultas Sains dan Teknologi')
         ORDER BY k.created_at DESC`,
      );
    } else {
      [rows] = await db.execute<KegiatanRow[]>(
        `${SELECT_KEGIATAN} WHERE k.status = 'approved' AND k.is_draft = 0 ORDER BY k.created_at DESC`,
      );
    }

    return NextResponse.json({ data: rows.map(mapKegiatan) });
  } catch (error) {
    console.error("MySQL kegiatan list error:", error);
    return NextResponse.json(
      { error: "Daftar kegiatan tidak dapat dimuat." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data kegiatan tidak valid." }, { status: 400 });
    }
    const allowedFields = new Set([
      "judul", "tema", "deskripsi", "kategori", "fakultas", "program_studi",
      "tanggal", "jam", "lokasi", "biaya_pendaftaran", "kuota", "image_url",
      "pengumpulan_makalah", "is_draft",
    ]);
    if (Object.keys(body).some((field) => !allowedFields.has(field))) {
      return NextResponse.json({ error: "Ada kolom kegiatan yang tidak dapat disimpan." }, { status: 400 });
    }

    const {
      judul,
      tema,
      deskripsi,
      kategori,
      fakultas,
      program_studi,
      tanggal,
      jam,
      lokasi,
      biaya_pendaftaran,
      kuota,
      image_url,
      pengumpulan_makalah,
      is_draft,
    } = body;

    if (
      typeof judul !== "string" ||
      !judul.trim() ||
      judul.trim().length > 255 ||
      typeof fakultas !== "string" ||
      !fakultas.trim() ||
      fakultas.length > 150 ||
      typeof tanggal !== "string" ||
      !isValidDate(tanggal) ||
      typeof jam !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(jam) ||
      typeof kategori !== "string" ||
      !KATEGORI.includes(kategori as (typeof KATEGORI)[number]) ||
      (typeof tema !== "undefined" && typeof tema !== "string") ||
      (typeof deskripsi !== "undefined" && typeof deskripsi !== "string") ||
      (typeof program_studi !== "undefined" && typeof program_studi !== "string") ||
      (typeof lokasi !== "undefined" && typeof lokasi !== "string") ||
      (typeof image_url !== "undefined" && typeof image_url !== "string") ||
      (typeof biaya_pendaftaran !== "undefined" && typeof biaya_pendaftaran !== "number") ||
      (typeof kuota !== "undefined" && typeof kuota !== "number")
    ) {
      return NextResponse.json(
        { error: "Lengkapi judul, kategori, fakultas, tanggal, dan waktu kegiatan." },
        { status: 400 },
      );
    }

    const finalTema = typeof tema === "string" ? tema.trim() : judul.trim();
    const finalProgramStudi = typeof program_studi === "string" ? program_studi.trim() : "";
    const finalDeskripsi = typeof deskripsi === "string" ? deskripsi.trim() : "";
    const finalLokasi = typeof lokasi === "string" ? lokasi.trim() : "";
    const finalImageUrl = typeof image_url === "string" ? image_url : "";
    const normalizedKategori =
      kategori === "Seminar" ? "Seminar Nasional" : kategori;
    const finalFee = biaya_pendaftaran === undefined ? 0 : Number(biaya_pendaftaran);
    const finalQuota = kuota === undefined ? 100 : Number(kuota);

    if (
      finalTema.length > 255 ||
      finalProgramStudi.length > 150 ||
      finalLokasi.length > 255 ||
      finalFee < 0 ||
      finalFee > 9_999_999_999.99 ||
      !Number.isFinite(finalFee) ||
      !Number.isInteger(finalQuota) ||
      finalQuota < 1 ||
      finalQuota > 4_294_967_295 ||
      Buffer.byteLength(finalDeskripsi, "utf8") > 65_000 ||
      Buffer.byteLength(finalImageUrl, "utf8") > 65_000 ||
      (typeof pengumpulan_makalah !== "undefined" &&
        typeof pengumpulan_makalah !== "boolean") ||
      (typeof is_draft !== "undefined" && typeof is_draft !== "boolean")
    ) {
      return NextResponse.json(
        { error: "Data kegiatan melebihi batas atau memiliki format yang tidak valid." },
        { status: 400 },
      );
    }

    const connection = auth.user.role === "admin" ? await db.getConnection() : null;
    let insertId: string | number | bigint;
    try {
      if (connection) await connection.beginTransaction();
      const [insert] = await (connection ?? db).execute<ResultSetHeader>(
        `INSERT INTO kegiatan
          (judul, tema, deskripsi, kategori, fakultas, program_studi, tanggal, jam,
           lokasi, biaya_pendaftaran, kuota, peserta_terdaftar, image_url, status,
           is_draft, status_pelaksanaan, pengumpulan_makalah, dibuat_oleh)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'pending', ?, 'pendaftaran', ?, ?)`,
        [
          judul.trim(),
          finalTema,
          finalDeskripsi || null,
          normalizedKategori,
          fakultas.trim(),
          finalProgramStudi || null,
          tanggal,
          `${jam}:00`,
          finalLokasi,
          finalFee,
          finalQuota,
          finalImageUrl || null,
          is_draft === true ? 1 : 0,
          pengumpulan_makalah === true ? 1 : 0,
          auth.user.id,
        ],
      );
      insertId = insert.insertId;
      if (connection) {
        await recordAdminActivity({
          actorId: auth.user.id,
          actorName: auth.user.nama,
          type: "activity_created",
          title: `Membuat kegiatan "${judul.trim()}"`,
          details: is_draft === true
            ? "Kegiatan disimpan sebagai draf."
            : "Kegiatan dibuat dan menunggu verifikasi.",
        }, connection);
        await connection.commit();
      }
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      connection?.release();
    }

    const kegiatan = await getKegiatanById(String(insertId));
    if (!kegiatan) {
      return NextResponse.json(
        { error: "Kegiatan tersimpan tetapi tidak dapat dimuat kembali." },
        { status: 500 },
      );
    }
    return NextResponse.json({ data: kegiatan }, { status: 201 });
  } catch (error) {
    console.error("MySQL kegiatan create error:", error);
    return NextResponse.json(
      { error: "Kegiatan gagal disimpan ke MySQL." },
      { status: 500 },
    );
  }
}
