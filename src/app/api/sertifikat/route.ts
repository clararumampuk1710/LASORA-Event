import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";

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
  };
}

function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildSimplePdf(lines: string[]): Buffer {
  const streamLines = [
    "BT",
    "/F1 18 Tf",
    "50 760 Td",
    `(${escapePdfText(lines[0] ?? "LASORA Certificate")}) Tj`,
    "/F1 12 Tf",
    ...lines.slice(1).flatMap((line) => ["0 -24 Td", `(${escapePdfText(line)}) Tj`]),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(streamLines, "utf8")} >> stream\n${streamLines}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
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
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori, k.tanggal AS kegiatan_tanggal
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
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori, k.tanggal AS kegiatan_tanggal
       FROM sertifikat s
       LEFT JOIN kegiatan k ON k.id = s.kegiatan_id
       WHERE s.kegiatan_id = ? AND s.user_id = ?
       LIMIT 1`,
      [kegiatanId, targetUserId],
    );

    if (existingRows.length > 0) {
      return NextResponse.json({ data: mapSertifikat(existingRows[0]) });
    }

    const [kRows] = await db.execute<RowDataPacket[]>(
      "SELECT judul FROM kegiatan WHERE id = ? LIMIT 1",
      [kegiatanId],
    );
    const [uRows] = await db.execute<RowDataPacket[]>(
      "SELECT nama FROM users WHERE id = ? LIMIT 1",
      [targetUserId],
    );

    const kegiatanJudul =
      typeof kRows[0]?.judul === "string"
        ? kRows[0].judul
        : typeof record.kegiatan_judul === "string"
          ? record.kegiatan_judul
          : "Kegiatan Akademik";
    const userName = typeof uRows[0]?.nama === "string" ? uRows[0].nama : `User ${targetUserId}`;
    const nomor = `CERT-FST-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

    let fileUrl =
      typeof record.file_url === "string" && record.file_url.trim()
        ? record.file_url.trim()
        : "";

    if (!fileUrl) {
      const targetDir = path.join(process.cwd(), "public", "uploads", "sertifikat");
      await mkdir(targetDir, { recursive: true });
      const pdfBuffer = buildSimplePdf([
        "UINova FST Academic Certificate",
        `Nomor: ${nomor}`,
        `Diberikan kepada: ${userName}`,
        `Atas Kehadiran dalam: ${kegiatanJudul}`,
        `Tanggal Terbit: ${new Date().toLocaleDateString("id-ID")}`,
      ]);
      await writeFile(path.join(targetDir, `${nomor}.pdf`), pdfBuffer);
      fileUrl = `/uploads/sertifikat/${nomor}.pdf`;
    }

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
              k.judul AS kegiatan_judul, k.kategori AS kegiatan_kategori, k.tanggal AS kegiatan_tanggal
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
