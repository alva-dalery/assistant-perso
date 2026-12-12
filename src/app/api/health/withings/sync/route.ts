import { NextRequest, NextResponse } from "next/server";
import {
  WITHINGS_TOKENS_COOKIE,
  fetchWithingsBiomarkers,
  readWithingsTokens,
  requestWithingsToken,
  resolveWithingsCredentials,
  setSecureCookie,
} from "@/lib/withingsServer";

export async function POST(req: NextRequest) {
  let tokens = readWithingsTokens(req);
  if (!tokens) {
    return NextResponse.json(
      { error: "Compte Withings non connecté. Cliquez sur « Connecter Withings »." },
      { status: 401 }
    );
  }

  const creds = resolveWithingsCredentials(req);
  let tokensRefreshed = false;

  if (Date.now() >= tokens.expires_at) {
    if (!creds.clientId || !creds.clientSecret) {
      return NextResponse.json(
        { error: "Identifiants Withings manquants pour rafraîchir le jeton." },
        { status: 400 }
      );
    }
    try {
      tokens = await requestWithingsToken({
        grant_type: "refresh_token",
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        refresh_token: tokens.refresh_token,
      });
      tokensRefreshed = true;
    } catch (err) {
      const res = NextResponse.json(
        {
          error:
            err instanceof Error
              ? `Session Withings expirée : ${err.message}`
              : "Session Withings expirée, veuillez vous reconnecter.",
        },
        { status: 401 }
      );
      res.cookies.delete(WITHINGS_TOKENS_COOKIE);
      return res;
    }
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { todayYmd?: string };
    const metrics = await fetchWithingsBiomarkers(tokens.access_token, body?.todayYmd);
    const res = NextResponse.json({ ok: true, metrics });
    if (tokensRefreshed) {
      setSecureCookie(res, WITHINGS_TOKENS_COOKIE, JSON.stringify(tokens), 60 * 60 * 24 * 90);
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de récupérer les données Withings.",
      },
      { status: 502 }
    );
  }
}
