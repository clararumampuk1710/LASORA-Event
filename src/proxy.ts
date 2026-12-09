import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const ROLE_DASHBOARD = {
  admin: "/admin/dashboard",
  panitia: "/panitia/dashboard",
  mahasiswa: "/mahasiswa/dashboard",
} as const;

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const requiredRole = pathname.startsWith("/admin")
    ? "admin"
    : pathname.startsWith("/panitia")
      ? "panitia"
      : "mahasiswa";
  const claims = verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (!claims) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (claims.role !== requiredRole) {
    return NextResponse.redirect(new URL(ROLE_DASHBOARD[claims.role], request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/panitia/:path*", "/mahasiswa/:path*"],
};
