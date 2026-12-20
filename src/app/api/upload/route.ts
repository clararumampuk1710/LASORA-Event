import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/apiAuth";

export const runtime = "nodejs";

const ALLOWED_FOLDERS = new Set(["poster", "pembicara", "sertifikat"]);
const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const MAX_SERTIFIKAT_BYTES = 10 * 1024 * 1024;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function sanitizeBaseName(name: string): string {
  const base = path.basename(name, path.extname(name)).replace(/[^a-zA-Z0-9_-]/g, "-");
  return base.slice(0, 48) || "file";
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: "Payload multipart tidak valid." }, { status: 400 });
    }

    const folderRaw = formData.get("folder");
    const folder = typeof folderRaw === "string" ? folderRaw.trim().toLowerCase() : "poster";
    if (!ALLOWED_FOLDERS.has(folder)) {
      return NextResponse.json({ error: "Folder tujuan upload tidak valid." }, { status: 400 });
    }
    if (folder === "pembicara" && !["admin", "panitia"].includes(auth.user.role)) {
      return NextResponse.json({ error: "Anda tidak memiliki izin mengunggah foto pembicara." }, { status: 403 });
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: "File wajib disertakan." }, { status: 400 });
    }

    if (folder === "poster" || folder === "pembicara") {
      if (!IMAGE_EXTENSIONS[fileEntry.type]) {
        return NextResponse.json(
          { error: "Format gambar harus berupa JPG, PNG, WEBP, atau GIF." },
          { status: 400 },
        );
      }
      if (fileEntry.size > MAX_POSTER_BYTES) {
        return NextResponse.json({ error: "Ukuran gambar maksimal 5 MB." }, { status: 400 });
      }
    } else {
      if (fileEntry.type !== "application/pdf" && !IMAGE_EXTENSIONS[fileEntry.type]) {
        return NextResponse.json(
          { error: "Format file sertifikat harus berupa PDF." },
          { status: 400 },
        );
      }
      if (fileEntry.size > MAX_SERTIFIKAT_BYTES) {
        return NextResponse.json({ error: "Ukuran sertifikat maksimal 10 MB." }, { status: 400 });
      }
    }

    const ext =
      folder !== "sertifikat"
        ? IMAGE_EXTENSIONS[fileEntry.type]
        : fileEntry.type === "application/pdf"
          ? ".pdf"
          : IMAGE_EXTENSIONS[fileEntry.type];
    const safeName = `${Date.now()}-${randomBytes(4).toString("hex")}-${sanitizeBaseName(fileEntry.name)}${ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(targetDir, { recursive: true });

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    await writeFile(path.join(targetDir, safeName), buffer);

    return NextResponse.json(
      { data: { url: `/uploads/${folder}/${safeName}` } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Local file upload error:", error);
    return NextResponse.json({ error: "Gagal mengunggah file ke server." }, { status: 500 });
  }
}
