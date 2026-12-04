// middleware.js
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Halaman login guru tetap terbuka, namun arahkan ke dashboard jika sudah login
  if (pathname === "/teacher/login") {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
    const authSecret = process.env.AUTH_SECRET;
    const session = await verifySessionToken(sessionCookie?.value, authSecret);

    if (session) {
      const redirectTo = request.nextUrl.searchParams.get("redirect");
      const target =
        redirectTo && redirectTo.startsWith("/teacher") && redirectTo !== "/teacher/login"
          ? redirectTo
          : "/teacher/dashboard";
      return NextResponse.redirect(new URL(target, request.url));
    }

    return NextResponse.next();
  }

  // Daftar kelas (GET) dibutuhkan halaman utama siswa untuk pilihan rombel
  if (pathname === "/api/teacher/classes" && request.method === "GET") {
    return NextResponse.next();
  }

  const isTeacherPage = pathname.startsWith("/teacher");
  const isTeacherApi = pathname.startsWith("/api/teacher");

  if (isTeacherPage || isTeacherApi) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
    const authSecret = process.env.AUTH_SECRET;
    const session = await verifySessionToken(sessionCookie?.value, authSecret);

    if (!session) {
      if (isTeacherApi) {
        return NextResponse.json(
          { error: "Akses ditolak. Silakan login sebagai guru terlebih dahulu." },
          { status: 401 }
        );
      }

      const loginUrl = new URL("/teacher/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/teacher/:path*", "/api/teacher/:path*"],
};
