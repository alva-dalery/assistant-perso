import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  FileUp,
  Link2,
  Loader2,
  RefreshCw,
  Smartphone,
  Unlink,
  Watch,
  Key,
} from "lucide-react";
import {
  buildHealthPatch,
  getWithingsHeaders,
  loadWithingsConfig,
  parseAppleHealthFile,
  saveWithingsConfig,
} from "@/lib/healthSync";
import type { HealthData } from "@/types";

interface HealthSyncPanelProps {
  health: HealthData;
  onUpdateBiomarkers: (patch: Partial<HealthData>) => void;
  onClose?: () => void;
}

interface WithingsStatus {
  configured: boolean;
  source: "env" | "client" | "none";
  connected: boolean;
  userid: string | null;
  redirectUri: string;
}

export const HealthSyncPanel: React.FC<HealthSyncPanelProps> = ({
  health,
  onUpdateBiomarkers,
  onClose,
}) => {
  const [activeProvider, setActiveProvider] = useState<"withings" | "apple">("withings");

  // Withings state
  const [withingsStatus, setWithingsStatus] = useState<WithingsStatus | null>(null);
  const [withingsLoading, setWithingsLoading] = useState(false);
  const [withingsSyncing, setWithingsSyncing] = useState(false);
  const [withingsMsg, setWithingsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showWithingsKeys, setShowWithingsKeys] = useState(false);
  const [clientIdInput, setClientIdInput] = useState("");
  const [clientSecretInput, setClientSecretInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Apple Health state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [appleParsing, setAppleParsing] = useState(false);
  const [appleMsg, setAppleMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [shortcutOrigin, setShortcutOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShortcutOrigin(window.location.origin);
    }
    const cfg = loadWithingsConfig();
    if (cfg.clientId) setClientIdInput(cfg.clientId);
    if (cfg.clientSecret) setClientSecretInput(cfg.clientSecret);
  }, []);

  const fetchWithingsStatus = useCallback(async () => {
    setWithingsLoading(true);
    try {
      const res = await fetch("/api/health/withings/status", {
        cache: "no-store",
        credentials: "same-origin",
        headers: getWithingsHeaders(),
      });
      if (res.ok) {
        const data = (await res.json()) as WithingsStatus;
        setWithingsStatus(data);
      }
    } catch {
      // ignore
    } finally {
      setWithingsLoading(false);
    }
  }, []);

  const handleWithingsSync = useCallback(async () => {
    setWithingsSyncing(true);
    setWithingsMsg(null);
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
        ok?: boolean;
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
        throw new Error(data.error || "Échec de la synchronisation Withings.");
      }

      const m = data.metrics;
      const parts: string[] = [];
      if (m.sleepScore !== undefined) parts.push(`Score ${m.sleepScore}/100`);
      if (m.sleepHours !== undefined) parts.push(`${m.sleepHours}h sommeil`);
      if (m.restingHr !== undefined) parts.push(`${m.restingHr} bpm`);
      if (m.steps !== undefined) parts.push(`${m.steps.toLocaleString("fr-FR")} pas`);
      if (m.weightKg !== undefined) parts.push(`${m.weightKg} kg`);

      onUpdateBiomarkers(
        buildHealthPatch(
          { ...m, summary: parts.join(" • ") },
          health.syncSource === "apple_health" ? "mixed" : "withings"
        )
      );
      setWithingsMsg({
        ok: true,
        text:
          parts.length > 0
            ? `Synchronisé : ${parts.join(" • ")}`
            : "Connecté, mais aucune mesure récente trouvée aujourd'hui.",
      });
      await fetchWithingsStatus();
    } catch (err) {
      setWithingsMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Erreur réseau Withings.",
      });
    } finally {
      setWithingsSyncing(false);
    }
  }, [fetchWithingsStatus, health.syncSource, onUpdateBiomarkers]);

  useEffect(() => {
    void fetchWithingsStatus();
  }, [fetchWithingsStatus]);

  // Gère le retour OAuth Withings (?withings=connected ou ?withings_error=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const wStatus = params.get("withings");
    const wError = params.get("withings_error");
    if (wStatus === "connected") {
      setActiveProvider("withings");
      window.history.replaceState({}, "", window.location.pathname);
      void handleWithingsSync();
    } else if (wError) {
      setActiveProvider("withings");
      setWithingsMsg({
        ok: false,
        text:
          wError === "missing_credentials"
            ? "Renseignez ton Client ID et Client Secret Withings avant de connecter."
            : `Connexion Withings interrompue (${wError}).`,
      });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [handleWithingsSync]);

  const handleSaveWithingsKeys = (e: React.FormEvent) => {
    e.preventDefault();
    saveWithingsConfig({ clientId: clientIdInput, clientSecret: clientSecretInput });
    setShowWithingsKeys(false);
    setWithingsMsg({ ok: true, text: "Identifiants Withings enregistrés localement." });
    void fetchWithingsStatus();
  };

  const handleConnectWithings = () => {
    const cfg = loadWithingsConfig();
    const authUrl = new URL("/api/health/withings/auth", window.location.origin);
    if (cfg.clientId && cfg.clientSecret) {
      authUrl.searchParams.set("client_id", cfg.clientId);
      authUrl.searchParams.set("client_secret", cfg.clientSecret);
    }
    window.location.href = authUrl.toString();
  };

  const handleDisconnectWithings = async () => {
    await fetch("/api/health/withings/disconnect", {
      method: "POST",
      credentials: "same-origin",
    });
    setWithingsMsg({ ok: true, text: "Compte Withings déconnecté." });
    await fetchWithingsStatus();
  };

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAppleFile = async (file: File) => {
    setAppleParsing(true);
    setAppleMsg(null);
    try {
      const parsed = await parseAppleHealthFile(file);
      onUpdateBiomarkers(
        buildHealthPatch(
          parsed,
          health.syncSource === "withings" ? "mixed" : "apple_health"
        )
      );
      setAppleMsg({
        ok: true,
        text: `Import Apple Santé réussi (${parsed.summary})${
          parsed.referenceDate ? ` — données du ${parsed.referenceDate}` : ""
        }.`,
      });
    } catch (err) {
      setAppleMsg({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : "Impossible de lire ce fichier Apple Santé.",
      });
    } finally {
      setAppleParsing(false);
    }
  };

  const handlePullAppleWebhook = async () => {
    setAppleParsing(true);
    setAppleMsg(null);
    try {
      const res = await fetch("/api/health/apple-sync", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          sleepScore?: number;
          sleepHours?: number;
          restingHr?: number;
          hrv?: number;
          steps?: number;
          weightKg?: number;
          syncedAt?: string;
        } | null;
      };
      if (!json.data) {
        setAppleMsg({
          ok: false,
          text: "Aucune donnée reçue sur /api/health/apple-sync pour le moment.",
        });
        return;
      }
      const d = json.data;
      const parts: string[] = [];
      if (d.sleepHours !== undefined) parts.push(`Sommeil ${d.sleepHours}h`);
      if (d.restingHr !== undefined) parts.push(`Pouls ${d.restingHr} bpm`);
      if (d.hrv !== undefined) parts.push(`VFC ${d.hrv} ms`);
      if (d.steps !== undefined) parts.push(`${d.steps} pas`);
      onUpdateBiomarkers(
        buildHealthPatch(
          { ...d, summary: parts.join(" • ") },
          health.syncSource === "withings" ? "mixed" : "apple_health"
        )
      );
      setAppleMsg({
        ok: true,
        text: `Données récupérées : ${parts.join(" • ")}`,
      });
    } catch {
      setAppleMsg({ ok: false, text: "Erreur lors de la vérification du webhook." });
    } finally {
      setAppleParsing(false);
    }
  };

  const shortcutTemplate = `${shortcutOrigin}/?apple_sync=1&steps=8500&restingHr=58&hrv=64&sleepHours=7.5`;
  const webhookEndpoint = `${shortcutOrigin}/api/health/apple-sync`;

  return (
    <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Activity className="h-4 w-4 text-rose-500" />
            <span>Synchronisation Withings & Apple Santé</span>
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Connectez ton compte Withings (OAuth officiel) ou importez tes données Apple Santé.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveProvider("withings")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all ${
                activeProvider === "withings"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Watch className="h-3.5 w-3.5 text-sky-600" />
              <span>Withings</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveProvider("apple")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all ${
                activeProvider === "apple"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 text-rose-600" />
              <span>Apple Santé</span>
            </button>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
            >
              Fermer
            </button>
          )}
        </div>
      </div>

      {/* PANEL WITHINGS */}
      {activeProvider === "withings" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900">API Withings Health Mate</span>
                {withingsLoading ? (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 font-bold">
                    Vérification...
                  </span>
                ) : withingsStatus?.connected ? (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    Connecté ✓
                  </span>
                ) : withingsStatus?.configured ? (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                    Prêt à connecter
                  </span>
                ) : (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 font-bold">
                    Clés API requises
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Synchronise le score de sommeil, la durée de nuit, le pouls au repos, les pas et le poids.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {withingsStatus?.connected ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleWithingsSync()}
                    disabled={withingsSyncing}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {withingsSyncing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5 text-sky-400" />
                    )}
                    <span>Synchroniser</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDisconnectWithings()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-600"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    <span>Déconnecter</span>
                  </button>
                </>
              ) : (
                <>
                  {withingsStatus?.configured && (
                    <button
                      type="button"
                      onClick={handleConnectWithings}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Connecter Withings</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWithingsKeys((v) => !v)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    <Key className="h-3.5 w-3.5" />
                    <span>{showWithingsKeys ? "Masquer clés" : "Configurer API"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {withingsMsg && (
            <div
              className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${
                withingsMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              {withingsMsg.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span>{withingsMsg.text}</span>
            </div>
          )}

          {(showWithingsKeys || !withingsStatus?.configured) && (
            <form
              onSubmit={handleSaveWithingsKeys}
              className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3 text-xs"
            >
              <div className="space-y-1">
                <p className="font-bold text-slate-900">
                  Configuration Withings Developer (gratuit)
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Crée une app sur{" "}
                  <a
                    href="https://developer.withings.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-semibold text-sky-700"
                  >
                    developer.withings.com
                  </a>{" "}
                  et renseignez cette URL de redirection (Callback URI) :
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <code className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-mono text-[11px] text-slate-800 truncate">
                    {withingsStatus?.redirectUri || `${shortcutOrigin}/api/health/withings/callback`}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        "redirect",
                        withingsStatus?.redirectUri || `${shortcutOrigin}/api/health/withings/callback`
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 font-semibold flex items-center gap-1"
                  >
                    {copiedKey === "redirect" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>Copier</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    Client ID Withings
                  </span>
                  <input
                    type="text"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="ex: 8f3a..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono"
                    required
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    Consumer Secret
                  </span>
                  <input
                    type="password"
                    value={clientSecretInput}
                    onChange={(e) => setClientSecretInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono"
                    required
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] text-slate-500">
                  Ou définissez <code>WITHINGS_CLIENT_ID</code> et{" "}
                  <code>WITHINGS_CLIENT_SECRET</code> dans <code>.env.local</code> / Vercel.
                </span>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Enregistrer les clés
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* PANEL APPLE SANTÉ */}
      {activeProvider === "apple" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A : Import fichier export.xml / json / csv */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-rose-600" />
                <h5 className="text-xs font-bold text-slate-900">
                  1. Importer un export Apple Santé
                </h5>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Depuis l&apos;app <strong>Santé</strong> sur iPhone (Profil → Exporter toutes les données), décompressez le ZIP et importez <code>export.xml</code>, ou un export <code>.json</code> / <code>.csv</code> (Health Auto Export). Traitement 100 % local dans ton navigateur.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xml,.json,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleAppleFile(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={appleParsing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {appleParsing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Analyse en cours...</span>
                  </>
                ) : (
                  <>
                    <FileUp className="h-3.5 w-3.5 text-rose-300" />
                    <span>Choisir export.xml / .json / .csv</span>
                  </>
                )}
              </button>
            </div>

            {/* Option B : Raccourci iOS / Webhook */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-indigo-600" />
                <h5 className="text-xs font-bold text-slate-900">
                  2. Sync rapide via Raccourci iOS (iPhone)
                </h5>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Apple Santé n&apos;a pas d&apos;API cloud : créez un Raccourci iPhone qui lit tes mesures du jour et ouvre cette URL (ou envoie un POST JSON sur le webhook local).
              </p>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-[10px] text-slate-700 truncate">
                    {shortcutTemplate}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy("shortcut", shortcutTemplate)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                  >
                    {copiedKey === "shortcut" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>URL</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-[10px] text-slate-700 truncate">
                    POST {webhookEndpoint}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handlePullAppleWebhook()}
                    disabled={appleParsing}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Vérifier</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {appleMsg && (
            <div
              className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${
                appleMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              {appleMsg.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span>{appleMsg.text}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
