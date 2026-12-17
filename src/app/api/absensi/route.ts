import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";

export const runtime = "nodejs";

interface AbsensiRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  user_id: string | number | bigint;
  waktu_scan: Date | string;
  status_kehadiran: "Hadir" | "Izin" | "Alpa";
}

function mapAbsensi(row: AbsensiRow) {
  return {
    id: String(row.id),
    kegiatan_id: String(row.kegiatan_id),
    user_id: String(row.user_id),
    waktu_scan:
      row.waktu_scan instanceof Date ? row.waktu_scan.toISOString() : String(row.waktu_scan),
    status_kehadiran: row.status_kehadiran,
  };
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get("kegiatan_id");
    const requestedUserId = searchParams.get("user_id");
    const statsOnly = searchParams.get("stats") === "true";

    if (statsOnly && kegiatanId) {
      const [[pRows], [aRows]] = await Promise.all([
        db.execute<RowDataPacket[]>(
          "SELECT COUNT(*) AS total FROM pendaftaran WHERE kegiatan_id = ?",
          [kegiatanId],
        ),
        db.execute<RowDataPacket[]>(
          "SELECT COUNT(*) AS hadir FROM absensi WHERE kegiatan_id = ?",
          [kegiatanId],
        ),
      ]);

      return NextResponse.json({
        data: {
          hadir: Number(aRows[0]?.hadir ?? 0),
          total: Number(pRows[0]?.total ?? 0),
        },
      });
    }

    const conditions: string[] = [];
    const params: (string | number | boolean | null)[] = [];

    if (auth.user.role === "mahasiswa") {
      conditions.push("user_id = ?");
      params.push(auth.user.id);
    } else if (requestedUserId) {
      conditions.push("user_id = ?");
      params.push(requestedUserId);
    }

    if (kegiatanId) {
      conditions.push("kegiatan_id = ?");
      params.push(kegiatanId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await db.execute<AbsensiRow[]>(
      `SELECT id, kegiatan_id, user_id, waktu_scan, status_kehadiran
       FROM absensi ${whereClause}
       ORDER BY waktu_scan DESC`,
      params,
    );

    return NextResponse.json({ data: rows.map(mapAbsensi) });
  } catch (error) {
    console.error("MySQL absensi list error:", error);
    return NextResponse.json({ error: "Data absensi tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data absensi tidak valid." }, { status: 400 });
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

    const [dupRows] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM absensi WHERE kegiatan_id = ? AND user_id = ? LIMIT 1",
      [kegiatanId, targetUserId],
    );
    if (dupRows.length > 0) {
      return NextResponse.json(
        { error: "Anda sudah melakukan absensi untuk kegiatan ini." },
        { status: 409 },
      );
    }

    const statusKehadiran =
      record.status_kehadiran === "Izin" || record.status_kehadiran === "Alpa"
        ? record.status_kehadiran
        : "Hadir";

    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO absensi (kegiatan_id, user_id, status_kehadiran)
       VALUES (?, ?, ?)`,
      [kegiatanId, targetUserId, statusKehadiran],
    );

    const [kRows] = await db.execute<RowDataPacket[]>(
      "SELECT judul FROM kegiatan WHERE id = ? LIMIT 1",
      [kegiatanId],
    );
    const kegiatanTitle =
      typeof kRows[0]?.judul === "string"
        ? kRows[0].judul
        : typeof record.kegiatan_judul === "string"
          ? record.kegiatan_judul
          : "Kegiatan";

    await db.execute(
      `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
       VALUES (?, '✅ Absensi Berhasil', ?, 'absensi', 0, '/mahasiswa/event-saya')`,
      [targetUserId, `Kehadiran tercatat: ${kegiatanTitle}`],
    );

    const [rows] = await db.execute<AbsensiRow[]>(
      `SELECT id, kegiatan_id, user_id, waktu_scan, status_kehadiran
       FROM absensi WHERE id = ? LIMIT 1`,
      [result.insertId],
    );

    return NextResponse.json(
      { data: rows[0] ? mapAbsensi(rows[0]) : null },
      { status: 201 },
    );
  } catch (error) {
    console.error("MySQL create absensi error:", error);
    return NextResponse.json({ error: "Absensi gagal dicatat." }, { status: 500 });
  }
}
