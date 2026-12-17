import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { createQrToken, verifyQrToken } from "@/lib/qrToken";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireApiUser(["panitia"]);
  if (auth.response) return auth.response;
  const body: unknown = await request.json().catch(() => null);
  if (
    typeof body !== "object" ||
    body === null ||
    !("kegiatan_id" in body) ||
    typeof body.kegiatan_id !== "string" ||
    !/^\d{1,20}$/.test(body.kegiatan_id)
  ) {
    return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
  }

  try {
    const [activities] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM kegiatan WHERE id = ? AND dibuat_oleh = ? LIMIT 1",
      [body.kegiatan_id, auth.user.id],
    );
    if (!activities.length) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    const token = createQrToken(body.kegiatan_id);
    return NextResponse.json({
      data: { id: `qrt-${Date.now()}`, kegiatan_id: body.kegiatan_id, token, aktif: true, created_at: new Date().toISOString() },
    });
  } catch (error) {
    console.error("QR token generation error:", error);
    return NextResponse.json({ error: "Token QR gagal dibuat." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;
  const url = new URL(request.url);
  const kegiatanId = url.searchParams.get("kegiatan_id");
  const token = url.searchParams.get("token");
  if (!kegiatanId || !/^\d{1,20}$/.test(kegiatanId) || !token) {
    return NextResponse.json({ error: "Token QR tidak valid." }, { status: 400 });
  }
  try {
    return NextResponse.json({ data: { valid: verifyQrToken(kegiatanId, token) } });
  } catch (error) {
    if (error instanceof Error && error.message.includes("AUTH_SECRET")) {
      console.error("QR token validation configuration error:", error);
      return NextResponse.json({ error: "Validasi token QR tidak tersedia." }, { status: 500 });
    }
    return NextResponse.json({ data: { valid: false } });
  }
}
