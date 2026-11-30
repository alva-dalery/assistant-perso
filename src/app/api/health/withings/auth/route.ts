import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  WITHINGS_CLIENT_COOKIE,
  WITHINGS_STATE_COOKIE,
  getWithingsRedirectUri,
  resolveWithingsCredentials,
  setSecureCookie,
} from "@/lib/withingsServer";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const queryClientId = url.searchParams.get("client_id")?.trim();
  const queryClientSecret = url.searchParams.get("client_secret")?.trim();

  const creds = resolveWithingsCredentials(req);
  const clientId = queryClientId || creds.clientId;
  const clientSecret = queryClientSecret || creds.clientSecret;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/?module=sante&withings_error=missing_credentials", url.origin)
    );
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = getWithingsRedirectUri(req);

  const authUrl = new URL("https://account.withings.com/oauth2_user/authorize2");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("scope", "user.metrics,user.activity");
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authUrl.toString());
  setSecureCookie(res, WITHINGS_STATE_COOKIE, state, 600);

  // Si les identifiants viennent du navigateur, on les garde temporairement en cookie httpOnly pour le callback
  if (queryClientId && queryClientSecret) {
    setSecureCookie(
      res,
      WITHINGS_CLIENT_COOKIE,
      JSON.stringify({ clientId: queryClientId, clientSecret: queryClientSecret }),
      600
    );
  }

  return res;
}
