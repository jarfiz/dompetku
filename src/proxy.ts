import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PROTECTED_PATHS = [
  "/",
  "/wallets",
  "/categories",
  "/transactions",
  "/settings",
];
const AUTH_PATHS = ["/login", "/register"];

function matchesPath(pathname: string, targets: string[]): boolean {
  return targets.some((target) =>
    target === "/"
      ? pathname === "/"
      : pathname === target || pathname.startsWith(`${target}/`)
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = getSessionCookie(request);

  if (matchesPath(pathname, PROTECTED_PATHS) && !sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (matchesPath(pathname, AUTH_PATHS) && sessionCookie) {
    const homeUrl = new URL("/", request.url);
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/wallets/:path*",
    "/categories/:path*",
    "/transactions/:path*",
    "/settings/:path*",
    "/login",
    "/register",
  ],
};
