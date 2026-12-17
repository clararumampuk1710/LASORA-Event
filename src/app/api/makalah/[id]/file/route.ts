import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/apiAuth";
import {
  getMakalahRowById,
  isNumericId,
  resolveStoragePath,
} from "@/lib/makalahRepository";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!isNumericId(id)) {
      return NextResponse.json({ error: "ID makalah tidak valid." }, { status: 400 });
    }

    const row = await getMakalahRowById(id);
    if (!row) {
      return NextResponse.json({ error: "Makalah tidak ditemukan." }, { status: 404 });
    }

    if (auth.user.role === "mahasiswa" && String(row.user_id) !== String(auth.user.id)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin mengakses dokumen ini." },
        { status: 403 },
      );
    }

    const fullPath = resolveStoragePath(row.storage_path);
    if (!fullPath) {
      return NextResponse.json({ error: "Path dokumen tidak valid." }, { status: 400 });
    }

    const fileBuffer = await readFile(fullPath).catch(() => null);
    if (!fileBuffer) {
      return NextResponse.json(
        { error: "File PDF tidak ditemukan di server." },
        { status: 404 },
      );
    }

    const { searchParams } = new URL(request.url);
    const disposition = searchParams.get("download") === "1" ? "attachment" : "inline";
    const safeHeaderName = row.nama_file.replace(/[\r\n"\\]/g, "_");
    const encodedName = encodeURIComponent(row.nama_file);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${safeHeaderName}"; filename*=UTF-8''${encodedName}`,
        "Content-Length": String(fileBuffer.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Makalah file download error:", error);
    return NextResponse.json({ error: "File PDF gagal dimuat." }, { status: 500 });
  }
}