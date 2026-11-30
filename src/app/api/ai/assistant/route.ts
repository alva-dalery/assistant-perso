import { NextResponse } from "next/server";
import { callDeepSeekJson, DeepSeekError, resolveDeepSeekConfig } from "@/lib/ai";
import type { BrainDumpConfirmAction, ModuleType } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AssistantRequest {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  context?: {
    userName?: string;
    energyToday?: string;
    moodToday?: string;
    pendingEmailsCount?: number;
    openRemindersToday?: number;
    reminders?: Array<{ title: string; date: string; time: string }>;
    disputes?: Array<{ id: string; title: string; adversary: string; status: string; actionRequired: string }>;
    projects?: Array<{ id: string; title: string; category: string }>;
    shoppingCount?: number;
    pantryCount?: number;
    health?: {
      steps?: number;
      sleepScore?: number;
      sleepHours?: number;
      restingHr?: number;
      hrv?: number;
      weightKg?: number;
      history7d?: Array<{
        date: string;
        steps?: number;
        sleepScore?: number;
        sleepHours?: number;
        weightKg?: number;
      }>;
    };
  };
}

interface AssistantResponse {
  mode: "deepseek" | "local";
  reply: string;
  targetModule: ModuleType;
  moduleLabel: string;
  suggestedAction?: BrainDumpConfirmAction;
}

const MODULE_LABELS_MAP: Record<ModuleType, string> = {
  dashboard: "Dashboard",
  emails: "Secrétariat",
  dressing: "Dressing",
  sante: "Santé",
  tdah_tag: "TDAH & TAG",
  courses: "Food & Courses",
  sport: "Sport",
  litiges: "Litiges",
  projets: "Projets",
  voyage: "Voyage Thaïlande",
  informaticien: "Informaticien Apple",
  apps: "Apps (SideFolder & CallRecap)",
  culture: "Culture",
  historique: "Historique",
  parametres: "Paramètres",
};

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function localFallback(message: string, ctx?: AssistantRequest["context"]): AssistantResponse {
  const lower = message.toLowerCase();

  if (/(pas|withings|sommeil|dormi|poids|vfc|hrv|fréquence|santé)/.test(lower)) {
    const h = ctx?.health;
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const yData = h?.history7d?.find((d) => d.date === yesterday);
    if (/(hier)/.test(lower)) {
      const ySteps = yData?.steps;
      return {
        mode: "local",
        reply:
          ySteps !== undefined
            ? `Hier (${yesterday}), tu as fait ${ySteps.toLocaleString("fr-FR")} pas selon tes données Withings.`
            : `Je n'ai pas le détail exact d'hier (${yesterday}) dans l'historique Withings synchronisé. Aujourd'hui tu es à ${(h?.steps ?? 0).toLocaleString("fr-FR")} pas.`,
        targetModule: "sante",
        moduleLabel: MODULE_LABELS_MAP.sante,
      };
    }
    return {
      mode: "local",
      reply: `Aujourd'hui (Withings) : ${(h?.steps ?? 0).toLocaleString("fr-FR")} pas, sommeil ${h?.sleepHours ?? "—"}h (score ${h?.sleepScore ?? "—"}/100).`,
      targetModule: "sante",
      moduleLabel: MODULE_LABELS_MAP.sante,
    };
  }
  if (/(tdah|tag|anxiété|angoisse|rumination|paralysie|bloqué|procrastin|surcharge|respiration)/.test(lower)) {
    return {
      mode: "local",
      reply: "Je suis là pour t'aider à redescendre ou débloquer la situation en 1 micro-étape dans la section TDAH & TAG.",
      targetModule: "tdah_tag",
      moduleLabel: MODULE_LABELS_MAP.tdah_tag,
    };
  }
  if (/(mac|macbook|apple|informaticien|lent|batterie|wifi|wi-fi|stockage|crash|autorisation)/.test(lower)) {
    return {
      mode: "local",
      reply: "Je peux diagnostiquer ton MacBook Pro étape par étape dans la section Informaticien Apple.",
      targetModule: "informaticien",
      moduleLabel: MODULE_LABELS_MAP.informaticien,
    };
  }
  if (/(voyage|thaïlande|thailande|bangkok|chiang mai|vol|hôtel|itinéraire)/.test(lower)) {
    return {
      mode: "local",
      reply: "Ton carnet de voyage interactif Thaïlande (carte, étapes, documents) est prêt dans la section Voyage.",
      targetModule: "voyage",
      moduleLabel: MODULE_LABELS_MAP.voyage,
    };
  }
  if (/(sidefolder|callrecap|petite app|mes apps|application)/.test(lower)) {
    return {
      mode: "local",
      reply: "Tes deux applications macOS (SideFolder et CallRecap) sont centralisées dans la section Apps.",
      targetModule: "apps",
      moduleLabel: MODULE_LABELS_MAP.apps,
    };
  }
  if (/(litige|maman|allianz|bnc|cofidis|panneaux|banquier|avocat|courrier|plainte)/.test(lower)) {
    const count = ctx?.disputes?.length ?? 0;
    return {
      mode: "local",
      reply: `Tu as ${count} dossier(s) de litige suivis (Allianz, BNC, Litiges Maman). Ouvre Litiges pour voir les actions urgentes et pièces.`,
      targetModule: "litiges",
      moduleLabel: MODULE_LABELS_MAP.litiges,
    };
  }
  if (/(mail|email|gmail|boîte|secrétariat|répondre)/.test(lower)) {
    return {
      mode: "local",
      reply: `Tu as ${ctx?.pendingEmailsCount ?? 0} email(s) en attente dans le Secrétariat Gmail.`,
      targetModule: "emails",
      moduleLabel: MODULE_LABELS_MAP.emails,
    };
  }
  if (/(acheter|course|courses|frigo|recette|manger|dîner)/.test(lower)) {
    return {
      mode: "local",
      reply: "Je peux ajouter cet article à ton liste de courses ou consulter tes recettes Focus.",
      targetModule: "courses",
      moduleLabel: MODULE_LABELS_MAP.courses,
      suggestedAction: /(acheter|course|prendre)/.test(lower)
        ? {
            actionType: "add_shopping",
            targetModule: "courses",
            moduleLabel: MODULE_LABELS_MAP.courses,
            summary: message,
            suggestion: "Ajouter à la liste de courses",
            payload: { title: message.replace(/^(ajoute|ajouter|acheter)\s+/i, "").trim() || message, category: "Courses", priceEst: 3.5 },
          }
        : undefined,
    };
  }

  return {
    mode: "local",
    reply: `Voici ton situation du jour : ${ctx?.openRemindersToday ?? 0} rappel(s) ouvert(s), ${ctx?.pendingEmailsCount ?? 0} email(s) à traiter et ${ctx?.disputes?.length ?? 0} litige(s) en suivi.`,
    targetModule: "dashboard",
    moduleLabel: MODULE_LABELS_MAP.dashboard,
    suggestedAction: {
      actionType: "add_reminder",
      targetModule: "dashboard",
      moduleLabel: "Rappels",
      summary: message,
      suggestion: "Créer un rappel pour aujourd'hui",
      payload: { title: message, date: todayIso(), time: "10:00" },
    },
  };
}

export async function POST(request: Request) {
  let body: AssistantRequest;
  try {
    body = (await request.json()) as AssistantRequest;
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) {
    return NextResponse.json({ error: "Message vide." }, { status: 400 });
  }

  const config = resolveDeepSeekConfig(request);
  if (!config) {
    return NextResponse.json(localFallback(message, body.context));
  }

  try {
    const ctx = body.context ?? {};
    const { data } = await callDeepSeekJson<{
      reply: string;
      targetModule: ModuleType;
      suggestedAction?: {
        actionType: BrainDumpConfirmAction["actionType"];
        summary: string;
        suggestion: string;
        payload: BrainDumpConfirmAction["payload"];
      };
    }>({
      request,
      messages: [
        {
          role: "system",
          content: `Tu es Alfred (tutoie toujours Alva ; Alva est une femme, accorde toujours les adjectifs et participes passés au féminin), l'assistant personnel central d'Alva (adapté TDAH : clair, direct, sans surcharge).
Tu orchestres toutes ses sous-compétences :
- "emails" : Secrétariat Gmail (tri, réponses)
- "litiges" : Dossiers juridiques (Allianz péroné, BNC carte, Litige Maman Faux Banquier, Litige Maman Panneaux Solaires)
- "voyage" : Carnet de voyage Thaïlande
- "informaticien" : Informaticien Apple / dépannage MacBook Pro
- "apps" : Petites apps macOS créées (SideFolder, CallRecap)
- "projets" : Projets DIY / perso (Bain Nordique, etc.)
- "sante" : Santé, sommeil, VFC, énergie, compléments
- "tdah_tag" : Accompagnement quotidien TDAH & TAG (paralysie, procrastination, ruminations anxieuses, respiration 4-7-8, surcharge mentale)
- "courses" : Frigo, recettes dopamine, liste de courses
- "dressing" : Vêtements, tenues, valise
- "sport" : Séances adaptées à l'énergie
- "culture" : Livres, films, expos
- "dashboard" : Agenda, rappels, vue globale

Contexte actuel :
- Utilisateur : ${ctx.userName ?? "Alva"} (énergie: ${ctx.energyToday ?? "medium"}, humeur du moment: ${ctx.moodToday ?? "non précisée"})
- Emails en attente : ${ctx.pendingEmailsCount ?? 0}
- Rappels ouverts aujourd'hui : ${ctx.openRemindersToday ?? 0}
- Litiges : ${JSON.stringify(ctx.disputes ?? [])}
- Projets : ${JSON.stringify(ctx.projects ?? [])}
- Données Santé / Withings : ${JSON.stringify(ctx.health ?? {})}
- Date du jour : ${todayIso()} (hier : ${new Date(Date.now() - 86400000).toISOString().slice(0, 10)})

Réponds uniquement en JSON valide :
{
  "reply": "Réponse claire et utile à Alva (2-4 phrases max), en tenant compte du contexte réel.",
  "targetModule": "une des clés de module ci-dessus",
  "suggestedAction": { // OPTIONNEL : uniquement si une action concrète est pertinente (ex: ajouter rappel, course, note litige, tâche projet)
    "actionType": "add_reminder" | "add_shopping" | "add_pantry" | "add_project_task" | "add_dispute_note",
    "summary": "Résumé court de l'action",
    "suggestion": "Libellé du bouton d'action (ex: Ajouter aux courses)",
    "payload": { "title": "...", "date": "${todayIso()}", "time": "10:00", "disputeId": "...", "projectId": "..." }
  }
}`,
        },
        ...(body.history ?? []).slice(-6),
        { role: "user", content: message },
      ],
      temperature: 0.3,
    });

    const targetModule = (data.targetModule in MODULE_LABELS_MAP ? data.targetModule : "dashboard") as ModuleType;
    const moduleLabel = MODULE_LABELS_MAP[targetModule];

    const suggestedAction: BrainDumpConfirmAction | undefined =
      data.suggestedAction && data.suggestedAction.actionType !== "none"
        ? {
            actionType: data.suggestedAction.actionType,
            targetModule,
            moduleLabel,
            summary: data.suggestedAction.summary || message,
            suggestion: data.suggestedAction.suggestion || "Exécuter l'action",
            payload: data.suggestedAction.payload ?? {},
          }
        : undefined;

    return NextResponse.json({
      mode: "deepseek",
      reply: data.reply,
      targetModule,
      moduleLabel,
      suggestedAction,
    } satisfies AssistantResponse);
  } catch (err) {
    if (err instanceof DeepSeekError) {
      return NextResponse.json(localFallback(message, body.context));
    }
    return NextResponse.json(localFallback(message, body.context));
  }
}
