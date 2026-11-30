import { NextResponse } from "next/server";
import {
  createSessionToken,
  safeCompare,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
} from "@/lib/sessionAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const siteUser = process.env.SITE_USER ?? "";
  const sitePassword = process.env.SITE_PASSWORD ?? "";

  if (process.env.NODE_ENV === "production" && (!siteUser || !sitePassword)) {
    return NextResponse.json(
      { error: "SITE_USER et SITE_PASSWORD non configurés." },
      { status: 503 }
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const username = body.username?.trim() ?? "";
  const password = body.password ?? "";

  if (
    process.env.NODE_ENV === "production" &&
    (!safeCompare(username, siteUser) || !safeCompare(password, sitePassword))
  ) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401 });
  }

  const token = await createSessionToken(
    siteUser || username || "alva",
    sitePassword || "local-dev-secret"
  );

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });

  return response;
}
