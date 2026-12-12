import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VOYAGE_BUDGET_ROW_ID = "voyage-thailande-budget";

interface VoyageBudgetPayload {
  expenses: unknown[];
  monthlyBudget: number;
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ configured: false, data: null });
  }

  try {
    const { data, error } = await supabase
      .from("alfred_state")
      .select("data, updated_at")
      .eq("id", VOYAGE_BUDGET_ROW_ID)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { configured: true, data: null, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      configured: true,
      data: (data?.data as VoyageBudgetPayload | undefined) ?? null,
      updatedAt: data?.updated_at ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        data: null,
        error: err instanceof Error ? err.message : "Erreur Supabase",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ configured: false, ok: false });
  }

  let body: Partial<VoyageBudgetPayload>;
  try {
    body = (await request.json()) as Partial<VoyageBudgetPayload>;
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  if (!Array.isArray(body.expenses) || typeof body.monthlyBudget !== "number") {
    return NextResponse.json(
      { error: "Champs expenses ou monthlyBudget invalides" },
      { status: 400 }
    );
  }

  try {
    const updatedAt = new Date().toISOString();
    const { error } = await supabase.from("alfred_state").upsert(
      {
        id: VOYAGE_BUDGET_ROW_ID,
        data: {
          expenses: body.expenses,
          monthlyBudget: body.monthlyBudget,
        },
        updated_at: updatedAt,
      },
      { onConflict: "id" }
    );

    if (error) {
      return NextResponse.json(
        { configured: true, ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ configured: true, ok: true, updatedAt });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        ok: false,
        error: err instanceof Error ? err.message : "Erreur Supabase",
      },
      { status: 500 }
    );
  }
}
