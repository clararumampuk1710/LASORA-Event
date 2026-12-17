import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import type { Makalah, MakalahStatus, MakalahSummary } from "@/types/makalah";

export const MAKALAH_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "makalah");
export const MAX_MAKALAH_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MAKALAH_STATUSES: readonly MakalahStatus[] = [
  "menunggu_review",
  "diterima",
  "perlu_revisi",
];

export interface MakalahRow extends RowDataPacket {
  id: string | number | bigint;
  kegiatan_id: string | number | bigint;
  user_id: string | number | bigint;
  judul: string;
  nama_file: string;
  storage_path: string;
  ukuran_file: string | number | bigint;
  status_review: MakalahStatus;
  catatan_review: string | null;
  reviewer_id: string | number | bigint | null;
  submitted_at: Date | string;
  reviewed_at: Date | string | null;
  updated_at: Date | string | null;
  nama_peserta?: string | null;
  email_peserta?: string | null;
  nim_peserta?: string | null;
  judul_kegiatan?: string | null;
  kategori_kegiatan?: string | null;
  nama_reviewer?: string | null;
}

export const SELECT_MAKALAH = `
  SELECT pm.id, pm.kegiatan_id, pm.user_id, pm.judul, pm.nama_file,
         pm.storage_path, pm.ukuran_file, pm.status_review,
         pm.catatan_review, pm.reviewer_id, pm.submitted_at,
         pm.reviewed_at, pm.updated_at,
         u.nama AS nama_peserta, u.email AS email_peserta,
         u.nim AS nim_peserta,
         k.judul AS judul_kegiatan, k.kategori AS kategori_kegiatan,
         r.nama AS nama_reviewer
  FROM pengumpulan_makalah pm
  JOIN users u ON u.id = pm.user_id
  JOIN kegiatan k ON k.id = pm.kegiatan_id
  LEFT JOIN users r ON r.id = pm.reviewer_id
`;

function toIsoString(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}

export function isNumericId(value: string): boolean {
  return /^\d+$/.test(value);
}

export function isValidMakalahStatus(value: unknown): value is MakalahStatus {
  return (
    typeof value === "string" &&
    ALLOWED_MAKALAH_STATUSES.includes(value as MakalahStatus)
  );
}

export function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

export function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName).trim();
  const cleaned = base
    .replace(/[\u0000-\u001F\u007F"\\/:*?<>|]/g, "_")
    .replace(/\s+/g, " ");
  const withExt = cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
  if (withExt.length <= 255) return withExt;
  return `${withExt.slice(0, 251)}.pdf`;
}

export function resolveStoragePath(relativePath: string): string | null {
  if (!relativePath || path.isAbsolute(relativePath)) return null;
  const fullPath = path.resolve(MAKALAH_STORAGE_ROOT, relativePath);
  if (!fullPath.startsWith(MAKALAH_STORAGE_ROOT + path.sep)) return null;
  return fullPath;
}

export async function saveMakalahPdfFile(
  kegiatanId: string,
  userId: string,
  buffer: Buffer,
): Promise<string> {
  if (!isNumericId(kegiatanId) || !isNumericId(userId)) {
    throw new Error("ID kegiatan atau pengguna tidak valid.");
  }
  const relativePath = `${kegiatanId}/${userId}-${randomUUID()}.pdf`;
  const fullPath = resolveStoragePath(relativePath);
  if (!fullPath) {
    throw new Error("Lokasi penyimpanan file tidak valid.");
  }
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);
  return relativePath;
}

export async function removeMakalahPdfFile(relativePath: string): Promise<void> {
  const fullPath = resolveStoragePath(relativePath);
  if (!fullPath) return;
  await unlink(fullPath).catch(() => {});
}

export function mapMakalah(row: MakalahRow): Makalah {
  return {
    id: String(row.id),
    kegiatan_id: String(row.kegiatan_id),
    user_id: String(row.user_id),
    judul: row.judul,
    nama_file: row.nama_file,
    ukuran_file: Number(row.ukuran_file),
    status_review: row.status_review,
    catatan_review: row.catatan_review ?? "",
    reviewer_id: row.reviewer_id === null ? null : String(row.reviewer_id),
    submitted_at: toIsoString(row.submitted_at) ?? "",
    reviewed_at: toIsoString(row.reviewed_at),
    updated_at: toIsoString(row.updated_at),
    nama_peserta: row.nama_peserta ?? "",
    email_peserta: row.email_peserta ?? "",
    nim_peserta: row.nim_peserta ?? "",
    judul_kegiatan: row.judul_kegiatan ?? "",
    kategori_kegiatan: row.kategori_kegiatan ?? "",
    nama_reviewer: row.nama_reviewer ?? "",
  };
}

export function summarizeMakalah(list: readonly Makalah[]): MakalahSummary {
  return list.reduce<MakalahSummary>(
    (acc, item) => {
      acc.total += 1;
      acc[item.status_review] += 1;
      return acc;
    },
    { total: 0, menunggu_review: 0, diterima: 0, perlu_revisi: 0 },
  );
}

export async function getMakalahRowById(id: string): Promise<MakalahRow | null> {
  const [rows] = await db.execute<MakalahRow[]>(
    `${SELECT_MAKALAH} WHERE pm.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getMakalahById(id: string): Promise<Makalah | null> {
  const row = await getMakalahRowById(id);
  return row ? mapMakalah(row) : null;
}

export async function getMakalahRowByKegiatanAndUser(
  kegiatanId: string,
  userId: string,
): Promise<MakalahRow | null> {
  const [rows] = await db.execute<MakalahRow[]>(
    `${SELECT_MAKALAH} WHERE pm.kegiatan_id = ? AND pm.user_id = ? LIMIT 1`,
    [kegiatanId, userId],
  );
  return rows[0] ?? null;
}