import { NextResponse } from "next/server";
import {
  WITHINGS_CLIENT_COOKIE,
  WITHINGS_STATE_COOKIE,
  WITHINGS_TOKENS_COOKIE,
} from "@/lib/withingsServer";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(WITHINGS_TOKENS_COOKIE);
  res.cookies.delete(WITHINGS_STATE_COOKIE);
  res.cookies.delete(WITHINGS_CLIENT_COOKIE);
  return res;
}
