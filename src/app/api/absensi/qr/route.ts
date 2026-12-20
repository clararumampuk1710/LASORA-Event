import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/apiAuth";
import { createQrToken, verifyQrToken } from "@/lib/qrToken";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get("kegiatan_id") ?? "";
    const token = searchParams.get("token") ?? "";

    if (!kegiatanId) {
      return NextResponse.json({ error: "ID kegiatan wajib diisi." }, { status: 400 });
    }

    if (!token && auth.user.role === "mahasiswa") {
      return NextResponse.json({
        data: {
          valid: true,
          token: createQrToken(kegiatanId),
        },
      });
    }

    const valid = verifyQrToken(kegiatanId, token);
    return NextResponse.json({ data: { valid } });
  } catch (error) {
    console.error("QR token validation error:", error);
    return NextResponse.json({ error: "Validasi QR token gagal." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data QR token tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const kegiatanId =
      typeof record.kegiatan_id === "string" || typeof record.kegiatan_id === "number"
        ? String(record.kegiatan_id).trim()
        : "";

    if (!kegiatanId) {
      return NextResponse.json({ error: "ID kegiatan wajib diisi." }, { status: 400 });
    }

    const token = createQrToken(kegiatanId);
    return NextResponse.json(
      {
        data: {
          id: `qrt-${Date.now()}`,
          kegiatan_id: kegiatanId,
          token,
          aktif: true,
          created_at: new Date().toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("QR token generation error:", error);
    return NextResponse.json({ error: "QR token gagal dibuat." }, { status: 500 });
  }
}
