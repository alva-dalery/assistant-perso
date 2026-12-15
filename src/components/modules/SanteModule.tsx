import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Brain,
  Activity,
  Moon,
  Pill,
  Sparkles,
  Check,
  Play,
  Pause,
  RotateCcw,
  Edit3,
  Plus,
  Trash2,
  Loader2,
  Send,
  AlertCircle,
  RefreshCw,
  Flame,
  Footprints,
  ArrowRight,
} from "lucide-react";
import { aiPost } from "@/lib/aiClient";
import { buildHealthPatch, getWithingsHeaders } from "@/lib/healthSync";
import { HealthSyncPanel } from "@/components/HealthSyncPanel";
import { TechniquesRegulPanel } from "@/components/TechniquesRegulPanel";
import type { HealthData, ModuleType, MoodState, UserProfile } from "@/types";

const SANTE_MOODS: Array<{ id: MoodState; image: string; label: string }> = [
  { id: "enthousiaste", image: "/moods/enthousiaste.png", label: "Enthousiaste" },
  { id: "bien", image: "/moods/bien.png", label: "Joyeuse" },
  { id: "reconnaissant", image: "/moods/reconnaissant.png", label: "Apaisée" },
  { id: "energique", image: "/moods/energique.png", label: "Énergique" },
  { id: "sensible", image: "/moods/sensible.png", label: "Sensible" },
  { id: "disperse", image: "/moods/disperse.png", label: "Dispersée" },
  { id: "ennuye", image: "/moods/ennuye.png", label: "Lassée" },
  { id: "anxieux", image: "/moods/anxieux.png", label: "Anxieuse" },
  { id: "enerve", image: "/moods/enerve.png", label: "Énervée" },
  { id: "bloque", image: "/moods/bloque.png", label: "Bloquée" },
  { id: "epuise", image: "/moods/epuise.png", label: "Épuisée" },
  { id: "coupable", image: "/moods/coupable.png", label: "Coupable" },
];

interface SanteModuleProps {
  user: UserProfile;
  health: HealthData;
  onToggleSupplement: (id: string) => void;
  onUpdateBiomarkers: (patch: Partial<HealthData>) => void;
  onAddSupplement: (sup: {
    name: string;
    timing: "matin" | "midi" | "soir";
    benefit: string;
  }) => void;
  onDeleteSupplement: (id: string) => void;
  onSetMood?: (mood: MoodState) => void;
  onNavigate?: (module: ModuleType) => void;
}

interface CoachAdvice {
  title: string;
  validation: string;
  immediateAction: string;
  nextStep: string;
}

const STATIC_MOOD_GUIDANCE: Record<string, CoachAdvice> = {
  bloque: {
    title: "Paralysie de l'action TDAH (Overwhelm)",
    validation:
      "Ce blocage n'est pas un manque de volonté : ton cerveau surestime le coût d'entrée de la tâche.",
    immediateAction:
      "Engage-toi à ouvrir uniquement le document ou poser le premier outil pendant 2 minutes chrono.",
    nextStep: "Une fois lancé, décide librement si tu continues 5 minutes de plus ou si tu fais une pause.",
  },
  anxieux: {
    title: "Pic de tension / Anxiété (TAG)",
    validation:
      "Ton système nerveux est en mode alerte : inutile de raisonner à chaud, agissons d'abord sur le corps.",
    immediateAction:
      "Fais 3 soupirs physiologiques : 2 inspirations rapides par le nez, puis une longue expiration lente par la bouche.",
    nextStep: "Note en 1 phrase ce qui t'inquiète dans le Brain Dump pour le sortir de ta tête.",
  },
  fatigue: {
    title: "Baisse d'énergie / Crash dopaminergique",
    validation:
      "La batterie mentale est basse : forcer en mode haute intensité crée plus de fatigue que de résultat.",
    immediateAction:
      "Bois un grand verre d'eau et marche 3 minutes près d'une fenêtre ou dehors.",
    nextStep: "Passe ton niveau d'énergie sur « Basse » dans la barre latérale pour adapter tes tâches.",
  },
  focus: {
    title: "Zone de flow disponible",
    validation: "Bonne fenêtre d'attention : protège-la sans ouvrir dix onglets.",
    immediateAction: "Choisis UNE seule tâche prioritaire et lance le sprint 15 min ci-dessous.",
    nextStep: "Coupe les notifications pendant la durée du chrono.",
  },
};

export const SanteModule: React.FC<SanteModuleProps> = ({
  user,
  health,
  onToggleSupplement,
  onUpdateBiomarkers,
  onAddSupplement,
  onDeleteSupplement,
  onSetMood,
  onNavigate,
}) => {
  const [moodNote, setMoodNote] = useState("");
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodReply, setMoodReply] = useState<{
    headline: string;
    reassurance: string;
    firstStep?: string;
  } | null>(null);

  const handleMoodReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = moodNote.trim();
    if (!text || moodLoading) return;
    setMoodLoading(true);
    try {
      const mode =
        user.moodToday === "anxieux" ||
        user.moodToday === "enerve" ||
        user.moodToday === "sensible" ||
        user.moodToday === "coupable"
          ? "calm_tag"
          : user.moodToday === "disperse" || user.moodToday === "epuise"
            ? "triage"
            : "unblock";
      const res = await aiPost<{
        headline: string;
        reassurance: string;
        microSteps?: Array<{ title: string; duration: string }>;
      }>("/api/ai/tdah-tag", {
        mode,
        text,
        energyToday: user.energyToday,
        moodToday: user.moodToday,
      });
      setMoodReply({
        headline: res.headline,
        reassurance: res.reassurance,
        firstStep: res.microSteps?.[0]
          ? `${res.microSteps[0].title} (${res.microSteps[0].duration})`
          : undefined,
      });
      setMoodNote("");
    } catch {
      setMoodReply({
        headline: "Je t'écoute",
        reassurance:
          "Prends une grande respiration. On peut faire juste un tout petit pas de 2 minutes si tu veux.",
      });
    } finally {
      setMoodLoading(false);
    }
  };
  // Chrono Body Doubling fonctionnel
  const [sprintMinutes, setSprintMinutes] = useState(15);
  const [timerActive, setTimerActive] = useState(false);
  const [seconds, setSeconds] = useState(15 * 60);

  // Édition biomarqueurs & Sync Apple Santé / Withings
  const [editingBio, setEditingBio] = useState(false);
  const [showSyncPanel, setShowSyncPanel] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return params.has("withings") || params.has("withings_error");
  });
  const [withingsConnected, setWithingsConnected] = useState(false);
  const [quickSyncing, setQuickSyncing] = useState(false);
  const [quickSyncError, setQuickSyncError] = useState<string | null>(null);
  const [bioForm, setBioForm] = useState({
    sleepScore: health.sleepScore,
    sleepHours: health.sleepHours,
    restingHr: health.restingHr,
    hrv: health.hrv,
    steps: health.steps,
  });

  // Ajout complément
  const [showSupForm, setShowSupForm] = useState(false);
  const [supName, setSupName] = useState("");
  const [supTiming, setSupTiming] = useState<"matin" | "midi" | "soir">("matin");
  const [supBenefit, setSupBenefit] = useState("");

  // Coach émotionnel
  const [currentMood, setCurrentMood] = useState<string | null>(null);
  const [freeMoodMessage, setFreeMoodMessage] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<CoachAdvice | null>(null);

  useEffect(() => {
    setBioForm({
      sleepScore: health.sleepScore,
      sleepHours: health.sleepHours,
      restingHr: health.restingHr,
      hrv: health.hrv,
      steps: health.steps,
    });
  }, [health]);

  useEffect(() => {
    let active = true;
    fetch("/api/health/withings/status", {
      cache: "no-store",
      credentials: "same-origin",
      headers: getWithingsHeaders(),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { connected?: boolean } | null) => {
        if (active && d?.connected) setWithingsConnected(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showSyncPanel]);

  const syncInFlightRef = useRef(false);
  const autoSyncedOnMountRef = useRef(false);

  const performWithingsSync = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    setQuickSyncing(true);
    setQuickSyncError(null);
    try {
      const now = new Date();
      const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const res = await fetch("/api/health/withings/sync", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...getWithingsHeaders() },
        body: JSON.stringify({ todayYmd }),
      });
      const data = (await res.json()) as {
        error?: string;
        metrics?: {
          sleepScore?: number;
          sleepHours?: number;
          restingHr?: number;
          steps?: number;
          weightKg?: number;
          withingsDetails?: HealthData["withingsDetails"];
        };
      };
      if (!res.ok || !data.metrics) {
        if (res.status === 401) setWithingsConnected(false);
        throw new Error(data.error || "Synchronisation Withings impossible.");
      }
      onUpdateBiomarkers(
        buildHealthPatch(
          { ...data.metrics, summary: "" },
          health.syncSource === "apple_health" ? "mixed" : "withings"
        )
      );
    } catch (err) {
      setQuickSyncError(
        err instanceof Error ? err.message : "Erreur de synchronisation Withings."
      );
    } finally {
      syncInFlightRef.current = false;
      setQuickSyncing(false);
    }
  }, [health.syncSource, onUpdateBiomarkers]);

  const handleQuickWithingsSync = async () => {
    if (!withingsConnected) {
      setShowSyncPanel(true);
      return;
    }
    await performWithingsSync();
  };

  // Synchro automatique à l'ouverture (si > 5 min) + toutes les 15 min
  useEffect(() => {
    if (!withingsConnected) return;

    if (!autoSyncedOnMountRef.current) {
      autoSyncedOnMountRef.current = true;
      const lastMs = health.lastSyncedAt ? new Date(health.lastSyncedAt).getTime() : 0;
      if (!lastMs || Date.now() - lastMs > 5 * 60_000) {
        void performWithingsSync();
      }
    }

    const interval = setInterval(() => {
      void performWithingsSync();
    }, 15 * 60_000);
    return () => clearInterval(interval);
  }, [withingsConnected, health.lastSyncedAt, performWithingsSync]);

  const playEndChime = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // ignore audio error
    }
  };

  useEffect(() => {
    if (!timerActive) return;
    const interval = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          playEndChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive]);

  const selectSprintDuration = (mins: number) => {
    setTimerActive(false);
    setSprintMinutes(mins);
    setSeconds(mins * 60);
  };

  const resetTimer = () => {
    setTimerActive(false);
    setSeconds(sprintMinutes * 60);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBiomarkers({
      sleepScore: Math.max(0, Math.min(100, Number(bioForm.sleepScore) || 0)),
      sleepHours: Math.max(0, Math.min(24, Number(bioForm.sleepHours) || 0)),
      restingHr: Math.max(30, Math.min(200, Number(bioForm.restingHr) || 60)),
      hrv: Math.max(5, Math.min(250, Number(bioForm.hrv) || 50)),
      steps: Math.max(0, Number(bioForm.steps) || 0),
      syncSource: "manual",
      lastSyncedAt: new Date().toISOString(),
    });
    setEditingBio(false);
  };

  const handleAddSup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    onAddSupplement({
      name: supName.trim(),
      timing: supTiming,
      benefit: supBenefit.trim() || "Soutien quotidien",
    });
    setSupName("");
    setSupBenefit("");
    setShowSupForm(false);
  };

  const askCoach = async (moodLabel?: string, customMsg?: string) => {
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await aiPost<{ advice: CoachAdvice }>("/api/ai/coach", {
        action: "regulate",
        mood: moodLabel || currentMood || "libre",
        message: customMsg || freeMoodMessage,
        health,
        energyLevel: user.energyToday,
        tdahNotes: user.tdahNotes,
      });
      setAiAdvice(res.advice);
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : "DeepSeek indisponible — conseil local affiché."
      );
    } finally {
      setCoachLoading(false);
    }
  };

  const minsDisplay = Math.floor(seconds / 60);
  const secsDisplay = seconds % 60;
  const activeFallbackAdvice = currentMood ? STATIC_MOOD_GUIDANCE[currentMood] : null;
  const displayedAdvice = aiAdvice || activeFallbackAdvice;
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const syncLabel =
    health.syncSource === "withings"
      ? "Sync Withings"
      : health.syncSource === "apple_health"
        ? "Sync Apple Santé"
        : health.syncSource === "mixed"
          ? "Withings + Apple Santé"
          : "Saisie locale";
  const lastSyncRelative = (() => {
    if (!health.lastSyncedAt) return null;
    const diffMs = Math.max(0, nowMs - new Date(health.lastSyncedAt).getTime());
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return `il y a ${diffMin} min.`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `il y a ${diffHours} h`;
    const diffDays = Math.floor(diffHours / 24);
    return `il y a ${diffDays} j`;
  })();

  return (
    <div className="space-y-6">
      {/* Module Title */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Brain className="h-5 w-5 text-rose-500" />
            <span>Santé</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Sync Withings & Apple Santé • Compléments ciblés • Coach émotionnel DeepSeek & Body Doubling
          </p>
        </div>

        <div className="flex items-start gap-2 flex-wrap">
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => void handleQuickWithingsSync()}
              disabled={quickSyncing}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm transition-all disabled:opacity-60"
            >
              {quickSyncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>
                {quickSyncing
                  ? "Synchronisation..."
                  : withingsConnected
                    ? "Synchroniser Withings"
                    : "Connecter Withings"}
              </span>
            </button>
            {lastSyncRelative && (
              <span className="text-[10px] text-emerald-700 font-semibold mt-1">
                {lastSyncRelative}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSyncPanel((v) => !v)}
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-xs shadow-sm transition-all border ${
              showSyncPanel
                ? "bg-rose-50 text-rose-900 border-rose-300"
                : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200"
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-rose-500" />
            <span>{showSyncPanel ? "Masquer config" : "Config & Apple Santé"}</span>
          </button>

          <button
            onClick={() => setEditingBio((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{editingBio ? "Fermer l'édition" : "Mesures manuelles"}</span>
          </button>
        </div>
      </div>

      {/* Comment tu te sens là maintenant ? */}
      {onSetMood && (
        <div className="px-5 pt-3.5 pb-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 font-jakarta">
              Comment tu te sens là maintenant ?
            </h3>
            <div className="flex items-center gap-2 shrink-0">
              {user.moodToday && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fce4ec] text-slate-900">
                  {SANTE_MOODS.find((m) => m.id === user.moodToday)?.label}
                </span>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("tdah_tag")}
                  title="Ouvrir TDAH & TAG"
                  aria-label="Ouvrir TDAH & TAG"
                  className="h-8 w-8 rounded-full bg-slate-100 hover:bg-[#121316] text-slate-900 hover:text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <ArrowRight className="h-4 w-4 stroke-[2.75]" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SANTE_MOODS.map((m) => {
              const active = user.moodToday === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetMood(m.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border transition-all ${
                    active
                      ? "bg-[#fce4ec] border-[#121316] ring-1 ring-[#121316] shadow-sm"
                      : "bg-[#faf8f2] border-slate-200/70 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={m.image}
                    alt={m.label}
                    className="h-7 w-7 rounded-md object-contain shrink-0"
                  />
                  <span className="text-[11px] font-semibold text-slate-800">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleMoodReplySubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Dis-moi ce qui se passe ou pourquoi tu te sens comme ça..."
              className="flex-1 px-3.5 py-2 rounded-2xl bg-[#faf8f2] border border-slate-200/80 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#121316]"
            />
            <button
              type="submit"
              disabled={moodLoading || !moodNote.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
            >
              {moodLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3 w-3" />}
              <span>Envoyer</span>
            </button>
          </form>

          {moodReply && (
            <div className="p-3 rounded-2xl bg-[#fce4ec]/60 border border-[#f7b5d5]/60 text-xs space-y-1">
              <p className="font-bold text-slate-900">{moodReply.headline}</p>
              <p className="text-slate-700 leading-relaxed">{moodReply.reassurance}</p>
              {moodReply.firstStep && (
                <p className="text-[11px] font-semibold text-slate-900 pt-0.5">
                  → Micro-pas : {moodReply.firstStep}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {quickSyncError && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{quickSyncError}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowSyncPanel(true)}
            className="text-xs font-bold underline shrink-0"
          >
            Ouvrir la config
          </button>
        </div>
      )}

      {/* Sync Apple Santé & Withings */}
      {showSyncPanel && (
        <HealthSyncPanel
          health={health}
          onUpdateBiomarkers={onUpdateBiomarkers}
          onClose={() => setShowSyncPanel(false)}
        />
      )}

      {/* Biomarkers edit form */}
      {editingBio && (
        <form
          onSubmit={handleSaveBio}
          className="p-5 rounded-3xl bg-white border border-rose-200 shadow-sm space-y-4 text-xs"
        >
          <h4 className="font-bold text-slate-900">Saisie manuelle des mesures du jour</h4>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Score sommeil (/100)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={bioForm.sleepScore}
                onChange={(e) => setBioForm({ ...bioForm, sleepScore: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Durée nuit (h)
              </span>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={bioForm.sleepHours}
                onChange={(e) => setBioForm({ ...bioForm, sleepHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Pouls repos (bpm)
              </span>
              <input
                type="number"
                min={30}
                max={200}
                value={bioForm.restingHr}
                onChange={(e) => setBioForm({ ...bioForm, restingHr: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">VFC (ms)</span>
              <input
                type="number"
                min={5}
                max={250}
                value={bioForm.hrv}
                onChange={(e) => setBioForm({ ...bioForm, hrv: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">Pas du jour</span>
              <input
                type="number"
                min={0}
                value={bioForm.steps}
                onChange={(e) => setBioForm({ ...bioForm, steps: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingBio(false)}
              className="px-4 py-2 rounded-xl text-slate-500 font-semibold"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {/* Biomarkers Grid — Vue façon Withings */}
      {(() => {
        const wd = health.withingsDetails;
        const sleepWholeHours = Math.floor(health.sleepHours);
        const sleepRemMin = Math.round((health.sleepHours - sleepWholeHours) * 60);
        const sleepLabel = `${sleepWholeHours}h ${String(sleepRemMin).padStart(2, "0")}`;

        const deep = wd?.deepSleepMin ?? 0;
        const rem = wd?.remSleepMin ?? 0;
        const light = wd?.lightSleepMin ?? 0;
        const awake = wd?.awakeSleepMin ?? 0;
        const totalPhases = deep + rem + light + awake;

        const stepsGoal = 10000;
        const stepsPct = Math.min(100, Math.round((health.steps / stepsGoal) * 100));
        const history7d = wd?.history7d ?? [];
        const maxSteps7d = Math.max(stepsGoal, ...history7d.map((d) => d.steps ?? 0), 1);

        const sleepScoreColor =
          health.sleepScore >= 80
            ? "text-emerald-600 border-emerald-500 bg-emerald-50"
            : health.sleepScore >= 60
              ? "text-amber-600 border-amber-400 bg-amber-50"
              : "text-rose-600 border-rose-400 bg-rose-50";

        const timeline = wd?.sleepTimeline ?? [];
        const nightStart = timeline.length > 0 ? timeline[0].start : 0;
        const nightEnd = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
        const nightSpan = Math.max(1, nightEnd - nightStart);
        const fmtTime = (epochSec: number) =>
          new Date(epochSec * 1000).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          });

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Carte Sommeil (façon Withings) */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <Moon className="h-4 w-4 text-indigo-500" />
                    <span>Sommeil</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">{syncLabel}</span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-3xl font-extrabold text-slate-900 font-mono">{sleepLabel}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {wd?.sleepEfficiency
                        ? `Efficacité ${wd.sleepEfficiency}%`
                        : "Durée de la dernière nuit"}
                    </p>
                  </div>
                  <div
                    className={`h-16 w-16 rounded-full border-4 flex flex-col items-center justify-center shrink-0 ${sleepScoreColor}`}
                  >
                    <span className="text-lg font-extrabold font-mono leading-none">
                      {health.sleepScore}
                    </span>
                    <span className="text-[9px] font-bold uppercase opacity-80">/100</span>
                  </div>
                </div>

                {totalPhases > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                      {deep > 0 && (
                        <div
                          style={{ width: `${(deep / totalPhases) * 100}%` }}
                          className="bg-indigo-700"
                          title={`Profond : ${deep} min`}
                        />
                      )}
                      {rem > 0 && (
                        <div
                          style={{ width: `${(rem / totalPhases) * 100}%` }}
                          className="bg-sky-500"
                          title={`REM : ${rem} min`}
                        />
                      )}
                      {light > 0 && (
                        <div
                          style={{ width: `${(light / totalPhases) * 100}%` }}
                          className="bg-indigo-300"
                          title={`Léger : ${light} min`}
                        />
                      )}
                      {awake > 0 && (
                        <div
                          style={{ width: `${(awake / totalPhases) * 100}%` }}
                          className="bg-amber-400"
                          title={`Éveil : ${awake} min`}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-600 font-medium">
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-indigo-700" />
                        Profond {Math.floor(deep / 60)}h{String(deep % 60).padStart(2, "0")}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-sky-500" />
                        REM {Math.floor(rem / 60)}h{String(rem % 60).padStart(2, "0")}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-indigo-300" />
                        Léger {Math.floor(light / 60)}h{String(light % 60).padStart(2, "0")}
                      </span>
                      {awake > 0 && (
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-amber-400" />
                          Éveil {awake} min
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {timeline.length > 0 && (() => {
                  const tickFractions = [0, 0.25, 0.5, 0.75, 1];
                  const ticks = tickFractions.map((f) => ({
                    fraction: f,
                    label: fmtTime(nightStart + f * nightSpan),
                  }));

                  return (
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex gap-2 items-stretch">
                        <div className="flex flex-col justify-end text-[9px] font-semibold text-slate-400 shrink-0 w-9">
                          {/* Espace aligné avec l'étiquette Y */}
                        </div>
                        <div className="flex-1 flex justify-between text-[9px] font-mono font-semibold text-slate-500">
                          {ticks.map((t) => (
                            <span key={t.fraction}>{t.label}</span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2 items-stretch">
                        <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 py-0.5 shrink-0 w-9">
                          <span>Éveil</span>
                          <span>REM</span>
                          <span>Léger</span>
                          <span>Profond</span>
                        </div>
                        <svg
                          viewBox="0 0 400 72"
                          preserveAspectRatio="none"
                          className="w-full h-[72px] rounded-xl bg-slate-50 border border-slate-100"
                        >
                          {[18, 36, 54].map((y) => (
                            <line
                              key={y}
                              x1={0}
                              y1={y}
                              x2={400}
                              y2={y}
                              stroke="#e2e8f0"
                              strokeWidth="0.7"
                              strokeDasharray="3 3"
                            />
                          ))}
                          {[100, 200, 300].map((x) => (
                            <line
                              key={x}
                              x1={x}
                              y1={0}
                              x2={x}
                              y2={72}
                              stroke="#e2e8f0"
                              strokeWidth="0.7"
                              strokeDasharray="3 3"
                            />
                          ))}
                          {timeline.map((seg, idx) => {
                            const x = ((seg.start - nightStart) / nightSpan) * 400;
                            const w = Math.max(1.5, ((seg.end - seg.start) / nightSpan) * 400);
                            // Lignes Y : 0=Éveil (row 0), 3=REM (row 1), 1=Léger (row 2), 2=Profond (row 3)
                            const rowMap: Record<number, { y: number; color: string; label: string }> = {
                              0: { y: 4, color: "#fbbf24", label: "Éveil" },
                              3: { y: 22, color: "#0ea5e9", label: "REM" },
                              1: { y: 40, color: "#a5b4fc", label: "Léger" },
                              2: { y: 58, color: "#4338ca", label: "Profond" },
                            };
                            const cfg = rowMap[seg.state] ?? rowMap[1];
                            const mins = Math.round((seg.end - seg.start) / 60);
                            return (
                              <rect
                                key={`${seg.start}-${idx}`}
                                x={x}
                                y={cfg.y}
                                width={w}
                                height={12}
                                rx={2}
                                fill={cfg.color}
                              >
                                <title>
                                  {cfg.label} • {fmtTime(seg.start)}–{fmtTime(seg.end)} ({mins} min)
                                </title>
                              </rect>
                            );
                          })}
                        </svg>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Carte Pas du jour (façon Withings) */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <Footprints className="h-4 w-4 text-indigo-500" />
                    <span>Pas du jour</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">{syncLabel}</span>
                </div>

                {(() => {
                  const radius = 44;
                  const circumference = 2 * Math.PI * radius;
                  const dashOffset = circumference * (1 - stepsPct / 100);
                  const arcColor = stepsPct >= 100 ? "#10b981" : "#818cf8";
                  return (
                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-3xl font-extrabold text-slate-900 font-mono">
                          {health.steps.toLocaleString("fr-FR")}
                        </p>
                        <p className="text-xs text-slate-500">pas aujourd&apos;hui</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 pt-1">
                          {wd?.distanceKm !== undefined && (
                            <span>
                              <strong className="text-slate-900 font-mono">{wd.distanceKm}</strong> km
                            </span>
                          )}
                          {wd?.calories !== undefined && (
                            <span className="flex items-center gap-1">
                              <Flame className="h-3.5 w-3.5 text-amber-500" />
                              <strong className="text-slate-900 font-mono">{wd.calories}</strong> kcal
                            </span>
                          )}
                          {wd?.activeMinutes !== undefined && (
                            <span>
                              <strong className="text-slate-900 font-mono">{wd.activeMinutes}</strong> min
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Jauge circulaire façon Withings */}
                      <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
                        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                          <circle
                            cx={50}
                            cy={50}
                            r={radius}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="2"
                          />
                          {stepsPct > 0 && (
                            <circle
                              cx={50}
                              cy={50}
                              r={radius}
                              fill="none"
                              stroke={arcColor}
                              strokeWidth="6.5"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                            />
                          )}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-xl font-extrabold text-slate-900 font-mono leading-none">
                            {stepsPct}%
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400 font-mono mt-1">
                            10 000
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {history7d.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                      <span>7 derniers jours</span>
                      <span className="font-mono">Objectif 10 000 pas</span>
                    </div>
                    <div className="flex gap-2 items-stretch">
                      <div className="flex flex-col justify-between text-[9px] font-mono text-slate-400 pb-4 shrink-0">
                        <span>10k</span>
                        <span>5k</span>
                        <span>0</span>
                      </div>
                      <div className="relative flex-1 flex items-end gap-1.5 h-20 pb-4">
                        {/* Lignes repères 10k et 5k */}
                        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-4 flex flex-col justify-between">
                          <div className="border-t border-dashed border-slate-200 w-full" />
                          <div className="border-t border-dashed border-slate-200/80 w-full" />
                          <div className="border-t border-slate-200 w-full" />
                        </div>
                        {history7d.map((day) => {
                          const s = day.steps ?? 0;
                          const hPct = Math.min(100, Math.max(4, Math.round((s / stepsGoal) * 100)));
                          const dayLabel = day.date.slice(8, 10);
                          return (
                            <div
                              key={day.date}
                              className="relative z-10 flex-1 flex flex-col items-center h-full justify-end"
                              title={`${day.date} : ${s.toLocaleString("fr-FR")} pas`}
                            >
                              <div
                                style={{ height: `${hPct}%` }}
                                className={`w-full max-w-[24px] rounded-t-md ${
                                  s >= stepsGoal ? "bg-emerald-500" : "bg-indigo-400/85"
                                }`}
                              />
                              <span className="absolute -bottom-4 text-[9px] font-mono text-slate-400">
                                {dayLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Carte Activités (séances Withings) */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    <span>Activités</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {wd?.workouts ? `${wd.workouts.length} récente(s)` : "14 derniers jours"}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      Min actives
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 font-mono">
                      {wd?.activeMinutes ?? 0}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      Calories
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 font-mono">
                      {wd?.calories ?? 0}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      Distance
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 font-mono">
                      {wd?.distanceKm ?? 0}
                      <span className="text-[10px] font-normal ml-0.5">km</span>
                    </span>
                  </div>
                </div>

                {wd?.workouts && wd.workouts.length > 0 ? (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {wd.workouts.map((w) => (
                      <div
                        key={w.id}
                        className="p-2.5 rounded-2xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{w.categoryLabel}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {w.date.slice(8, 10)}/{w.date.slice(5, 7)} • {w.startTime}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-bold text-emerald-700">
                            {w.durationMin} min
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {[
                              w.distanceKm !== undefined ? `${w.distanceKm} km` : null,
                              w.calories !== undefined ? `${w.calories} kcal` : null,
                              w.hrAverage !== undefined ? `${w.hrAverage} bpm` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Withings"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
                    Aucune séance enregistrée sur les 14 derniers jours.
                    <span className="block text-[10px] text-slate-400 mt-1">
                      Clique sur « Synchroniser Withings » pour actualiser.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Techniques de régulation : PBA (22 circuits) & EFT */}
      <TechniquesRegulPanel />

      {/* Mood / Emotional State Regulator + DeepSeek Coach */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-rose-500" />
            <span>Baromètre Émotionnel & Coach TDAH / TAG (DeepSeek)</span>
          </h4>
          {aiAdvice && (
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
              Réponse personnalisée DeepSeek
            </span>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Clique sur un état rapide ou décris en 1 phrase ce qui te bloque pour recevoir un plan d'action immédiat.
        </p>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "bloque", label: "🌪️ Bloquée / Procrastination" },
            { id: "anxieux", label: "⚡ Anxieuse / Oppressée" },
            { id: "fatigue", label: "🪫 Fatiguée / Déchargée" },
            { id: "focus", label: "🎯 Claire & Focus" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setCurrentMood(m.id);
                setAiAdvice(null);
                setCoachError(null);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-semibold border transition-all ${
                currentMood === m.id
                  ? "bg-rose-50 text-rose-900 border-rose-300 shadow-sm"
                  : "bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={freeMoodMessage}
            onChange={(e) => setFreeMoodMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void askCoach(undefined, freeMoodMessage)}
            placeholder="Décris librement ce que tu ressens (ex: Trop de mails, paralysé devant mon écran)..."
            className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-rose-400"
          />
          <button
            onClick={() => void askCoach()}
            disabled={coachLoading || (!freeMoodMessage.trim() && !currentMood)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 transition-all shrink-0"
          >
            {coachLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Coach IA...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5 text-rose-300" />
                <span>Demander au coach DeepSeek</span>
              </>
            )}
          </button>
        </div>

        {coachError && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{coachError}</span>
          </div>
        )}

        {displayedAdvice && (
          <div className="mt-2 p-5 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs space-y-2.5">
            <p className="font-extrabold text-sm text-rose-950">{displayedAdvice.title}</p>
            <p className="text-rose-900 leading-relaxed">{displayedAdvice.validation}</p>
            <div className="p-3 rounded-xl bg-white/80 border border-rose-200/70">
              <span className="text-[10px] font-bold uppercase text-rose-700 block mb-0.5">
                Action immédiate (60-120 sec)
              </span>
              <p className="text-slate-800 font-semibold">{displayedAdvice.immediateAction}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/80 border border-rose-200/70">
              <span className="text-[10px] font-bold uppercase text-teal-700 block mb-0.5">
                Étape suivante toute douce
              </span>
              <p className="text-slate-800">{displayedAdvice.nextStep}</p>
            </div>
          </div>
        )}
      </div>

      {/* Supplements & Brain Nutrition */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <Pill className="h-4 w-4 text-teal-600" />
            <span>Compléments Ciblés (Routine quotidienne)</span>
          </h4>
          <button
            onClick={() => setShowSupForm((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{showSupForm ? "Annuler" : "Ajouter un complément"}</span>
          </button>
        </div>

        {showSupForm && (
          <form
            onSubmit={handleAddSup}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              type="text"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Nom (ex: Vitamine D3)"
              className="px-3 py-2 rounded-xl bg-white border border-slate-200"
              required
            />
            <select
              value={supTiming}
              onChange={(e) => setSupTiming(e.target.value as "matin" | "midi" | "soir")}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200"
            >
              <option value="matin">Matin</option>
              <option value="midi">Midi</option>
              <option value="soir">Soir</option>
            </select>
            <input
              type="text"
              value={supBenefit}
              onChange={(e) => setSupBenefit(e.target.value)}
              placeholder="Bénéfice / dosage..."
              className="px-3 py-2 rounded-xl bg-white border border-slate-200"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
            >
              Ajouter
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {health.supplements.map((sup) => (
            <div
              key={sup.id}
              className={`p-4 rounded-2xl border flex items-start justify-between gap-2 transition-all ${
                sup.taken
                  ? "bg-emerald-50/50 border-emerald-200 text-slate-600"
                  : "bg-white border-slate-200/80 hover:border-slate-300 shadow-sm"
              }`}
            >
              <div
                onClick={() => onToggleSupplement(sup.id)}
                className="flex items-start gap-3 cursor-pointer select-none flex-1 min-w-0"
              >
                <div
                  className={`h-5 w-5 rounded-lg mt-0.5 flex items-center justify-center shrink-0 border ${
                    sup.taken
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {sup.taken && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">{sup.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-teal-800 font-mono font-bold">
                      {sup.timing}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{sup.benefit}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteSupplement(sup.id)}
                aria-label="Supprimer ce complément"
                className="text-slate-300 hover:text-rose-600 p-1 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Body Doubling Virtual Co-Worker (chrono réel) */}
      <div className="p-6 rounded-3xl bg-white card-glow-teal border border-teal-100 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-2">
          <h4 className="text-sm font-bold text-teal-950 uppercase tracking-wide">
            Compagnon "Body Doubling" Virtuel
          </h4>
          <p className="text-xs text-slate-600 max-w-md">
            Démarrez un sprint chronométré pour réduire la friction du démarrage. Un carillon doux retentit à la fin.
          </p>
          <div className="flex items-center gap-1.5">
            {[5, 15, 25].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => selectSprintDuration(mins)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  sprintMinutes === mins
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-slate-100 font-mono text-base font-extrabold text-slate-900 border border-slate-200">
            {String(minsDisplay).padStart(2, "0")}:{String(secsDisplay).padStart(2, "0")}
          </div>
          <button
            type="button"
            onClick={() => {
              if (seconds === 0) setSeconds(sprintMinutes * 60);
              setTimerActive((v) => !v);
            }}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-sm"
          >
            {timerActive ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {seconds === 0
                    ? "Relancer"
                    : seconds < sprintMinutes * 60
                      ? "Reprendre"
                      : `Lancer ${sprintMinutes} min`}
                </span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            title="Réinitialiser le chrono"
            className="h-9 w-9 rounded-2xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
