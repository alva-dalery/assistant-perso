import { NextRequest, NextResponse } from "next/server";
import {
  safeCompare,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/sessionAuth";

/**
 * Protection d'accès "moi uniquement" pour Alfred.
 *
 * Prend en charge :
 *   1. Session par cookie HttpOnly signé (30 jours) via `/login` (idéal iPhone PWA & Face ID)
 *   2. HTTP Basic Auth (`Authorization: Basic ...`) pour les appels API/scripts
 *
 * En local (`npm run dev`), la protection est désactivée.
 */

const SITE_USER = process.env.SITE_USER ?? "";
const SITE_PASSWORD = process.env.SITE_PASSWORD ?? "";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/manifest.json"];

function isPublicPath(pathname: string): boolean {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/icons/")
  );
}

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  // Développement local : accès libre sur localhost.
  if (process.env.NODE_ENV !== "production") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Échec "fermé" : si les variables ne sont pas configurées, on bloque tout.
  if (!SITE_USER || !SITE_PASSWORD) {
    return new NextResponse(
      "Protection non configurée : renseignez SITE_USER et SITE_PASSWORD (voir DEPLOIEMENT.md).",
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  // 1. Vérification du cookie de session (30 jours)
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (await verifySessionToken(sessionCookie, SITE_USER, SITE_PASSWORD)) {
    return withSecurityHeaders(NextResponse.next());
  }

  // 2. Vérification HTTP Basic Auth (compatibilité scripts/curl)
  const authorization = request.headers.get("authorization") ?? "";
  if (authorization.startsWith("Basic ")) {
    try {
      const decoded = atob(authorization.slice(6).trim());
      const separator = decoded.indexOf(":");
      if (separator !== -1) {
        const user = decoded.slice(0, separator);
        const password = decoded.slice(separator + 1);
        if (safeCompare(user, SITE_USER) && safeCompare(password, SITE_PASSWORD)) {
          return withSecurityHeaders(NextResponse.next());
        }
      }
    } catch {
      // ignore invalid base64
    }
  }

  // Non authentifié : 401 pour les API, redirection /login pour les pages
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
