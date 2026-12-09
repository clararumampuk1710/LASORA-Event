import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getActiveUserById, type AuthUser } from "@/lib/auth";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import type { UserRole } from "@/types/user";

type ApiAuthResult =
  | { user: AuthUser; response: null }
  | { user: null; response: NextResponse };

export async function requireApiUser(allowedRoles?: readonly UserRole[]): Promise<ApiAuthResult> {
  const cookieStore = await cookies();
  const claims = verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!claims) {
    return {
      user: null,
      response: NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 }),
    };
  }

  const user = await getActiveUserById(claims.sub);
  if (!user || user.role !== claims.role) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Sesi tidak valid atau akun tidak aktif." },
        { status: 401 },
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Anda tidak memiliki izin untuk melakukan tindakan ini." },
        { status: 403 },
      ),
    };
  }

  return { user, response: null };
}
