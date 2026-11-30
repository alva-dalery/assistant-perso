import { NextRequest, NextResponse } from "next/server";
import {
  WITHINGS_STATE_COOKIE,
  WITHINGS_TOKENS_COOKIE,
  getWithingsRedirectUri,
  requestWithingsToken,
  resolveWithingsCredentials,
  setSecureCookie,
} from "@/lib/withingsServer";

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");
  const expectedState = req.cookies.get(WITHINGS_STATE_COOKIE)?.value;

  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/?module=sante&withings_error=${encodeURIComponent(errorParam)}`, url.origin)
    );
  }

  // Ping de vérification du bouton "Test" sur developer.withings.com
  if (!code && !state) {
    return NextResponse.json({ ok: true, service: "withings-callback" });
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      new URL("/?module=sante&withings_error=invalid_state", url.origin)
    );
  }

  const creds = resolveWithingsCredentials(req);
  if (!creds.clientId || !creds.clientSecret) {
    return NextResponse.redirect(
      new URL("/?module=sante&withings_error=missing_credentials", url.origin)
    );
  }

  try {
    const tokens = await requestWithingsToken({
      grant_type: "authorization_code",
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      code,
      redirect_uri: getWithingsRedirectUri(req),
    });

    const res = NextResponse.redirect(
      new URL("/?module=sante&withings=connected", url.origin)
    );
    res.cookies.delete(WITHINGS_STATE_COOKIE);
    setSecureCookie(res, WITHINGS_TOKENS_COOKIE, JSON.stringify(tokens), 60 * 60 * 24 * 90);
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "oauth_failed";
    return NextResponse.redirect(
      new URL(`/?module=sante&withings_error=${encodeURIComponent(msg)}`, url.origin)
    );
  }
}
