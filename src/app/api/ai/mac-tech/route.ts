import { NextResponse } from "next/server";
import { callDeepSeekJson, DeepSeekError } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface MacTechRequest {
  problem: string;
}

interface MacTechResponse {
  diagnosis: string;
  urgency: "faible" | "moderee" | "elevee";
  steps: Array<{
    title: string;
    detail: string;
    where?: string;
    command?: string;
  }>;
  warning?: string;
}

export async function POST(request: Request) {
  let body: MacTechRequest;
  try {
    body = (await request.json()) as MacTechRequest;
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const problem = body.problem?.trim();
  if (!problem) {
    return NextResponse.json({ error: "Décris le souci rencontré sur ton MacBook Pro." }, { status: 400 });
  }

  try {
    const { data, model } = await callDeepSeekJson<MacTechResponse>({
      request,
      messages: [
        {
          role: "system",
          content: `Tu es l'informaticien Apple personnel d'Alva (tutoie toujours Alva), expert macOS et MacBook Pro (Apple Silicon / Intel).
Ton rôle est de diagnostiquer le problème et de donner des étapes de réparation claires, rassurantes, sans jargon inutile, adaptées à un utilisateur sur macOS.
Ne propose JAMAIS de commande destructrice (rm -rf, formatage, etc.) sans avertissement explicite.
Réponds uniquement en JSON valide :
{
  "diagnosis": "Explication simple et directe de la cause probable (2-3 phrases max)",
  "urgency": "faible" | "moderee" | "elevee",
  "steps": [
    {
      "title": "Titre court de l'étape",
      "detail": "Action précise à faire pas à pas",
      "where": "Ex: Réglages Système > Batterie (optionnel)",
      "command": "Commande Terminal sûre si vraiment utile (optionnel, sinon omettre)"
    }
  ],
  "warning": "Précaution éventuelle ou quand contacter Apple (optionnel)"
}`,
        },
        {
          role: "user",
          content: `Souci sur mon MacBook Pro : ${problem}`,
        },
      ],
      temperature: 0.3,
    });

    return NextResponse.json({ ...data, model });
  } catch (err) {
    if (err instanceof DeepSeekError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erreur lors du diagnostic MacBook Pro." },
      { status: 500 }
    );
  }
}
