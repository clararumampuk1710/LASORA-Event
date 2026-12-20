import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { recordAdminActivity } from "@/lib/adminActivity";

export const runtime = "nodejs";

interface UserDetailRow extends RowDataPacket {
  id: string | number | bigint;
  nama: string;
  email: string;
  nim: string | null;
  nip: string | null;
  no_telepon: string | null;
  fakultas: string | null;
  program_studi: string | null;
  institusi: string | null;
  unit_organisasi: string | null;
  role: string;
  status_akun: "Aktif" | "Nonaktif";
  avatar_url: string | null;
  jenis_kelamin: string | null;
  created_at: Date | string;
}

interface UserAuditRow extends RowDataPacket {
  nama: string;
  email: string;
  nim: string | null;
  nip: string | null;
  no_telepon: string | null;
  fakultas: string | null;
  program_studi: string | null;
  institusi: string | null;
  unit_organisasi: string | null;
  role: string;
  status_akun: "Aktif" | "Nonaktif";
  avatar_url: string | null;
  jenis_kelamin: string | null;
}

function mapUser(row: UserDetailRow) {
  return {
    id: String(row.id),
    nama: row.nama,
    email: row.email,
    nim: row.nim ?? undefined,
    nip: row.nip ?? undefined,
    no_telepon: row.no_telepon ?? undefined,
    fakultas: row.fakultas ?? undefined,
    program_studi: row.program_studi ?? undefined,
    institusi: row.institusi ?? undefined,
    unit_organisasi: row.unit_organisasi ?? undefined,
    role: row.role,
    status: row.status_akun,
    status_akun: row.status_akun,
    avatar_url: row.avatar_url ?? undefined,
    jenis_kelamin: row.jenis_kelamin ?? undefined,
    created_at:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (auth.user.role === "mahasiswa" && auth.user.id !== id) {
      return NextResponse.json({ error: "Akses profil ditolak." }, { status: 403 });
    }

    const [rows] = await db.execute<UserDetailRow[]>(
      `SELECT id, nama, email, nim, nip, no_telepon, fakultas, program_studi,
              institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin, created_at
       FROM users WHERE id = ? LIMIT 1`,
      [id],
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ data: mapUser(rows[0]) });
  } catch (error) {
    console.error("MySQL get user error:", error);
    return NextResponse.json({ error: "Profil pengguna tidak dapat dimuat." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (auth.user.role !== "admin" && auth.user.id !== id) {
      return NextResponse.json({ error: "Anda tidak memiliki izin mengubah profil ini." }, { status: 403 });
    }

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data pembaruan pengguna tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const updates: string[] = [];
    const values: (string | number | boolean | null)[] = [];

    const stringFields = [
      "nama",
      "email",
      "nim",
      "nip",
      "no_telepon",
      "fakultas",
      "program_studi",
      "institusi",
      "unit_organisasi",
      "avatar_url",
      "jenis_kelamin",
    ] as const;

    for (const field of stringFields) {
      if (field in record) {
        const val = record[field];
        if ((field === "nama" || field === "email") && (typeof val !== "string" || !val.trim())) {
          return NextResponse.json({ error: `${field === "nama" ? "Nama" : "Email"} tidak boleh kosong.` }, { status: 400 });
        }
        if (field === "email" && typeof val === "string" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) {
          return NextResponse.json({ error: "Format email tidak valid." }, { status: 400 });
        }
        updates.push(`${field} = ?`);
        values.push(typeof val === "string" ? val.trim() || null : null);
      }
    }

    let roleChangedTo: string | null = null;
    if (auth.user.role === "admin") {
      if ("role" in record && typeof record.role === "string") {
        if (!["mahasiswa", "panitia", "admin"].includes(record.role)) {
          return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
        }
        updates.push("role = ?");
        values.push(record.role);
        roleChangedTo = record.role;
      }

      const nextStatus = record.status_akun ?? record.status;
      if (typeof nextStatus === "string") {
        if (!["Aktif", "Nonaktif"].includes(nextStatus)) {
          return NextResponse.json({ error: "Status akun tidak valid." }, { status: 400 });
        }
        updates.push("status_akun = ?");
        values.push(nextStatus);
      }
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "Tidak ada data yang diperbarui." }, { status: 400 });
    }

    let previousUser: UserAuditRow | undefined;
    if (auth.user.role === "admin") {
      const [previousRows] = await db.execute<UserAuditRow[]>(
        `SELECT nama, email, nim, nip, no_telepon, fakultas, program_studi,
                institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin
         FROM users WHERE id = ? LIMIT 1`,
        [id],
      );
      previousUser = previousRows[0];
    }

    values.push(id);
    const connection = auth.user.role === "admin" ? await db.getConnection() : null;
    try {
      if (connection) await connection.beginTransaction();
      const executor = connection ?? db;
      await executor.execute(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);

      if (roleChangedTo) {
        await executor.execute(
          `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
           VALUES (?, ?, ?, 'sistem', 0, '/login')`,
          [
            id,
            "👤 Perubahan Role Akun",
            `Role akun Anda telah diubah menjadi "${roleChangedTo}".`,
          ],
        );
      }

      const [rows] = await executor.execute<UserDetailRow[]>(
        `SELECT id, nama, email, nim, nip, no_telepon, fakultas, program_studi,
                institusi, unit_organisasi, role, status_akun, avatar_url, jenis_kelamin, created_at
         FROM users WHERE id = ? LIMIT 1`,
        [id],
      );

      if (connection && previousUser && rows[0]) {
        const updatedUser = rows[0];
        const changedFields = [
          "nama",
          "email",
          "nim",
          "nip",
          "no_telepon",
          "fakultas",
          "program_studi",
          "institusi",
          "unit_organisasi",
          "role",
          "status_akun",
          "avatar_url",
          "jenis_kelamin",
        ].filter((field) => {
          const oldValue = previousUser?.[field as keyof UserAuditRow];
          const newValue =
            field === "status_akun"
              ? record.status_akun ?? record.status ?? updatedUser.status_akun
              : field in record
                ? record[field]
                : oldValue;
          return String(oldValue ?? "") !== String(newValue ?? "");
        });

        if (changedFields.length > 0) {
          const roleChanged = changedFields.includes("role");
          const statusChanged = changedFields.includes("status_akun");
          const title = roleChanged
            ? `Mengubah peran pengguna "${previousUser.nama}"`
            : statusChanged
              ? `Mengubah status akun "${previousUser.nama}"`
              : `Memperbarui profil pengguna "${previousUser.nama}"`;
          const details = roleChanged
            ? `Peran diubah dari ${previousUser.role} menjadi ${updatedUser.role}.`
            : statusChanged
              ? `Status akun diubah dari ${previousUser.status_akun} menjadi ${updatedUser.status_akun}.`
              : `Kolom yang diperbarui: ${changedFields.join(", ")}.`;

          await recordAdminActivity({
            actorId: auth.user.id,
            actorName: auth.user.nama,
            type: "user_updated",
            title,
            details,
          }, connection);
        }
      }

      if (connection) await connection.commit();
      return NextResponse.json({ data: rows[0] ? mapUser(rows[0]) : null });
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      connection?.release();
    }
  } catch (error) {
    console.error("MySQL update user error:", error);
    return NextResponse.json({ error: "Profil pengguna gagal diperbarui." }, { status: 500 });
  }
}
