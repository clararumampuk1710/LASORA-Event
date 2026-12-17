import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";

export const runtime = "nodejs";

interface NotifikasiRow extends RowDataPacket {
  id: string | number | bigint;
  user_id: string | number | bigint;
  judul: string;
  pesan: string;
  tipe: string;
  dibaca: number | boolean;
  link: string | null;
  created_at: Date | string;
}

function mapNotifikasi(row: NotifikasiRow) {
  const isRead = Boolean(row.dibaca);
  const createdAt =
    row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at);

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    judul: row.judul,
    title: row.judul,
    pesan: row.pesan,
    message: row.pesan,
    tipe: row.tipe,
    type: row.tipe,
    dibaca: isRead,
    is_read: isRead,
    link: row.link,
    created_at: createdAt,
  };
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get("user_id");
    const targetUserId =
      auth.user.role === "admin" && requestedUserId ? requestedUserId : auth.user.id;

    const [rows] = await db.execute<NotifikasiRow[]>(
      `SELECT id, user_id, judul, pesan, tipe, dibaca, link, created_at
       FROM notifikasi
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [targetUserId],
    );

    return NextResponse.json({ data: rows.map(mapNotifikasi) });
  } catch (error) {
    console.error("MySQL notifikasi list error:", error);
    return NextResponse.json({ error: "Notifikasi tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data notifikasi tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const targetUserId =
      typeof record.user_id === "string" || typeof record.user_id === "number"
        ? String(record.user_id)
        : auth.user.id;
    const judul =
      typeof record.judul === "string"
        ? record.judul.trim()
        : typeof record.title === "string"
          ? record.title.trim()
          : "";
    const pesan =
      typeof record.pesan === "string"
        ? record.pesan.trim()
        : typeof record.message === "string"
          ? record.message.trim()
          : "";
    const tipe =
      typeof record.tipe === "string"
        ? record.tipe.trim()
        : typeof record.type === "string"
          ? record.type.trim()
          : "info";
    const link = typeof record.link === "string" ? record.link.trim() || null : null;

    if (!judul) {
      return NextResponse.json({ error: "Judul notifikasi wajib diisi." }, { status: 400 });
    }

    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [targetUserId, judul, pesan, tipe, link],
    );

    const [rows] = await db.execute<NotifikasiRow[]>(
      `SELECT id, user_id, judul, pesan, tipe, dibaca, link, created_at
       FROM notifikasi WHERE id = ? LIMIT 1`,
      [result.insertId],
    );

    return NextResponse.json(
      { data: rows[0] ? mapNotifikasi(rows[0]) : null },
      { status: 201 },
    );
  } catch (error) {
    console.error("MySQL create notifikasi error:", error);
    return NextResponse.json({ error: "Notifikasi gagal disimpan." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Permintaan update notifikasi tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    if (record.markAll === true) {
      await db.execute("UPDATE notifikasi SET dibaca = 1 WHERE user_id = ?", [auth.user.id]);
      return NextResponse.json({ data: { updated: true } });
    }

    const id = typeof record.id === "string" || typeof record.id === "number" ? String(record.id) : "";
    if (!id) {
      return NextResponse.json({ error: "ID notifikasi wajib disertakan." }, { status: 400 });
    }

    await db.execute("UPDATE notifikasi SET dibaca = 1 WHERE id = ? AND user_id = ?", [
      id,
      auth.user.id,
    ]);

    return NextResponse.json({ data: { updated: true } });
  } catch (error) {
    console.error("MySQL update notifikasi error:", error);
    return NextResponse.json({ error: "Status notifikasi gagal diperbarui." }, { status: 500 });
  }
}
