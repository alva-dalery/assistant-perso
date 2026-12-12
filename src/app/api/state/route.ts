import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { AppState } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set(["default", "culture"]);

function resolveStateKey(request: Request): string {
  const key = new URL(request.url).searchParams.get("key")?.trim() ?? "default";
  return ALLOWED_KEYS.has(key) ? key : "default";
}

export async function GET(request: Request) {
  const rowId = resolveStateKey(request);
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ configured: false, state: null });
  }

  try {
    const { data, error } = await supabase
      .from("alfred_state")
      .select("data, updated_at")
      .eq("id", rowId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ configured: true, state: null, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      configured: true,
      state: (data?.data as AppState | undefined) ?? null,
      updatedAt: data?.updated_at ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { configured: true, state: null, error: err instanceof Error ? err.message : "Erreur Supabase" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const rowId = resolveStateKey(request);
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ configured: false, ok: false });
  }

  let body: { state?: AppState };
  try {
    body = (await request.json()) as { state?: AppState };
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  if (!body.state || typeof body.state !== "object") {
    return NextResponse.json({ error: "Champ state manquant" }, { status: 400 });
  }

  try {
    const updatedAt = new Date().toISOString();
    const { error } = await supabase.from("alfred_state").upsert(
      {
        id: rowId,
        data: body.state,
        updated_at: updatedAt,
      },
      { onConflict: "id" }
    );

    if (error) {
      return NextResponse.json({ configured: true, ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ configured: true, ok: true, updatedAt });
  } catch (err) {
    return NextResponse.json(
      { configured: true, ok: false, error: err instanceof Error ? err.message : "Erreur Supabase" },
      { status: 500 }
    );
  }
}
