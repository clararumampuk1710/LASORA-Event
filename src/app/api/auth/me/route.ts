import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getActiveUserById } from "@/lib/auth";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const claims = verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!claims) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  try {
    const user = await getActiveUserById(claims.sub);
    if (!user || user.role !== claims.role) {
      const response = NextResponse.json(
        { error: "Sesi tidak valid atau akun tidak aktif." },
        { status: 401 },
      );
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("MySQL session lookup error:", error);
    return NextResponse.json(
      { error: "Sesi tidak dapat diverifikasi saat ini." },
      { status: 500 },
    );
  }
}
