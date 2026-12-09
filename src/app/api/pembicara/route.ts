import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import type { Pembicara } from "@/types/management";

export const runtime = "nodejs";

interface PembicaraRow extends RowDataPacket {
  id: string | number | bigint;
  nama: string;
  foto_url: string | null;
  institusi: string | null;
  jabatan: string | null;
  bio: string | null;
  created_at: Date | string;
  updated_at?: Date | string;
}

function mapPembicara(row: PembicaraRow): Pembicara {
  return {
    id: String(row.id),
    nama: row.nama,
    foto_url: row.foto_url ?? "",
    institusi: row.institusi ?? "",
    jabatan: row.jabatan ?? "",
    bio: row.bio ?? "",
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateFields(body: Record<string, unknown>) {
  const fields = {
    nama: body.nama,
    foto_url: body.foto_url ?? "",
    institusi: body.institusi ?? "",
    jabatan: body.jabatan ?? "",
    bio: body.bio ?? "",
  };
  if (
    typeof fields.nama !== "string" ||
    !fields.nama.trim() ||
    fields.nama.trim().length > 150 ||
    typeof fields.foto_url !== "string" ||
    Buffer.byteLength(fields.foto_url, "utf8") > 65_000 ||
    typeof fields.institusi !== "string" ||
    fields.institusi.length > 200 ||
    typeof fields.jabatan !== "string" ||
    fields.jabatan.length > 150 ||
    typeof fields.bio !== "string" ||
    Buffer.byteLength(fields.bio, "utf8") > 65_000
  ) {
    return null;
  }
  return {
    nama: fields.nama.trim(),
    foto_url: fields.foto_url.trim(),
    institusi: fields.institusi.trim(),
    jabatan: fields.jabatan.trim(),
    bio: fields.bio.trim(),
  };
}

export async function GET() {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const [rows] = await db.execute<PembicaraRow[]>(
      `SELECT id, nama, foto_url, institusi, jabatan, bio, created_at, updated_at
       FROM pembicara ORDER BY nama ASC, id ASC`,
    );
    return NextResponse.json({ data: rows.map(mapPembicara) });
  } catch (error) {
    console.error("MySQL pembicara list error:", error);
    return NextResponse.json({ error: "Daftar pembicara tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data pembicara tidak valid." }, { status: 400 });
    }
    const allowedFields = new Set(["nama", "foto_url", "institusi", "jabatan", "bio"]);
    if (Object.keys(body).some((field) => !allowedFields.has(field))) {
      return NextResponse.json({ error: "Ada kolom pembicara yang tidak dapat disimpan." }, { status: 400 });
    }
    const fields = validateFields(body);
    if (!fields) {
      return NextResponse.json(
        { error: "Nama wajib diisi; periksa panjang dan format data pembicara." },
        { status: 400 },
      );
    }

    const [insert] = await db.execute<ResultSetHeader>(
      `INSERT INTO pembicara (nama, foto_url, institusi, jabatan, bio)
       VALUES (?, ?, ?, ?, ?)`,
      [fields.nama, fields.foto_url, fields.institusi, fields.jabatan, fields.bio],
    );
    const [rows] = await db.execute<PembicaraRow[]>(
      `SELECT id, nama, foto_url, institusi, jabatan, bio, created_at, updated_at
       FROM pembicara WHERE id = ? LIMIT 1`,
      [String(insert.insertId)],
    );
    if (!rows[0]) {
      return NextResponse.json({ error: "Pembicara tersimpan tetapi tidak dapat dimuat kembali." }, { status: 500 });
    }
    return NextResponse.json({ data: mapPembicara(rows[0]) }, { status: 201 });
  } catch (error) {
    console.error("MySQL pembicara create error:", error);
    return NextResponse.json({ error: "Pembicara gagal disimpan ke MySQL." }, { status: 500 });
  }
}
