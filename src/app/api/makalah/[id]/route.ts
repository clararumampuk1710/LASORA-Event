import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { requireApiUser } from "@/lib/apiAuth";
import { db } from "@/lib/db";
import {
  getMakalahById,
  getMakalahRowById,
  isNumericId,
  isValidMakalahStatus,
  mapMakalah,
} from "@/lib/makalahRepository";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(
  _request: Request,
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
        { error: "Anda tidak memiliki izin mengakses makalah ini." },
        { status: 403 },
      );
    }

    return NextResponse.json({ data: mapMakalah(row) });
  } catch (error) {
    console.error("MySQL makalah detail error:", error);
    return NextResponse.json({ error: "Detail makalah tidak dapat dimuat." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser(["panitia", "admin"]);
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!isNumericId(id)) {
      return NextResponse.json({ error: "ID makalah tidak valid." }, { status: 400 });
    }

    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data pemeriksaan tidak valid." }, { status: 400 });
    }

    const allowedFields = new Set(["status_review", "catatan_review"]);
    if (Object.keys(body).some((field) => !allowedFields.has(field))) {
      return NextResponse.json(
        { error: "Ada kolom pemeriksaan yang tidak dapat diubah." },
        { status: 400 },
      );
    }

    const statusReview = body.status_review;
    const rawCatatan = body.catatan_review ?? "";

    if (!isValidMakalahStatus(statusReview)) {
      return NextResponse.json({ error: "Status pemeriksaan tidak valid." }, { status: 400 });
    }
    if (typeof rawCatatan !== "string" || rawCatatan.length > 5000) {
      return NextResponse.json(
        { error: "Catatan review harus berupa teks (maksimal 5000 karakter)." },
        { status: 400 },
      );
    }

    const catatanReview = rawCatatan.trim();
    if (statusReview === "perlu_revisi" && !catatanReview) {
      return NextResponse.json(
        { error: "Catatan revisi wajib diisi saat status diubah menjadi Perlu Revisi." },
        { status: 400 },
      );
    }

    const isReset = statusReview === "menunggu_review";
    const [result] = await db.execute<ResultSetHeader>(
      `UPDATE pengumpulan_makalah
       SET status_review = ?,
           catatan_review = ?,
           reviewer_id = ${isReset ? "NULL" : "?"},
           reviewed_at = ${isReset ? "NULL" : "CURRENT_TIMESTAMP"},
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      isReset
        ? [statusReview, catatanReview || null, id]
        : [statusReview, catatanReview || null, String(auth.user.id), id],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Makalah tidak ditemukan." }, { status: 404 });
    }

    const updated = await getMakalahById(id);
    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("MySQL makalah review error:", error);
    return NextResponse.json({ error: "Hasil pemeriksaan gagal disimpan." }, { status: 500 });
  }
}