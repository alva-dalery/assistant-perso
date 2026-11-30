import React, { useEffect, useState } from "react";
import {
  HeartHandshake,
  Sparkles,
  Wind,
  Zap,
  Layers,
  Check,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Loader2,
  Focus,
  ShieldCheck,
  CloudOff,
} from "lucide-react";
import { aiPost } from "@/lib/aiClient";
import { todayDateString } from "@/lib/storage";
import type { EnergyLevel, MoodState, ReminderItem } from "@/types";

interface TdahTagModuleProps {
  energyToday: EnergyLevel;
  moodToday?: MoodState;
  onSetMood: (mood: MoodState) => void;
  onAddReminder: (reminder: Omit<ReminderItem, "id" | "completed">) => void;
  onToggleFocusMode: () => void;
}

const MOOD_PRESETS: Array<{
  id: MoodState;
  label: string;
  image: string;
  recommendedMode: HelpMode;
  advice: string;
}> = [
  {
    id: "enthousiaste",
    label: "Enthousiaste",
    image: "/moods/enthousiaste.png",
    recommendedMode: "unblock",
    advice: "Belle énergie montante ! Profitez-en pour lancer un Sprint doux sur une tâche qui vous motive.",
  },
  {
    id: "bien",
    label: "Joyeuse",
    image: "/moods/bien.png",
    recommendedMode: "unblock",
    advice: "Belle fenêtre d'énergie : protégez votre focus avec le Sprint doux ou le Mode Focus.",
  },
  {
    id: "reconnaissant",
    label: "Apaisée",
    image: "/moods/reconnaissant.png",
    recommendedMode: "unblock",
    advice: "État serein et stable : idéal pour avancer doucement sans pression.",
  },
  {
    id: "energique",
    label: "Énergique",
    image: "/moods/energique.png",
    recommendedMode: "unblock",
    advice: "Pleine batterie ! Choisis une priorité concrète et lance le Mode Focus.",
  },
  {
    id: "sensible",
    label: "Sensible",
    image: "/moods/sensible.png",
    recommendedMode: "calm_tag",
    advice: "Journée plus fragile émotionnellement : sois ultra-douce avec toi-même et respire un coup.",
  },
  {
    id: "disperse",
    label: "Dispersée",
    image: "/moods/disperse.png",
    recommendedMode: "triage",
    advice: "Trop d'onglets ouverts dans la tête : vide tout ici et on choisit une seule priorité.",
  },
  {
    id: "ennuye",
    label: "Lassée",
    image: "/moods/ennuye.png",
    recommendedMode: "unblock",
    advice: "Sous-stimulation TDAH : on coupe la tâche en un micro-jeu de 2 minutes avec le Sprint doux.",
  },
  {
    id: "anxieux",
    label: "Anxieuse",
    image: "/moods/anxieux.png",
    recommendedMode: "calm_tag",
    advice: "On commence par faire redescendre la pression (respiration 4-7-8 + tri contrôlable / hors contrôle).",
  },
  {
    id: "enerve",
    label: "Énervée",
    image: "/moods/enerve.png",
    recommendedMode: "calm_tag",
    advice: "Tension haute : fais 3 cycles de respiration 4-7-8 avant de répondre ou de décider quoi que ce soit.",
  },
  {
    id: "bloque",
    label: "Bloquée",
    image: "/moods/bloque.png",
    recommendedMode: "unblock",
    advice: "C'est une barrière de démarrage TDAH : on réduit à un micro-pas de 2 minutes + sprint doux.",
  },
  {
    id: "epuise",
    label: "Épuisée",
    image: "/moods/epuise.png",
    recommendedMode: "triage",
    advice: "Batterie à plat : on met le reste en pause sans culpabilité et on ne garde qu'un geste minimal.",
  },
  {
    id: "coupable",
    label: "Coupable",
    image: "/moods/coupable.png",
    recommendedMode: "calm_tag",
    advice: "La culpabilité paralyse encore plus le TDAH. On pose ce poids et on choisit un tout petit pas bienveillant.",
  },
];

type HelpMode = "unblock" | "calm_tag" | "triage";

interface TdahTagResponse {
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

const MODE_OPTIONS: Array<{
  id: HelpMode;
  label: string;
  subtitle: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
  quickChips: string[];
}> = [
  {
    id: "unblock",
    label: "Débloquer une tâche (TDAH)",
    subtitle: "Je n'arrive pas à commencer ou je procrastine",
    placeholder: "Ex : Je n'arrive pas à ouvrir mes mails ou à appeler l'assurance...",
    icon: Zap,
    quickChips: [
      "Je bloque pour ouvrir ma boîte mail",
      "Je n'arrive pas à démarrer un papier administratif",
      "Je tourne en rond devant mon écran sans avancer",
    ],
  },
  {
    id: "calm_tag",
    label: "Apaiser une rumination (TAG)",
    subtitle: "Une inquiétude tourne en boucle dans ma tête",
    placeholder: "Ex : J'ai peur d'avoir oublié quelque chose d'important ou que ça se passe mal...",
    icon: Wind,
    quickChips: [
      "J'ai une boule au ventre sans raison précise",
      "Je rumine sur un litige ou un dossier en attente",
      "J'ai peur de ne pas tout gérer cette semaine",
    ],
  },
  {
    id: "triage",
    label: "Trier ma surcharge",
    subtitle: "Trop de choses en tête en même temps",
    placeholder: "Vide tout ici en vrac : tâches, inquiétudes, idées...",
    icon: Layers,
    quickChips: [
      "J'ai 10 trucs en tête et je ne sais pas par où commencer",
      "Je suis épuisé mais j'ai l'impression de devoir tout faire ce soir",
    ],
  },
];

export const TdahTagModule: React.FC<TdahTagModuleProps> = ({
  energyToday,
  moodToday,
  onSetMood,
  onAddReminder,
  onToggleFocusMode,
}) => {
  const [activeMode, setActiveMode] = useState<HelpMode>("unblock");
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TdahTagResponse | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [reminderSaved, setReminderSaved] = useState(false);

  // Respiration 4-7-8 (cycle 19s : 4s inspire, 7s retiens, 8s expire)
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathTick, setBreathTick] = useState(0);

  // Body-doubling sprint
  const [sprintSeconds, setSprintSeconds] = useState(15 * 60);
  const [sprintRunning, setSprintRunning] = useState(false);

  useEffect(() => {
    if (!breathingActive) return;
    const id = setInterval(() => {
      setBreathTick((t) => (t + 1) % 19);
    }, 1000);
    return () => clearInterval(id);
  }, [breathingActive]);

  useEffect(() => {
    if (!sprintRunning) return;
    const id = setInterval(() => {
      setSprintSeconds((s) => {
        if (s <= 1) {
          setSprintRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sprintRunning]);

  const breathPhase =
    breathTick < 4
      ? { label: "Inspire doucement", secondsLeft: 4 - breathTick, color: "bg-sky-100 text-sky-900" }
      : breathTick < 11
        ? { label: "Retiens sans forcer", secondsLeft: 11 - breathTick, color: "bg-indigo-100 text-indigo-900" }
        : { label: "Expire longuement", secondsLeft: 19 - breathTick, color: "bg-emerald-100 text-emerald-900" };

  const currentModeConfig = MODE_OPTIONS.find((m) => m.id === activeMode) ?? MODE_OPTIONS[0];

  const handleAnalyze = async (customText?: string) => {
    const query = (customText ?? inputText).trim();
    if (!query || loading) return;
    if (customText) setInputText(customText);

    setLoading(true);
    setCheckedSteps({});
    setReminderSaved(false);

    try {
      const res = await aiPost<TdahTagResponse>("/api/ai/tdah-tag", {
        mode: activeMode,
        text: query,
        energyToday,
        moodToday,
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const formatSprint = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 font-jakarta flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-rose-500" />
            <span>Accompagnement TDAH &amp; TAG</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Un espace sans jugement pour casser la paralysie TDAH, apaiser les boucles d&apos;anxiété TAG et avancer à petits pas.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleFocusMode}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
        >
          <Focus className="h-3.5 w-3.5 text-[#f7b5d5]" />
          <span>Activer le Mode Focus</span>
        </button>
      </div>

      {/* 1-Click Mood Check-in */}
      <div className="p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">
            Comment je me sens là maintenant ?
          </span>
          <span className="text-[11px] text-slate-400">
            1 clic adapte automatiquement les techniques ci-dessous
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {MOOD_PRESETS.map((m) => {
            const selected = moodToday === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSetMood(m.id);
                  setActiveMode(m.recommendedMode);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold transition-all ${
                  selected
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700"
                }`}
              >
                <img
                  src={m.image}
                  alt={m.label}
                  className="h-6 w-6 rounded-md object-contain shrink-0"
                />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
        {moodToday && (
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-2xl px-3.5 py-2.5">
            {MOOD_PRESETS.find((m) => m.id === moodToday)?.advice}
          </p>
        )}
      </div>

      {/* Emergency calm tools row: Breathing + Body Doubling */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Breathing 4-7-8 */}
        <div className="p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-800">
                Urgence Anxiété TAG
              </span>
              <h4 className="text-base font-bold text-slate-900 mt-2">
                Respiration guidée 4-7-8
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Fait redescendre le pic de cortisol en 1 minute.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBreathTick(0);
                setBreathingActive((v) => !v);
              }}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition-colors ${
                breathingActive
                  ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
                  : "bg-sky-600 text-white hover:bg-sky-700"
              }`}
            >
              {breathingActive ? "Arrêter" : "Démarrer"}
            </button>
          </div>

          {breathingActive && (
            <div className={`p-4 rounded-2xl flex items-center justify-between ${breathPhase.color}`}>
              <span className="text-sm font-bold">{breathPhase.label}</span>
              <span className="text-2xl font-mono font-extrabold">{breathPhase.secondsLeft}s</span>
            </div>
          )}
        </div>

        {/* Body Doubling Timer */}
        <div className="p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800">
                Compagnon TDAH
              </span>
              <h4 className="text-base font-bold text-slate-900 mt-2">
                Sprint doux (Body-Doubling)
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                On lance juste 10 ou 15 min ensemble, sans obligation de finir.
              </p>
            </div>
            <span className="text-2xl font-mono font-extrabold text-slate-900">
              {formatSprint(sprintSeconds)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSprintRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold"
            >
              {sprintRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{sprintRunning ? "Pause" : "Lancer"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSprintRunning(false);
                setSprintSeconds(10 * 60);
              }}
              className="px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              10 min
            </button>
            <button
              type="button"
              onClick={() => {
                setSprintRunning(false);
                setSprintSeconds(15 * 60);
              }}
              className="px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              <span>15 min</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Assistant */}
      <div className="p-6 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-5">
        {/* Mode selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {MODE_OPTIONS.map((m) => {
            const Icon = m.icon;
            const active = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveMode(m.id);
                  setResult(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  active
                    ? "bg-slate-900 border-slate-900 text-white shadow-sm"
                    : "bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${active ? "text-[#f7b5d5]" : "text-sky-700"}`} />
                <div>
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                    {m.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyze();
          }}
          className="space-y-3"
        >
          <textarea
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={currentModeConfig.placeholder}
            className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {currentModeConfig.quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAnalyze(chip)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#f7b5d5]" />
              )}
              <span>{loading ? "Alfred réfléchit..." : "M'aider maintenant"}</span>
            </button>
          </div>
        </form>

        {/* Result */}
        {result && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100">
              <h4 className="text-sm font-bold text-slate-900">{result.headline}</h4>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{result.reassurance}</p>
            </div>

            {result.inControl && result.letGo && (result.inControl.length > 0 || result.letGo.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 space-y-2">
                  <h5 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Sous mon contrôle maintenant</span>
                  </h5>
                  <ul className="space-y-1 text-xs text-emerald-950/90">
                    {result.inControl.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <h5 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <CloudOff className="h-3.5 w-3.5" />
                    <span>À lâcher prise pour l&apos;instant</span>
                  </h5>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {result.letGo.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {result.microSteps.map((step, idx) => {
                const done = Boolean(checkedSteps[idx]);
                return (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-colors ${
                      done
                        ? "bg-emerald-50/50 border-emerald-200"
                        : "bg-slate-50/70 border-slate-200/80"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white border-slate-300 text-transparent hover:border-slate-400"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{step.title}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                          {step.duration}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{step.tip}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {result.suggestedReminderTitle && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={reminderSaved}
                  onClick={() => {
                    onAddReminder({
                      title: result.suggestedReminderTitle!,
                      date: todayDateString(),
                      time: "10:00",
                      module: "tdah_tag",
                    });
                    setReminderSaved(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold disabled:opacity-60"
                >
                  {reminderSaved ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>{reminderSaved ? "Ajouté aux rappels" : "Transformer en rappel"}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
