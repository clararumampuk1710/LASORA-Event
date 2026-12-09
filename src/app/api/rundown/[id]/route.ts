import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import type { RundownSesi } from "@/types/management";

export const runtime = "nodejs";

interface RundownRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  judul: string;
  tanggal: string;
  waktu_mulai: string;
  waktu_selesai: string;
  urutan: number;
  pembicara_id: string | number | bigint | null;
  moderator: string;
  created_at: Date | string;
  updated_at?: Date | string;
}

interface ActivityRow extends RowDataPacket {
  dibuat_oleh: string | number | bigint | null;
  status: "pending" | "approved" | "rejected";
  is_draft: number | boolean;
}

interface ReferenceRow extends RowDataPacket {
  id: string | number | bigint;
}

type SessionFields = Omit<RundownSesi, "id" | "created_at" | "updated_at">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidId(id: string): boolean {
  return /^\d{1,20}$/.test(id);
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function mapRundown(row: RundownRow): RundownSesi {
  return {
    id: String(row.id),
    kegiatan_id: String(row.kegiatan_id),
    judul: row.judul,
    tanggal: row.tanggal,
    waktu_mulai: row.waktu_mulai.slice(0, 5),
    waktu_selesai: row.waktu_selesai.slice(0, 5),
    urutan: row.urutan,
    pembicara_id: row.pembicara_id === null ? null : String(row.pembicara_id),
    moderator: row.moderator ?? "",
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

async function getById(id: string): Promise<RundownSesi | null> {
  const [rows] = await db.execute<RundownRow[]>(
    `SELECT id, kegiatan_id, judul, DATE_FORMAT(tanggal, '%Y-%m-%d') AS tanggal,
            TIME_FORMAT(waktu_mulai, '%H:%i') AS waktu_mulai,
            TIME_FORMAT(waktu_selesai, '%H:%i') AS waktu_selesai,
            urutan, pembicara_id, moderator, created_at, updated_at
     FROM rundown_sesi WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapRundown(rows[0]) : null;
}

async function canAccessActivity(kegiatanId: string, user: { id: string; role: string }) {
  const [rows] = await db.execute<ActivityRow[]>(
    "SELECT dibuat_oleh, status, is_draft FROM kegiatan WHERE id = ? LIMIT 1",
    [kegiatanId],
  );
  if (!rows[0]) return false;
  if (user.role === "admin") return true;
  if (user.role === "panitia") return String(rows[0].dibuat_oleh) === user.id;
  return user.role === "mahasiswa" && rows[0].status === "approved" && !Boolean(rows[0].is_draft);
}

function parseUpdates(
  body: Record<string, unknown>,
  current: RundownSesi,
): { fields?: SessionFields; error?: string } {
  const allowedFields = new Set([
    "kegiatan_id", "judul", "tanggal", "waktu_mulai", "waktu_selesai",
    "urutan", "pembicara_id", "moderator",
  ]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Ada kolom sesi yang tidak dapat diubah." };
  }

  const kegiatanId = body.kegiatan_id ?? current.kegiatan_id;
  const judul = body.judul ?? current.judul;
  const tanggal = body.tanggal ?? current.tanggal;
  const waktuMulai = body.waktu_mulai ?? current.waktu_mulai;
  const waktuSelesai = body.waktu_selesai ?? current.waktu_selesai;
  const urutan = body.urutan ?? current.urutan;
  const pembicaraId = body.pembicara_id === undefined ? current.pembicara_id : body.pembicara_id;
  const moderator = body.moderator ?? current.moderator;

  if (
    typeof kegiatanId !== "string" ||
    !isValidId(kegiatanId) ||
    typeof judul !== "string" ||
    !judul.trim() ||
    judul.trim().length > 255 ||
    typeof tanggal !== "string" ||
    !isValidDate(tanggal) ||
    typeof waktuMulai !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(waktuMulai) ||
    typeof waktuSelesai !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(waktuSelesai) ||
    waktuSelesai <= waktuMulai ||
    typeof urutan !== "number" ||
    !Number.isInteger(urutan) ||
    urutan < 1 ||
    urutan > 4_294_967_295 ||
    (pembicaraId !== null && pembicaraId !== "" &&
      (typeof pembicaraId !== "string" || !isValidId(pembicaraId))) ||
    typeof moderator !== "string" ||
    moderator.length > 150
  ) {
    return { error: "Periksa judul, tanggal, waktu, urutan, narasumber, dan moderator sesi." };
  }

  return {
    fields: {
      kegiatan_id: kegiatanId,
      judul: judul.trim(),
      tanggal,
      waktu_mulai: waktuMulai,
      waktu_selesai: waktuSelesai,
      urutan,
      pembicara_id: typeof pembicaraId === "string" && pembicaraId !== "" ? pembicaraId : null,
      moderator: moderator.trim(),
    },
  };
}

async function validateSchedule(fields: SessionFields, id: string) {
  if (fields.pembicara_id) {
    const [speakerRows] = await db.execute<ReferenceRow[]>(
      "SELECT id FROM pembicara WHERE id = ? LIMIT 1",
      [fields.pembicara_id],
    );
    if (speakerRows.length === 0) return "Narasumber tidak ditemukan.";
  }

  const [orderRows] = await db.execute<ReferenceRow[]>(
    `SELECT id FROM rundown_sesi
     WHERE kegiatan_id = ? AND tanggal = ? AND urutan = ? AND id <> ? LIMIT 1`,
    [fields.kegiatan_id, fields.tanggal, fields.urutan, id],
  );
  if (orderRows.length > 0) return "Urutan sesi pada tanggal tersebut sudah digunakan.";

  const [overlapRows] = await db.execute<ReferenceRow[]>(
    `SELECT id FROM rundown_sesi
     WHERE kegiatan_id = ? AND tanggal = ? AND id <> ?
       AND waktu_mulai < ? AND waktu_selesai > ? LIMIT 1`,
    [
      fields.kegiatan_id,
      fields.tanggal,
      id,
      `${fields.waktu_selesai}:00`,
      `${fields.waktu_mulai}:00`,
    ],
  );
  return overlapRows.length > 0 ? "Jadwal sesi bertabrakan dengan sesi lain." : null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!isValidId(id)) {
      return NextResponse.json({ error: "ID sesi tidak valid." }, { status: 400 });
    }
    const session = await getById(id);
    if (!session || !(await canAccessActivity(session.kegiatan_id, auth.user))) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: session });
  } catch (error) {
    console.error("MySQL rundown detail error:", error);
    return NextResponse.json({ error: "Detail sesi tidak dapat dimuat." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!isValidId(id)) {
      return NextResponse.json({ error: "ID sesi tidak valid." }, { status: 400 });
    }
    const current = await getById(id);
    if (!current || !(await canAccessActivity(current.kegiatan_id, auth.user))) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data sesi tidak valid." }, { status: 400 });
    }
    const parsed = parseUpdates(body, current);
    if (!parsed.fields) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    if (!(await canAccessActivity(parsed.fields.kegiatan_id, auth.user))) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    const scheduleError = await validateSchedule(parsed.fields, id);
    if (scheduleError) {
      return NextResponse.json({ error: scheduleError }, { status: 409 });
    }

    await db.execute<ResultSetHeader>(
      `UPDATE rundown_sesi
       SET kegiatan_id = ?, judul = ?, tanggal = ?, waktu_mulai = ?,
           waktu_selesai = ?, urutan = ?, pembicara_id = ?, moderator = ?
       WHERE id = ?`,
      [
        parsed.fields.kegiatan_id,
        parsed.fields.judul,
        parsed.fields.tanggal,
        `${parsed.fields.waktu_mulai}:00`,
        `${parsed.fields.waktu_selesai}:00`,
        parsed.fields.urutan,
        parsed.fields.pembicara_id,
        parsed.fields.moderator,
        id,
      ],
    );
    const session = await getById(id);
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: session });
  } catch (error) {
    console.error("MySQL rundown update error:", error);
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        { error: "Urutan sesi pada tanggal tersebut sudah digunakan." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Perubahan sesi gagal disimpan." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!isValidId(id)) {
      return NextResponse.json({ error: "ID sesi tidak valid." }, { status: 400 });
    }
    const session = await getById(id);
    if (!session || !(await canAccessActivity(session.kegiatan_id, auth.user))) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }
    await db.execute<ResultSetHeader>("DELETE FROM rundown_sesi WHERE id = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("MySQL rundown delete error:", error);
    return NextResponse.json({ error: "Sesi gagal dihapus." }, { status: 500 });
  }
}
