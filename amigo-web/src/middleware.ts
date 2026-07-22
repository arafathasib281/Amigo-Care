import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "amigo_session";
const secretKey = new TextEncoder().encode(
  process.env.AMIGO_SESSION_SECRET || "amigo-dev-secret-change-me-please-32chars"
);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;

  let session: { sub: string; role: string; name: string } | null = null;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secretKey);
      session = payload as any;
    } catch {
      session = null;
    }
  }

  const isStaffPath = pathname.startsWith("/staff");
  const isPatientPath = pathname.startsWith("/patient");

  if ((isStaffPath || isPatientPath) && !session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isStaffPath && session?.role !== "STAFF") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isPatientPath && session?.role !== "PATIENT") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/staff/:path*", "/patient/:path*"],
};
