import React, { useState } from "react";
import {
  Laptop,
  Sparkles,
  Wrench,
  HardDrive,
  BatteryCharging,
  Wifi,
  ShieldCheck,
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  AlertCircle,
  Terminal,
  RefreshCw,
} from "lucide-react";
import { aiPost } from "@/lib/aiClient";

interface DiagnosticStep {
  title: string;
  detail: string;
  where?: string;
  command?: string;
}

interface DiagnosticResult {
  diagnosis: string;
  urgency: "faible" | "moderee" | "elevee";
  steps: DiagnosticStep[];
  warning?: string;
}

const QUICK_SYMPTOMS = [
  {
    id: "slow",
    label: "Mac lent / chauffe",
    icon: RefreshCw,
    prompt: "Mon MacBook Pro est lent, les ventilateurs tournent fort ou il chauffe.",
  },
  {
    id: "storage",
    label: "Stockage saturé",
    icon: HardDrive,
    prompt: "Mon disque dur MacBook Pro est presque plein (Données système très volumineuses).",
  },
  {
    id: "battery",
    label: "Batterie / charge",
    icon: BatteryCharging,
    prompt: "La batterie de mon MacBook Pro se décharge vite ou ne charge pas normalement.",
  },
  {
    id: "network",
    label: "Wi-Fi / Bluetooth",
    icon: Wifi,
    prompt: "J'ai des coupures Wi-Fi ou des appareils Bluetooth qui ne se connectent plus.",
  },
  {
    id: "crash",
    label: "App bloquée / crash",
    icon: AlertTriangle,
    prompt: "Une application ne répond plus, quitte de manière imprévue ou bloque mon Mac.",
  },
  {
    id: "permissions",
    label: "Autorisations macOS",
    icon: ShieldCheck,
    prompt: "Une app (CallRecap, SideFolder, micro, écran) demande des autorisations macOS qui ne s'appliquent pas.",
  },
];

export const InformaticienModule: React.FC = () => {
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [copiedCmd, setCopiedCmd] = useState<number | null>(null);

  const runDiagnostic = async (customPrompt?: string) => {
    const query = (customPrompt ?? problem).trim();
    if (!query || loading) return;
    if (customPrompt) setProblem(customPrompt);

    setLoading(true);
    setError(null);
    setCompletedSteps({});

    try {
      const res = await aiPost<DiagnosticResult>("/api/ai/mac-tech", {
        problem: query,
      });
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de joindre l'informaticien IA pour le moment."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCommand = (idx: number, cmd: string) => {
    navigator.clipboard?.writeText(cmd);
    setCopiedCmd(idx);
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 font-jakarta flex items-center gap-2">
            <Laptop className="h-5 w-5 text-slate-800" />
            <span>Informaticien Apple — MacBook Pro</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Ton technicien macOS personnel : diagnostic immédiat et étapes de réparation pas à pas en cas de souci.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <Wrench className="h-3.5 w-3.5" />
          <span>Prêt à intervenir</span>
        </span>
      </div>

      {/* Quick Symptoms + Input */}
      <div className="p-6 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Symptômes fréquents (clic rapide)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {QUICK_SYMPTOMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => runDiagnostic(item.prompt)}
                  disabled={loading}
                  className="flex flex-col items-start gap-2 p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left transition-colors disabled:opacity-50"
                >
                  <Icon className="h-4 w-4 text-sky-700" />
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runDiagnostic();
          }}
          className="space-y-3"
        >
          <label className="text-xs font-bold text-slate-700 block">
            Décris le souci sur ton MacBook Pro
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Ex : Mon écran clignote, Safari rame, je n'ai plus de son sur Zoom..."
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={loading || !problem.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#f7b5d5]" />
              )}
              <span>{loading ? "Diagnostic en cours..." : "Diagnostiquer"}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Diagnostic Result */}
      {result && (
        <div className="p-6 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span
                className={`inline-block text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md ${
                  result.urgency === "elevee"
                    ? "bg-rose-100 text-rose-800"
                    : result.urgency === "moderee"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                }`}
              >
                Urgence : {result.urgency}
              </span>
              <h4 className="text-base font-bold text-slate-900 mt-2">
                Diagnostic de ton informaticien
              </h4>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {result.diagnosis}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {result.steps.map((step, idx) => {
              const done = Boolean(completedSteps[idx]);
              return (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border transition-all ${
                    done
                      ? "bg-emerald-50/50 border-emerald-200"
                      : "bg-slate-50/70 border-slate-200/80"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white border-slate-300 text-transparent hover:border-slate-400"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {idx + 1}. {step.title}
                        </span>
                        {step.where && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                            {step.where}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {step.detail}
                      </p>
                      {step.command && (
                        <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs">
                          <span className="flex items-center gap-2 truncate">
                            <Terminal className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                            <span className="truncate">{step.command}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCommand(idx, step.command!)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 shrink-0"
                          >
                            {copiedCmd === idx ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span>Copié</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copier</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {result.warning && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{result.warning}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
