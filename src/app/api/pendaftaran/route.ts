import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import { recordAdminActivity } from "@/lib/adminActivity";

export const runtime = "nodejs";

interface PendaftaranRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  user_id: string | number | bigint;
  kode_registrasi: string;
  status_pendaftaran: "menunggu_verifikasi" | "diterima" | "ditolak";
  tanggal_daftar: Date | string;
}

interface KegiatanQuotaRow extends RowDataPacket {
  id: string | number | bigint;
  judul: string;
  kuota: number;
  peserta_terdaftar: number;
  biaya_pendaftaran: number;
  dibuat_oleh: string | number | bigint | null;
}

interface AdminRow extends RowDataPacket {
  id: string | number | bigint;
}

function mapPendaftaran(row: PendaftaranRow) {
  return {
    id: String(row.id),
    kegiatan_id: String(row.kegiatan_id),
    user_id: String(row.user_id),
    kode_registrasi: row.kode_registrasi,
    status_pendaftaran: row.status_pendaftaran,
    tanggal_daftar:
      row.tanggal_daftar instanceof Date
        ? row.tanggal_daftar.toISOString()
        : String(row.tanggal_daftar),
  };
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get("kegiatan_id");
    const requestedUserId = searchParams.get("user_id");

    const conditions: string[] = [];
    const params: (string | number | boolean | null)[] = [];

    if (auth.user.role === "mahasiswa") {
      conditions.push("user_id = ?");
      params.push(auth.user.id);
    } else if (requestedUserId) {
      conditions.push("user_id = ?");
      params.push(requestedUserId);
    }

    if (kegiatanId) {
      conditions.push("kegiatan_id = ?");
      params.push(kegiatanId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await db.execute<PendaftaranRow[]>(
      `SELECT id, kegiatan_id, user_id, kode_registrasi, status_pendaftaran, tanggal_daftar
       FROM pendaftaran ${whereClause}
       ORDER BY tanggal_daftar DESC`,
      params,
    );

    return NextResponse.json({ data: rows.map(mapPendaftaran) });
  } catch (error) {
    console.error("MySQL pendaftaran list error:", error);
    return NextResponse.json({ error: "Data pendaftaran tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const connection = await db.getConnection();
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const kegiatanId =
      typeof record.kegiatan_id === "string" || typeof record.kegiatan_id === "number"
        ? String(record.kegiatan_id).trim()
        : "";
    const targetUserId =
      auth.user.role === "admin" &&
      (typeof record.user_id === "string" || typeof record.user_id === "number")
        ? String(record.user_id).trim()
        : auth.user.id;

    if (!kegiatanId) {
      return NextResponse.json({ error: "ID kegiatan wajib diisi." }, { status: 400 });
    }

    await connection.beginTransaction();

    const [kegiatanRows] = await connection.execute<KegiatanQuotaRow[]>(
      `SELECT id, judul, kuota, peserta_terdaftar, biaya_pendaftaran, dibuat_oleh
       FROM kegiatan WHERE id = ? FOR UPDATE`,
      [kegiatanId],
    );

    if (kegiatanRows.length === 0) {
      await connection.rollback();
      return NextResponse.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });
    }

    const kegiatan = kegiatanRows[0];

    const [dupRows] = await connection.execute<RowDataPacket[]>(
      `SELECT id FROM pendaftaran WHERE kegiatan_id = ? AND user_id = ? LIMIT 1`,
      [kegiatanId, targetUserId],
    );
    if (dupRows.length > 0) {
      await connection.rollback();
      return NextResponse.json(
        { error: "Anda sudah terdaftar untuk kegiatan ini." },
        { status: 409 },
      );
    }

    const [countRows] = await connection.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM pendaftaran
       WHERE kegiatan_id = ? AND status_pendaftaran = 'diterima'`,
      [kegiatanId],
    );
    const registeredCount = Number(countRows[0]?.total ?? 0);
    if (registeredCount >= Number(kegiatan.kuota)) {
      await connection.rollback();
      return NextResponse.json({ error: "Kuota Penuh" }, { status: 400 });
    }

    const kodeRegistrasi = `UINOVA-${kegiatanId.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;

    const statusPendaftaran =
      Number(kegiatan.biaya_pendaftaran) > 0 ? "menunggu_verifikasi" : "diterima";

    const [insertResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO pendaftaran (kegiatan_id, user_id, kode_registrasi, status_pendaftaran)
       VALUES (?, ?, ?, ?)`,
      [kegiatanId, targetUserId, kodeRegistrasi, statusPendaftaran],
    );

    if (statusPendaftaran === "diterima") {
      await connection.execute(
        `UPDATE kegiatan SET peserta_terdaftar = peserta_terdaftar + 1 WHERE id = ?`,
        [kegiatanId],
      );
    }

    // Notify participant
    await connection.execute(
      `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
       VALUES (?, ?, ?, 'pendaftaran', 0, '/mahasiswa/event-saya')`,
      [
        targetUserId,
        statusPendaftaran === "diterima"
          ? "🎉 Pendaftaran Berhasil!"
          : "⏳ Menunggu Verifikasi Pembayaran",
        statusPendaftaran === "diterima"
          ? `Berhasil mendaftar ${kegiatan.judul}`
          : `Pendaftaran ${kegiatan.judul} menunggu verifikasi pembayaran.`,
      ],
    );

    // Notify event creator (panitia)
    if (kegiatan.dibuat_oleh && String(kegiatan.dibuat_oleh) !== targetUserId) {
      await connection.execute(
        `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
         VALUES (?, ?, ?, 'peserta', 0, '/panitia/data-peserta')`,
        [
          String(kegiatan.dibuat_oleh),
          "📥 Peserta Baru Mendaftar",
          `Peserta ${auth.user.nama} mendaftar ${kegiatan.judul}`,
        ],
      );
    }

    // Notify admins
    const [adminRows] = await connection.execute<AdminRow[]>(
      `SELECT id FROM users WHERE role = 'admin' AND status_akun = 'Aktif'`,
    );
    for (const admin of adminRows) {
      await connection.execute(
        `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
         VALUES (?, ?, ?, 'peserta', 0, '/admin/statistik')`,
        [
          String(admin.id),
          "📥 Peserta Baru Mendaftar",
          `Peserta ${auth.user.nama} mendaftar ${kegiatan.judul}`,
        ],
      );
    }

    await connection.commit();

    const [rows] = await db.execute<PendaftaranRow[]>(
      `SELECT id, kegiatan_id, user_id, kode_registrasi, status_pendaftaran, tanggal_daftar
       FROM pendaftaran WHERE id = ? LIMIT 1`,
      [insertResult.insertId],
    );

    return NextResponse.json(
      { data: rows[0] ? mapPendaftaran(rows[0]) : { id: String(insertResult.insertId), kegiatan_id: kegiatanId, user_id: targetUserId, kode_registrasi: kodeRegistrasi, status_pendaftaran: statusPendaftaran, tanggal_daftar: new Date().toISOString() } },
      { status: 201 },
    );
  } catch (error) {
    await connection.rollback().catch(() => undefined);
    console.error("MySQL create pendaftaran error:", error);
    return NextResponse.json({ error: "Pendaftaran gagal diproses." }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function PATCH(request: Request) {
  const connection = await db.getConnection();
  try {
    const auth = await requireApiUser(["admin", "panitia"]);
    if (auth.response) return auth.response;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Data verifikasi pembayaran tidak valid." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const id = typeof record.id === "string" || typeof record.id === "number"
      ? String(record.id)
      : "";
    const status = record.status_pendaftaran;
    if (!id || (status !== "diterima" && status !== "ditolak")) {
      return NextResponse.json({ error: "Status pembayaran tidak valid." }, { status: 400 });
    }

    await connection.beginTransaction();
    const [rows] = await connection.execute<
      (PendaftaranRow & {
        dibuat_oleh: string | number | bigint | null;
        judul_kegiatan: string;
        nama_peserta: string;
      })[]
    >(
      `SELECT p.id, p.kegiatan_id, p.user_id, p.kode_registrasi,
              p.status_pendaftaran, p.tanggal_daftar, k.dibuat_oleh,
              k.judul AS judul_kegiatan, u.nama AS nama_peserta
       FROM pendaftaran p
       JOIN kegiatan k ON k.id = p.kegiatan_id
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ? FOR UPDATE`,
      [id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return NextResponse.json({ error: "Pendaftaran tidak ditemukan." }, { status: 404 });
    }

    const registration = rows[0];
    if (
      auth.user.role === "panitia" &&
      String(registration.dibuat_oleh) !== auth.user.id
    ) {
      await connection.rollback();
      return NextResponse.json({ error: "Anda tidak memiliki izin memverifikasi pendaftaran ini." }, { status: 403 });
    }

    const previousStatus = registration.status_pendaftaran;
    if (previousStatus !== status) {
      await connection.execute(
        `UPDATE pendaftaran SET status_pendaftaran = ? WHERE id = ?`,
        [status, id],
      );

      if (previousStatus !== "diterima" && status === "diterima") {
        await connection.execute(
          `UPDATE kegiatan SET peserta_terdaftar = peserta_terdaftar + 1 WHERE id = ?`,
          [registration.kegiatan_id],
        );
      } else if (previousStatus === "diterima" && status === "ditolak") {
        await connection.execute(
          `UPDATE kegiatan SET peserta_terdaftar = GREATEST(peserta_terdaftar - 1, 0) WHERE id = ?`,
          [registration.kegiatan_id],
        );
      }

      await connection.execute(
        `INSERT INTO notifikasi (user_id, judul, pesan, tipe, dibaca, link)
         VALUES (?, ?, ?, 'pendaftaran', 0, '/mahasiswa/event-saya')`,
        [
          String(registration.user_id),
          status === "diterima" ? "✅ Pembayaran Diterima" : "❌ Pembayaran Ditolak",
          status === "diterima"
            ? "Pembayaran Anda telah diverifikasi. Pendaftaran kini aktif."
            : "Pembayaran Anda ditolak. Silakan periksa kembali atau hubungi panitia.",
        ],
      );

      if (auth.user.role === "admin") {
        await recordAdminActivity(
          {
            actorId: auth.user.id,
            actorName: auth.user.nama,
            type: status === "diterima" ? "registration_approved" : "registration_rejected",
            title: `${status === "diterima" ? "Menerima" : "Menolak"} pendaftaran "${registration.nama_peserta}"`,
            details: `Pendaftaran kegiatan "${registration.judul_kegiatan}" diubah dari ${previousStatus} menjadi ${status}.`,
          },
          connection,
        );
      }
    }

    await connection.commit();
    return NextResponse.json({ data: mapPendaftaran({ ...registration, status_pendaftaran: status }) });
  } catch (error) {
    await connection.rollback().catch(() => undefined);
    console.error("MySQL payment verification error:", error);
    return NextResponse.json({ error: "Verifikasi pembayaran gagal diproses." }, { status: 500 });
  } finally {
    connection.release();
  }
}
