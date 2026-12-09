import { NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Data login tidak valid." }, { status: 400 });
  }

  const values = body as Record<string, unknown>;
  if (
    typeof values.email !== "string" ||
    typeof values.password !== "string" ||
    (values.role !== "mahasiswa" && values.role !== "panitia" && values.role !== "admin")
  ) {
    return NextResponse.json(
      { error: "Email dan password wajib diisi." },
      { status: 400 },
    );
  }

  const email = values.email.trim();
  const password = values.password;
  if (
    email.length > 191 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length === 0 ||
    password.length > 128
  ) {
    return NextResponse.json(
      { error: "Email atau password salah." },
      { status: 401 },
    );
  }

  try {
    const user = await authenticateUser(email, password);
    if (!user) {
      return NextResponse.json(
        { error: "Email atau password salah, atau akun tidak aktif." },
        { status: 401 },
      );
    }
    if (user.role !== values.role) {
      return NextResponse.json(
        { error: "Role yang dipilih tidak sesuai dengan akun." },
        { status: 403 },
      );
    }

    const rememberMe = values.rememberMe === true;
    const response = NextResponse.json({ success: true, user });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      createSessionToken(user.id, user.role, rememberMe),
      sessionCookieOptions(rememberMe),
    );
    return response;
  } catch (error) {
    console.error("MySQL login error:", error);
    return NextResponse.json(
      { error: "Login gagal karena terjadi kesalahan server." },
      { status: 500 },
    );
  }
}
