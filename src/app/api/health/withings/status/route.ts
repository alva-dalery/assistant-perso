import { NextRequest, NextResponse } from "next/server";
import {
  getWithingsRedirectUri,
  readWithingsTokens,
  resolveWithingsCredentials,
} from "@/lib/withingsServer";

export async function GET(req: NextRequest) {
  const creds = resolveWithingsCredentials(req);
  const tokens = readWithingsTokens(req);

  return NextResponse.json({
    configured: creds.source !== "none",
    source: creds.source,
    connected: Boolean(tokens),
    userid: tokens?.userid ?? null,
    redirectUri: getWithingsRedirectUri(req),
  });
}
