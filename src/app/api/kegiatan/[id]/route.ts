import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { recordAdminActivity } from "@/lib/adminActivity";
import { getKegiatanById } from "@/lib/kegiatanRepository";
import type { KegiatanPelaksanaanStatus, KegiatanStatus } from "@/types/management";

export const runtime = "nodejs";

const KATEGORI = [
  "Seminar",
  "Seminar Nasional",
  "Seminar Internasional",
  "Workshop",
  "Webinar",
  "Konferensi",
] as const;

interface ActivityOwnerRow extends RowDataPacket {
  dibuat_oleh: string | number | bigint | null;
}

interface ActivityOrganizerRow extends RowDataPacket {
  nama: string;
  avatar_url: string | null;
}

type UpdateValue = string | number | null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidId(id: string): boolean {
  return /^\d{1,20}$/.test(id);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateUpdate(body: Record<string, unknown>): {
  updates: Array<[string, UpdateValue]>;
  error?: string;
} {
  const allowedFields = new Set([
    "judul",
    "tema",
    "deskripsi",
    "kategori",
    "fakultas",
    "program_studi",
    "tanggal",
    "jam",
    "lokasi",
    "biaya_pendaftaran",
    "kuota",
    "image_url",
    "pengumpulan_makalah",
    "status",
    "is_draft",
    "status_pelaksanaan",
  ]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { updates: [], error: "Ada kolom kegiatan yang tidak dapat diubah." };
  }

  const updates: Array<[string, UpdateValue]> = [];
  const setString = (
    key: string,
    column = key,
    maxLength?: number,
    required = false,
    maxBytes?: number,
    nullable = false,
  ) => {
    if (!(key in body)) return;
    const value = body[key];
    if (
      (typeof value !== "string" && value !== null) ||
      (value === null && !nullable) ||
      (required && (typeof value !== "string" || !value.trim())) ||
      (typeof value === "string" && maxLength !== undefined && value.length > maxLength) ||
      (typeof value === "string" && maxBytes !== undefined && Buffer.byteLength(value, "utf8") > maxBytes)
    ) {
      throw new Error(`Nilai ${key} tidak valid.`);
    }
    updates.push([column, typeof value === "string" ? value.trim() : null]);
  };

  try {
    setString("judul", "judul", 255, true);
    setString("tema", "tema", 255);
    setString("deskripsi", "deskripsi", undefined, false, 65_000, true);
    setString("fakultas", "fakultas", 150, true);
    setString("program_studi", "program_studi", 150, false, undefined, true);
    setString("lokasi", "lokasi", 255);

    if ("kategori" in body) {
      const requestedCategory =
        typeof body.kategori === "string" ? body.kategori.trim() : "";
      const category = KATEGORI.find(
        (value) => value.toLocaleLowerCase() === requestedCategory.toLocaleLowerCase(),
      );
      if (!category) {
        return { updates: [], error: "Kategori kegiatan tidak valid." };
      }
      updates.push(["kategori", category]);
    }
    if ("tanggal" in body) {
      if (typeof body.tanggal !== "string" || !isValidDate(body.tanggal)) {
        return { updates: [], error: "Tanggal kegiatan tidak valid." };
      }
      updates.push(["tanggal", body.tanggal]);
    }
    if ("jam" in body) {
      if (typeof body.jam !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.jam)) {
        return { updates: [], error: "Waktu kegiatan tidak valid." };
      }
      updates.push(["jam", `${body.jam}:00`]);
    }
    if ("biaya_pendaftaran" in body) {
      if (typeof body.biaya_pendaftaran !== "number") {
        return { updates: [], error: "Biaya pendaftaran tidak valid." };
      }
      const fee = Number(body.biaya_pendaftaran);
      if (!Number.isFinite(fee) || fee < 0 || fee > 9_999_999_999.99) {
        return { updates: [], error: "Biaya pendaftaran tidak valid." };
      }
      updates.push(["biaya_pendaftaran", fee]);
    }
    if ("kuota" in body) {
      if (typeof body.kuota !== "number") {
        return { updates: [], error: "Kuota kegiatan tidak valid." };
      }
      const quota = Number(body.kuota);
      if (!Number.isInteger(quota) || quota < 1 || quota > 4_294_967_295) {
        return { updates: [], error: "Kuota kegiatan tidak valid." };
      }
      updates.push(["kuota", quota]);
    }
    if ("image_url" in body) {
      if (
        typeof body.image_url !== "string" ||
        Buffer.byteLength(body.image_url, "utf8") > 65_000
      ) {
        return { updates: [], error: "URL atau data poster melebihi batas kolom MySQL." };
      }
      updates.push(["image_url", body.image_url || null]);
    }
    if ("pengumpulan_makalah" in body) {
      if (typeof body.pengumpulan_makalah !== "boolean") {
        return { updates: [], error: "Status pengumpulan makalah tidak valid." };
      }
      updates.push(["pengumpulan_makalah", body.pengumpulan_makalah ? 1 : 0]);
    }
    if ("status" in body) {
      if (!["pending", "approved", "rejected"].includes(String(body.status))) {
        return { updates: [], error: "Status verifikasi tidak valid." };
      }
      updates.push(["status", body.status as KegiatanStatus]);
    }
    if ("is_draft" in body) {
      if (typeof body.is_draft !== "boolean") {
        return { updates: [], error: "Status draft tidak valid." };
      }
      updates.push(["is_draft", body.is_draft ? 1 : 0]);
    }
    if ("status_pelaksanaan" in body) {
      if (
        !["pendaftaran", "berlangsung", "selesai"].includes(String(body.status_pelaksanaan))
      ) {
        return { updates: [], error: "Status pelaksanaan tidak valid." };
      }
      updates.push(["status_pelaksanaan", body.status_pelaksanaan as KegiatanPelaksanaanStatus]);
    }
  } catch (error) {
    return {
      updates: [],
      error: error instanceof Error ? error.message : "Data kegiatan tidak valid.",
    };
  }

  return updates.length > 0
    ? { updates }
    : { updates: [], error: "Tidak ada data kegiatan untuk diperbarui." };
}

async function getOwner(id: string): Promise<string | null | undefined> {
  const [rows] = await db.execute<ActivityOwnerRow[]>(
    "SELECT dibuat_oleh FROM kegiatan WHERE id = ? LIMIT 1",
    [id],
  );
  if (!rows[0]) return undefined;
  return rows[0].dibuat_oleh === null ? null : String(rows[0].dibuat_oleh);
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
      return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
    }

    const kegiatan = await getKegiatanById(id);
    if (
      !kegiatan ||
      (auth.user.role === "mahasiswa" &&
        (kegiatan.status !== "approved" || kegiatan.is_draft)) ||
      (auth.user.role === "panitia" && kegiatan.dibuat_oleh !== auth.user.id)
    ) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }

    const [organizerRows] = await db.execute<ActivityOrganizerRow[]>(
      `SELECT u.nama, u.avatar_url
       FROM users u
       JOIN kegiatan k ON k.dibuat_oleh = u.id
       WHERE k.id = ?
       LIMIT 1`,
      [id],
    );

    return NextResponse.json({
      data: {
        ...kegiatan,
        penyelenggara_nama: organizerRows[0]?.nama ?? "",
        penyelenggara_avatar_url: organizerRows[0]?.avatar_url ?? "",
      },
    });
  } catch (error) {
    console.error("MySQL kegiatan detail error:", error);
    return NextResponse.json(
      { error: "Detail kegiatan tidak dapat dimuat." },
      { status: 500 },
    );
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
      return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
    }
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Data kegiatan tidak valid." }, { status: 400 });
    }
    if (auth.user.role !== "admin" && "status" in body) {
      return NextResponse.json(
        { error: "Hanya admin yang dapat mengubah status verifikasi." },
        { status: 403 },
      );
    }

    const owner = await getOwner(id);
    if (owner === undefined) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    if (auth.user.role === "panitia" && owner !== auth.user.id) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }

    const previousKegiatan =
      auth.user.role === "admin" ? await getKegiatanById(id) : null;
    const result = validateUpdate(body);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const setClause = result.updates.map(([column]) => `\`${column}\` = ?`).join(", ");
    const values = result.updates.map(([, value]) => value);
    values.push(id);
    const connection = auth.user.role === "admin" ? await db.getConnection() : null;
    try {
      if (connection) await connection.beginTransaction();
      const executor = connection ?? db;
      await executor.execute<ResultSetHeader>(
        `UPDATE kegiatan SET ${setClause} WHERE id = ?`,
        values,
      );

      if (connection && previousKegiatan) {
        const newStatus = result.updates.find(([column]) => column === "status")?.[1];
        if (newStatus && newStatus !== previousKegiatan.status) {
          const approved = newStatus === "approved";
          const rejected = newStatus === "rejected";
          await recordAdminActivity({
            actorId: auth.user.id,
            actorName: auth.user.nama,
            type: approved ? "activity_approved" : rejected ? "activity_rejected" : "activity_updated",
            title: approved
              ? `Menyetujui kegiatan "${previousKegiatan.judul}"`
              : rejected
                ? `Menolak kegiatan "${previousKegiatan.judul}"`
                : `Mengubah status kegiatan "${previousKegiatan.judul}"`,
            details: `Status verifikasi diubah dari ${previousKegiatan.status} menjadi ${String(newStatus)}.`,
          }, connection);
        } else {
          await recordAdminActivity({
            actorId: auth.user.id,
            actorName: auth.user.nama,
            type: "activity_updated",
            title: `Memperbarui kegiatan "${previousKegiatan.judul}"`,
            details: `Kolom yang diperbarui: ${result.updates.map(([column]) => column).join(", ")}.`,
          }, connection);
        }
      }

      if (connection) await connection.commit();
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      connection?.release();
    }

    const kegiatan = await getKegiatanById(id);
    if (!kegiatan) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: kegiatan });
  } catch (error) {
    console.error("MySQL kegiatan update error:", error);
    return NextResponse.json(
      { error: "Perubahan kegiatan gagal disimpan." },
      { status: 500 },
    );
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
      return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
    }
    const owner = await getOwner(id);
    if (owner === undefined) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }
    if (auth.user.role === "panitia" && owner !== auth.user.id) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }

    const activityToDelete =
      auth.user.role === "admin" ? await getKegiatanById(id) : null;
    const connection = auth.user.role === "admin" ? await db.getConnection() : null;
    try {
      if (connection) await connection.beginTransaction();
      await (connection ?? db).execute<ResultSetHeader>(
        "DELETE FROM kegiatan WHERE id = ?",
        [id],
      );
      if (connection && activityToDelete) {
        await recordAdminActivity({
          actorId: auth.user.id,
          actorName: auth.user.nama,
          type: "activity_deleted",
          title: `Menghapus kegiatan "${activityToDelete.judul}"`,
          details: activityToDelete.is_draft
            ? "Draf kegiatan dihapus."
            : "Kegiatan dihapus.",
        }, connection);
      }
      if (connection) await connection.commit();
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      connection?.release();
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("MySQL kegiatan delete error:", error);
    return NextResponse.json(
      { error: "Kegiatan gagal dihapus." },
      { status: 500 },
    );
  }
}
