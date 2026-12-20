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

interface ReferenceRow extends RowDataPacket {
  id: string | number | bigint;
}

type PembicaraFields = Pick<Pembicara, "nama" | "foto_url" | "institusi" | "jabatan" | "bio">;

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

function isValidId(id: string): boolean {
  return /^\d{1,20}$/.test(id);
}

function parseUpdates(body: Record<string, unknown>): {
  updates: Array<[keyof PembicaraFields, string]>;
  error?: string;
} {
  const allowedFields = new Set(["nama", "foto_url", "institusi", "jabatan", "bio"]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { updates: [], error: "Ada kolom pembicara yang tidak dapat diubah." };
  }

  const updates: Array<[keyof PembicaraFields, string]> = [];
  const limits: Record<keyof PembicaraFields, number> = {
    nama: 150,
    foto_url: 65_000,
    institusi: 200,
    jabatan: 150,
    bio: 65_000,
  };

  const keys: Array<keyof PembicaraFields> = ["nama", "foto_url", "institusi", "jabatan", "bio"];
  for (const key of keys) {
    if (!(key in body)) continue;
    const value = body[key];
    if (
      typeof value !== "string" ||
      (key === "nama" && !value.trim()) ||
      ((key === "foto_url" || key === "bio")
        ? Buffer.byteLength(value, "utf8") > limits[key]
        : value.length > limits[key])
    ) {
      return { updates: [], error: `Nilai ${key} tidak valid.` };
    }
    updates.push([key, value.trim()]);
  }

  if (updates.length === 0) {
    return { updates: [], error: "Tidak ada data pembicara untuk diperbarui." };
  }
  return { updates };
}

async function getPembicara(id: string): Promise<Pembicara | null> {
  const [rows] = await db.execute<PembicaraRow[]>(
    `SELECT id, nama, foto_url, institusi, jabatan, bio, created_at, updated_at
     FROM pembicara WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapPembicara(rows[0]) : null;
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
      return NextResponse.json({ error: "ID pembicara tidak valid." }, { status: 400 });
    }
    const pembicara = await getPembicara(id);
    if (!pembicara) {
      return NextResponse.json({ error: "Pembicara tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: pembicara });
  } catch (error) {
    console.error("MySQL pembicara detail error:", error);
    return NextResponse.json({ error: "Detail pembicara tidak dapat dimuat." }, { status: 500 });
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
      return NextResponse.json({ error: "ID pembicara tidak valid." }, { status: 400 });
    }
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data pembicara tidak valid." }, { status: 400 });
    }

    const result = parseUpdates(body);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const setClause = result.updates.map(([column]) => `\`${column}\` = ?`).join(", ");
    await db.execute<ResultSetHeader>(
      `UPDATE pembicara SET ${setClause} WHERE id = ?`,
      [...result.updates.map(([, value]) => value), id],
    );
    const pembicara = await getPembicara(id);
    if (!pembicara) {
      return NextResponse.json({ error: "Pembicara tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: pembicara });
  } catch (error) {
    console.error("MySQL pembicara update error:", error);
    return NextResponse.json({ error: "Perubahan pembicara gagal disimpan." }, { status: 500 });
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
      return NextResponse.json({ error: "ID pembicara tidak valid." }, { status: 400 });
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [speakerRows] = await connection.execute<ReferenceRow[]>(
        "SELECT id FROM pembicara WHERE id = ? FOR UPDATE",
        [id],
      );
      if (speakerRows.length === 0) {
        await connection.rollback();
        return NextResponse.json({ error: "Pembicara tidak ditemukan." }, { status: 404 });
      }

      const [usedRows] = await connection.execute<ReferenceRow[]>(
        "SELECT id FROM rundown_sesi WHERE pembicara_id = ? LIMIT 1 FOR UPDATE",
        [id],
      );
      if (usedRows.length > 0) {
        await connection.rollback();
        return NextResponse.json(
          { error: "Pembicara tidak dapat dihapus karena masih digunakan dalam rundown." },
          { status: 409 },
        );
      }

      await connection.execute<ResultSetHeader>("DELETE FROM pembicara WHERE id = ?", [id]);
      await connection.commit();
      return NextResponse.json({ data: { success: true } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("MySQL pembicara delete error:", error);
    return NextResponse.json({ error: "Pembicara gagal dihapus." }, { status: 500 });
  }
}
