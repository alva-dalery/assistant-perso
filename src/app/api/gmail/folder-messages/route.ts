import { NextResponse } from "next/server";
import { describeGmailError, isGmailConfigured, listFolderMessages } from "@/lib/gmail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export async function GET(request: Request) {
  if (!isGmailConfigured()) {
    return NextResponse.json(
      { error: describeGmailError(new Error("not configured")), messages: [], total: 0 },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { searchParams } = new URL(request.url);
  const folder = searchParams.get("folder")?.trim() ?? "";
  if (!folder) {
    return NextResponse.json(
      { error: "Paramètre folder manquant.", messages: [], total: 0 },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawKeywords = searchParams.get("keywords")?.trim() ?? "";
  const keywords = rawKeywords
    .split(",")
    .map((k) => normalizeText(k.trim()))
    .filter((k) => k.length >= 2);

  const requested = Number(searchParams.get("limit") ?? "150");
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), 500)
    : 150;

  try {
    const { messages, total } = await listFolderMessages(folder, limit);

    const enriched = messages.map((msg) => {
      const haystack = normalizeText(
        `${msg.subject} ${msg.fromName} ${msg.fromEmail}`
      );
      const matchedKeywords =
        keywords.length === 0
          ? []
          : keywords.filter((kw) => haystack.includes(kw));
      return {
        ...msg,
        matchedKeywords,
        isRelevant: keywords.length === 0 || matchedKeywords.length > 0,
      };
    });

    return NextResponse.json(
      {
        folder,
        total,
        fetched: enriched.length,
        relevantCount: enriched.filter((m) => m.isRelevant).length,
        messages: enriched,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: describeGmailError(error), messages: [], total: 0 },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
