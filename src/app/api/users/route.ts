import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { recordAdminActivity } from "@/lib/adminActivity";
import { hashPassword } from "@/lib/auth";

export const runtime = "nodejs";

interface UserListRow extends RowDataPacket {
  id: string | number | bigint;
  nama: string;
  email: string;
  nim: string | null;
  nip: string | null;
  no_telepon: string | null;
  fakultas: string | null;
  program_studi: string | null;
  institusi: string | null;
  unit_organisasi: string | null;
  role: string;
  status_akun: "Aktif" | "Nonaktif";
  avatar_url: string | null;
  jenis_kelamin: string | null;
  created_at: Date | string;
}

function mapUser(row: UserListRow) {
  return {
    id: String(row.id),
    nama: row.nama,
    email: row.email,
    nim: row.nim ?? undefined,
    nip: row.nip ?? undefined,
    no_telepon: row.no_telepon ?? undefined,
    fakultas: row.fakultas ?? undefined,
    program_studi: row.program_studi ?? undefined,
    institusi: row.institusi ?? undefined,
    unit_organisasi: row.unit_organisasi ?? undefined,
    role: row.role,
    status: row.status_akun,
    status_akun: row.status_akun,
    avatar_url: row.avatar_url ?? undefined,
    jenis_kelamin: row.jenis_kelamin ?? undefined,
    created_at:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function GET() {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const [rows] = await db.execute<UserListRow[]>(
      `SELECT id, nama, email, nim, nip, no_telepon, fakultas, program_studi,
              institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin, created_at
       FROM users
       ORDER BY created_at DESC`,
    );

    return NextResponse.json({ data: rows.map(mapUser) });
  } catch (error) {
    console.error("MySQL users list error:", error);
    return NextResponse.json({ error: "Daftar pengguna tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser(["admin"]);
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data pengguna tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const nama = typeof record.nama === "string" ? record.nama.trim() : "";
    const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
    const role = typeof record.role === "string" ? record.role : "mahasiswa";
    const statusAkun = record.status === "Nonaktif" || record.status_akun === "Nonaktif" ? "Nonaktif" : "Aktif";
    const rawPassword = typeof record.password === "string" && record.password.length >= 6
      ? record.password
      : "Lasora123!";

    if (!nama || !email) {
      return NextResponse.json({ error: "Nama dan email wajib diisi." }, { status: 400 });
    }

    if (!["mahasiswa", "panitia", "admin"].includes(role)) {
      return NextResponse.json({ error: "Role pengguna tidak valid." }, { status: 400 });
    }

    const [existing] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
    }

    const passwordHash = await hashPassword(rawPassword);
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO users (
          nama, email, password_hash, nim, nip, no_telepon, fakultas,
          program_studi, institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nama,
          email,
          passwordHash,
          typeof record.nim === "string" ? record.nim.trim() || null : null,
          typeof record.nip === "string" ? record.nip.trim() || null : null,
          typeof record.no_telepon === "string" ? record.no_telepon.trim() || null : null,
          typeof record.fakultas === "string" ? record.fakultas.trim() || null : null,
          typeof record.program_studi === "string" ? record.program_studi.trim() || null : null,
          typeof record.institusi === "string" ? record.institusi.trim() || null : null,
          typeof record.unit_organisasi === "string" ? record.unit_organisasi.trim() || null : null,
          role,
          statusAkun,
          typeof record.avatar_url === "string" ? record.avatar_url.trim() || null : null,
          typeof record.jenis_kelamin === "string" ? record.jenis_kelamin.trim() || null : null,
        ],
      );

      await recordAdminActivity({
        actorId: auth.user.id,
        actorName: auth.user.nama,
        type: "user_created",
        title: `Menambahkan pengguna "${nama}"`,
        details: `Akun dibuat dengan peran ${role} dan status ${statusAkun}.`,
      }, connection);

      const [rows] = await connection.execute<UserListRow[]>(
        `SELECT id, nama, email, nim, nip, no_telepon, fakultas, program_studi,
                institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin, created_at
         FROM users WHERE id = ? LIMIT 1`,
        [result.insertId],
      );
      await connection.commit();
      return NextResponse.json({ data: rows[0] ? mapUser(rows[0]) : null }, { status: 201 });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("MySQL create user error:", error);
    return NextResponse.json({ error: "Pengguna tidak dapat ditambahkan." }, { status: 500 });
  }
}
