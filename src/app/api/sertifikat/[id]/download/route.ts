import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/apiAuth";
import {
  CertificateTemplateError,
  generateCertificatePdf,
} from "@/lib/certificatePdf";

export const runtime = "nodejs";

interface CertificateDownloadRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  user_id: string | number | bigint;
  nomor_sertifikat: string;
  file_url: string | null;
  peserta_nama: string;
  kegiatan_judul: string;
  kegiatan_tanggal: string;
}

function safeFilenamePart(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}-]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80) || "Data";
}

function contentDisposition(filename: string): string {
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="Sertifikat.pdf"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: "ID sertifikat tidak valid." }, { status: 400 });
    }

    const [rows] = await db.execute<CertificateDownloadRow[]>(
      `SELECT s.id, s.kegiatan_id, s.user_id, s.nomor_sertifikat, s.file_url,
              u.nama AS peserta_nama, k.judul AS kegiatan_judul,
              DATE_FORMAT(k.tanggal, '%Y-%m-%d') AS kegiatan_tanggal
       FROM sertifikat s
       JOIN users u ON u.id = s.user_id
       JOIN kegiatan k ON k.id = s.kegiatan_id
       WHERE s.id = ? AND s.user_id = ?
       LIMIT 1`,
      [id, auth.user.id],
    );
    const certificate = rows[0];
    if (!certificate) {
      return NextResponse.json({ error: "Sertifikat tidak ditemukan." }, { status: 404 });
    }
    if (!certificate.file_url) {
      return NextResponse.json(
        { error: "Template untuk sertifikat ini tidak tersimpan." },
        { status: 404 },
      );
    }

    const pdf = await generateCertificatePdf(certificate.file_url, {
      participantName: certificate.peserta_nama,
      activityTitle: certificate.kegiatan_judul,
      activityDate: certificate.kegiatan_tanggal,
      certificateNumber: certificate.nomor_sertifikat,
    });
    const filename =
      `Sertifikat_${safeFilenamePart(certificate.peserta_nama)}_` +
      `${safeFilenamePart(certificate.kegiatan_judul)}.pdf`;

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition(filename),
        "Cache-Control": "private, no-store",
        "Content-Length": String(pdf.length),
      },
    });
  } catch (error) {
    if (error instanceof CertificateTemplateError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("MySQL certificate PDF generation error:", error);
    return NextResponse.json(
      { error: "PDF sertifikat gagal dibuat." },
      { status: 500 },
    );
  }
}
