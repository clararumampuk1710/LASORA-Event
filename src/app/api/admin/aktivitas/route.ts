import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { requireApiUser } from "@/lib/apiAuth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

interface AdminActivityRow extends RowDataPacket {
  id: string | number | bigint;
  activity_type: string;
  title: string;
  details: string;
  created_at: Date | string;
}

export async function GET() {
  try {
    const auth = await requireApiUser(["admin"]);
    if (auth.response) return auth.response;

    const [rows] = await db.execute<AdminActivityRow[]>(
      `SELECT id, activity_type, title, details, created_at
       FROM admin_activity_log
       WHERE actor_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`,
      [auth.user.id],
    );

    return NextResponse.json({
      data: rows.map((row) => ({
        id: String(row.id),
        type: row.activity_type,
        title: row.title,
        details: row.details,
        created_at:
          row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      })),
    });
  } catch (error) {
    console.error("MySQL admin activity list error:", error);
    return NextResponse.json(
      { error: "Riwayat aktivitas admin tidak dapat dimuat." },
      { status: 500 },
    );
  }
}
