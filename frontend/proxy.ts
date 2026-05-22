import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

const handleI18nRouting = createMiddleware({
  locales: ["en", "ar", "ur"],
  defaultLocale: "ar",
  localePrefix: "as-needed",
});

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Handle i18n routing first
  const response = handleI18nRouting(request);

  // 2. Auth & Role logic
  const token = request.cookies.get("token")?.value;
  const userRole = request.cookies.get("user_role")?.value;

  // Helper to check paths regardless of locale prefix
  const isPath = (path: string) =>
    pathname === path ||
    pathname.startsWith(`/en${path}`) ||
    pathname.startsWith(`/ar${path}`) ||
    pathname.startsWith(`/ur${path}`);

  const startsWith = (path: string) =>
    pathname.startsWith(path) ||
    pathname.startsWith(`/en${path}`) ||
    pathname.startsWith(`/ar${path}`) ||
    pathname.startsWith(`/ur${path}`);

  const isAuthPage =
    startsWith("/auth/login") ||
    startsWith("/auth/signup") ||
    startsWith("/auth/forgot-password") ||
    startsWith("/auth/reset-password");

  const isDashboardPage = startsWith("/dashboard");
  const isPublicKafalaPage = isPath("/dashboard/kafala-transfer");

  // If user is authenticated and tries to access auth pages, redirect to dashboard
  if (token && isAuthPage) {
    const localeMatch = pathname.match(/^\/(en|ar|ur)/);
    const locale = localeMatch ? localeMatch[0] : "";
    if (userRole === "OFFICE") {
      return NextResponse.redirect(
        new URL(`${locale}/dashboard/office`, request.url)
      );
    } else if (userRole === "SPONSOR") {
      return NextResponse.redirect(
        new URL(`${locale}/dashboard/sponsor`, request.url)
      );
    }
    return NextResponse.redirect(new URL(`${locale}/dashboard`, request.url));
  }

  // If user is NOT authenticated and tries to access dashboard, redirect to login
  if (!token && isDashboardPage && !isPublicKafalaPage) {
    const localeMatch = pathname.match(/^\/(en|ar|ur)/);
    const locale = localeMatch ? localeMatch[0] : "";
    const loginUrl = new URL(`${locale}/auth/login`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Role based protection
  if (token && isDashboardPage) {
    const localeMatch = pathname.match(/^\/(en|ar|ur)/);
    const locale = localeMatch ? localeMatch[0] : "";

    // Protect Office routes
    if (
      startsWith("/dashboard/office") &&
      !startsWith("/dashboard/office-details") &&
      userRole !== "OFFICE"
    ) {
      if (userRole === "SPONSOR") {
        return NextResponse.redirect(
          new URL(`${locale}/dashboard/sponsor`, request.url)
        );
      }
      return NextResponse.redirect(new URL(`${locale}/dashboard`, request.url));
    }

    // Prevent Office users from viewing office details
    if (startsWith("/dashboard/office-details") && userRole === "OFFICE") {
      return NextResponse.redirect(
        new URL(`${locale}/dashboard/office`, request.url)
      );
    }

    // Protect Sponsor routes
    if (startsWith("/dashboard/sponsor") && userRole !== "SPONSOR") {
      if (userRole === "OFFICE") {
        return NextResponse.redirect(
          new URL(`${locale}/dashboard/office`, request.url)
        );
      }
      return NextResponse.redirect(new URL(`${locale}/dashboard`, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
export default proxy;
