import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import type { UserRole } from "@/types/user";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_HASH_LENGTH = 64;

export interface RegisterUserInput {
  email: string;
  password: string;
  nama: string;
  nim?: string;
  nip?: string;
  noTelepon?: string;
  fakultas: string;
  programStudi?: string;
  unitOrganisasi?: string;
  role: "mahasiswa" | "panitia";
  avatarUrl?: string;
}

export interface AuthUser {
  id: string;
  nama: string;
  email: string;
  nim: string | null;
  nip: string | null;
  no_telepon: string | null;
  fakultas: string | null;
  program_studi: string | null;
  unit_organisasi: string | null;
  role: UserRole;
  avatar_url: string | null;
}

interface UserRow extends RowDataPacket {
  id: string | number | bigint;
  nama: string;
  email: string;
  password_hash: string;
  nim: string | null;
  nip: string | null;
  no_telepon: string | null;
  fakultas: string | null;
  program_studi: string | null;
  unit_organisasi: string | null;
  role: string;
  status_akun: "Aktif" | "Nonaktif";
  avatar_url: string | null;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      PASSWORD_HASH_LENGTH,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derivePassword(password, salt);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, encodedSalt, encodedHash] = storedHash.split("$");
  if (algorithm !== "scrypt" || !encodedSalt || !encodedHash) return false;

  const salt = Buffer.from(encodedSalt, "base64url");
  const expectedHash = Buffer.from(encodedHash, "base64url");
  if (salt.length !== 16 || expectedHash.length !== PASSWORD_HASH_LENGTH) return false;

  const actualHash = await derivePassword(password, salt);
  return timingSafeEqual(actualHash, expectedHash);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toAuthUser(row: UserRow): AuthUser | null {
  if (!["mahasiswa", "panitia", "admin"].includes(row.role)) return null;

  return {
    id: String(row.id),
    nama: row.nama,
    email: row.email,
    nim: row.nim,
    nip: row.nip,
    no_telepon: row.no_telepon,
    fakultas: row.fakultas,
    program_studi: row.program_studi,
    unit_organisasi: row.unit_organisasi,
    role: row.role as UserRole,
    avatar_url: row.avatar_url,
  };
}

export async function registerUser(input: RegisterUserInput): Promise<AuthUser> {
  const email = normalizeEmail(input.email);
  const nama = input.nama.trim();
  const password = input.password;

  if (email.length > 191 || !EMAIL_PATTERN.test(email)) {
    throw new AuthError("Masukkan alamat email yang valid.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    throw new AuthError("Password harus terdiri dari 8 sampai 128 karakter.", 400);
  }
  if (!nama || nama.length > 150) {
    throw new AuthError("Nama wajib diisi dan maksimal 150 karakter.", 400);
  }
  if (input.role !== "mahasiswa" && input.role !== "panitia") {
    throw new AuthError("Role pendaftaran tidak valid.", 400);
  }
  if (!input.noTelepon?.trim() || !input.fakultas.trim()) {
    throw new AuthError("Nomor telepon dan fakultas wajib diisi.", 400);
  }
  if (
    (input.role === "mahasiswa" && (!input.nim?.trim() || !input.programStudi?.trim())) ||
    (input.role === "panitia" && (!input.nip?.trim() || !input.unitOrganisasi?.trim()))
  ) {
    throw new AuthError("Lengkapi identitas sesuai role yang dipilih.", 400);
  }
  if (
    (input.nim && input.nim.length > 50) ||
    (input.nip && input.nip.length > 50) ||
    (input.noTelepon && input.noTelepon.length > 30) ||
    input.fakultas.length > 150 ||
    (input.programStudi && input.programStudi.length > 150) ||
    (input.unitOrganisasi && input.unitOrganisasi.length > 150)
  ) {
    throw new AuthError("Salah satu data profil melebihi panjang maksimum.", 400);
  }
  if (input.avatarUrl && Buffer.byteLength(input.avatarUrl, "utf8") > 60_000) {
    throw new AuthError("Ukuran data foto terlalu besar. Pilih foto yang lebih kecil.", 400);
  }

  const passwordHash = await hashPassword(password);
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO users
      (nama, email, password_hash, nim, nip, no_telepon, fakultas, program_studi, unit_organisasi, role, status_akun, avatar_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Aktif', ?)`,
    [
      nama,
      email,
      passwordHash,
      input.nim?.trim() || null,
      input.nip?.trim() || null,
      input.noTelepon?.trim() || null,
      input.fakultas.trim(),
      input.programStudi?.trim() || null,
      input.unitOrganisasi?.trim() || null,
      input.role,
      input.avatarUrl || null,
    ],
  );

  return {
    id: String(result.insertId),
    nama,
    email,
    nim: input.nim?.trim() || null,
    nip: input.nip?.trim() || null,
    no_telepon: input.noTelepon?.trim() || null,
    fakultas: input.fakultas.trim(),
    program_studi: input.programStudi?.trim() || null,
    unit_organisasi: input.unitOrganisasi?.trim() || null,
    role: input.role,
    avatar_url: input.avatarUrl || null,
  };
}

export async function authenticateUser(emailInput: string, password: string): Promise<AuthUser | null> {
  const email = normalizeEmail(emailInput);
  const [rows] = await db.execute<UserRow[]>(
    `SELECT id, nama, email, password_hash, nim, nip, no_telepon, fakultas,
            program_studi, unit_organisasi, role, status_akun, avatar_url
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email],
  );

  const row = rows[0];
  if (!row || row.status_akun !== "Aktif") return null;

  const passwordMatches = await verifyPassword(password, row.password_hash);
  return passwordMatches ? toAuthUser(row) : null;
}

export async function getActiveUserById(id: string): Promise<AuthUser | null> {
  const [rows] = await db.execute<UserRow[]>(
    `SELECT id, nama, email, password_hash, nim, nip, no_telepon, fakultas,
            program_studi, unit_organisasi, role, status_akun, avatar_url
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id],
  );

  const row = rows[0];
  if (!row || row.status_akun !== "Aktif") return null;
  return toAuthUser(row);
}
