import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";

export const runtime = "nodejs";

interface UserRow extends RowDataPacket {
  id: string | number | bigint;
  nama: string;
  nim: string | null;
  email: string;
  program_studi: string | null;
  fakultas: string | null;
  role: string;
  avatar_url: string | null;
  no_telepon: string | null;
  status_akun: "Aktif" | "Nonaktif";
}

export async function GET() {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const [rows] = await db.execute<UserRow[]>(
      `SELECT id, nama, nim, email, program_studi, fakultas, role, avatar_url,
              no_telepon, status_akun
       FROM users ORDER BY nama`,
    );
    return NextResponse.json({
      data: rows.map((row) => ({
        ...row,
        id: String(row.id),
        status: row.status_akun === "Aktif" ? "Aktif" : "Inaktif",
      })),
    });
  } catch (error) {
    console.error("MySQL user list error:", error);
    return NextResponse.json({ error: "Daftar pengguna tidak dapat dimuat." }, { status: 500 });
  }
}
