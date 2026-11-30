import { NextResponse } from "next/server";
import { callDeepSeekJson, resolveDeepSeekConfig } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type TdahTagMode = "unblock" | "calm_tag" | "triage";

interface TdahTagRequest {
  mode: TdahTagMode;
  text: string;
  energyToday?: string;
  moodToday?: string;
}

interface TdahTagResponse {
  mode: "deepseek" | "local";
  headline: string;
  reassurance: string;
  microSteps: Array<{
    title: string;
    duration: string;
    tip: string;
  }>;
  inControl?: string[];
  letGo?: string[];
  suggestedReminderTitle?: string;
}

function localFallback(mode: TdahTagMode, text: string): TdahTagResponse {
  const clean = text.trim();
  if (mode === "calm_tag") {
    return {
      mode: "local",
      headline: "On coupe la boucle anxieuse ensemble",
      reassurance:
        "Ton cerveau cherche à toi protéger en anticipant le pire, mais vous n'avez pas besoin de tout résoudre ce soir.",
      microSteps: [
        {
          title: "Ancrage physique 30 secondes",
          duration: "30 sec",
          tip: "Pose les deux pieds bien à plat au sol, relâchez les épaules et expirez plus longuement que vous n'inspirez.",
        },
        {
          title: "Une seule vérification factuelle (ou report volontaire)",
          duration: "2 min",
          tip: "Si rien ne peut être réglé là maintenant, notez-le pour demain matin et autorisez-vous à fermer le dossier.",
        },
      ],
      inControl: [
        "Faire une pause de 2 minutes pour calmer le système nerveux",
        "Noter la pensée pour la sortir de ton tête",
      ],
      letGo: [
        "Les scénarios catastrophes non vérifiés",
        "La réaction des autres ou les réponses attendues hors horaires",
      ],
      suggestedReminderTitle: `Point calme demain : ${clean.slice(0, 60)}`,
    };
  }

  if (mode === "triage") {
    return {
      mode: "local",
      headline: "Une seule chose à la fois (le reste attendra)",
      reassurance:
        "Quand tout semble urgent en même temps, le TDAH bloque. On garde 1 seule micro-action maintenant et on met le reste de côté.",
      microSteps: [
        {
          title: `Micro-pas sur : ${clean.slice(0, 50)}`,
          duration: "5 min",
          tip: "Ouvre seulement le document ou notez 3 mots. Pas besoin de finir, juste amorcer.",
        },
        {
          title: "Mettre le reste en pause sans culpabilité",
          duration: "1 min",
          tip: "Tout ce qui n'est pas cette micro-action est officiellement reporté à plus tard.",
        },
      ],
      suggestedReminderTitle: clean.slice(0, 70),
    };
  }

  return {
    mode: "local",
    headline: "Démarrage sans friction (règle des 2 minutes)",
    reassurance:
      "La paralysie TDAH vient souvent d'une tâche qui paraît trop grosse ou floue. On la réduit à un geste minuscule.",
    microSteps: [
      {
        title: "Ouvrir juste ce qu'il faut (sans rien faire d'autre)",
        duration: "2 min",
        tip: "Ouvre l'onglet, le fichier ou le brouillon. Si tu veux arrêter après 2 minutes, c'est déjà une victoire.",
      },
      {
        title: "Faire 1 seule petite brique imparfaite",
        duration: "5 min",
        tip: "Visez un brouillon moche ou une première ligne, jamais la perfection.",
      },
      {
        title: "Célébrer l'amorce et respirer",
        duration: "1 min",
        tip: "Le plus dur était de démarrer, vous venez de casser l'inertie.",
      },
    ],
    suggestedReminderTitle: `Micro-pas : ${clean.slice(0, 60)}`,
  };
}

export async function POST(request: Request) {
  let body: TdahTagRequest;
  try {
    body = (await request.json()) as TdahTagRequest;
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const text = body.text?.trim();
  const mode: TdahTagMode =
    body.mode === "calm_tag" || body.mode === "triage" ? body.mode : "unblock";

  if (!text) {
    return NextResponse.json({ error: "Écris quelques mots pour que je puisse t'aider." }, { status: 400 });
  }

  if (!resolveDeepSeekConfig(request)) {
    return NextResponse.json(localFallback(mode, text));
  }

  try {
    const modePrompt =
      mode === "calm_tag"
        ? "L'utilisateur a une rumination ou un pic d'anxiété (TAG). Aide-le à redescendre, trie ce qui est sous contrôle vs hors contrôle, et donne 2 micro-gestes apaisants."
        : mode === "triage"
          ? "L'utilisateur est en surcharge mentale (TDAH + TAG). Extrais UNE seule priorité minuscule et douce, déculpabilise sur le reste, et propose 2 micro-étapes maximum."
          : "L'utilisateur est en paralysie TDAH devant une tâche. Découpe en 3 micro-étapes ultra-douces dont la première prend 2 minutes maximum.";

    const { data } = await callDeepSeekJson<Omit<TdahTagResponse, "mode">>({
      request,
      messages: [
        {
          role: "system",
          content: `Tu es un accompagnant spécialisé TDAH (tutoie toujours Alva ; Alva est une femme, accorde toujours les adjectifs et participes passés au féminin) & Trouble Anxieux Généralisé (TAG), chaleureux, concret, zéro culpabilité, phrases courtes.
Énergie du jour de l'utilisateur : ${body.energyToday ?? "medium"}.
Humeur du moment : ${body.moodToday ?? "non précisée"}.
${modePrompt}

Réponds uniquement en JSON valide :
{
  "headline": "Titre court et apaisant",
  "reassurance": "1 à 2 phrases chaleureuses qui valident sans dramatiser",
  "microSteps": [
    { "title": "Action concrète", "duration": "2 min", "tip": "Astuce douce anti-blocage" }
  ],
  "inControl": ["Uniquement si mode calm_tag : ce qui est sous contrôle maintenant"],
  "letGo": ["Uniquement si mode calm_tag : ce qu'on peut lâcher pour l'instant"],
  "suggestedReminderTitle": "Titre court si l'utilisateur veut en faire un rappel"
}`,
        },
        { role: "user", content: text },
      ],
      temperature: 0.35,
    });

    return NextResponse.json({ ...data, mode: "deepseek" } satisfies TdahTagResponse);
  } catch {
    return NextResponse.json(localFallback(mode, text));
  }
}
