import type { HealthData, WithingsDetails } from "@/types";

export interface WithingsClientConfig {
  clientId?: string;
  clientSecret?: string;
}

const WITHINGS_CONFIG_KEY = "assistantPerso.withingsConfig.v1";

export function loadWithingsConfig(): WithingsClientConfig {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(WITHINGS_CONFIG_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as WithingsClientConfig;
    return {
      clientId: typeof parsed.clientId === "string" ? parsed.clientId.trim() : undefined,
      clientSecret:
        typeof parsed.clientSecret === "string" ? parsed.clientSecret.trim() : undefined,
    };
  } catch {
    return {};
  }
}

export function saveWithingsConfig(config: WithingsClientConfig): void {
  if (typeof window === "undefined") return;
  try {
    const next: WithingsClientConfig = {
      clientId: config.clientId?.trim() || undefined,
      clientSecret: config.clientSecret?.trim() || undefined,
    };
    if (!next.clientId && !next.clientSecret) {
      window.localStorage.removeItem(WITHINGS_CONFIG_KEY);
    } else {
      window.localStorage.setItem(WITHINGS_CONFIG_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
}

export function getWithingsHeaders(): Record<string, string> {
  const cfg = loadWithingsConfig();
  const headers: Record<string, string> = {};
  if (cfg.clientId) headers["x-withings-client-id"] = cfg.clientId;
  if (cfg.clientSecret) headers["x-withings-client-secret"] = cfg.clientSecret;
  return headers;
}

export interface ParsedHealthMetrics {
  sleepScore?: number;
  sleepHours?: number;
  restingHr?: number;
  hrv?: number;
  steps?: number;
  weightKg?: number;
  withingsDetails?: WithingsDetails;
  referenceDate?: string;
  summary: string;
}

function estimateSleepScore(hours: number): number {
  if (hours <= 0) return 0;
  // Heuristique simple autour de 7.5h - 8h = 85-95/100
  const score = Math.round(Math.min(98, Math.max(35, (hours / 8) * 88)));
  return score;
}

function parseDatePrefix(raw: string | undefined): string | null {
  if (!raw) return null;
  const match = raw.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

/**
 * Parse un export JSON (Health Auto Export ou Raccourci iOS).
 */
export function parseAppleHealthJson(text: string): ParsedHealthMetrics {
  const raw = JSON.parse(text) as Record<string, unknown>;

  // Format direct simple : { steps, restingHr, hrv, sleepHours, sleepScore, weightKg }
  const direct: ParsedHealthMetrics = { summary: "" };
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

  direct.steps = num(raw.steps) ?? num(raw.step_count);
  direct.restingHr = num(raw.restingHr) ?? num(raw.resting_heart_rate);
  direct.hrv = num(raw.hrv) ?? num(raw.heart_rate_variability);
  direct.sleepHours = num(raw.sleepHours) ?? num(raw.sleep_hours);
  direct.sleepScore = num(raw.sleepScore) ?? num(raw.sleep_score);
  direct.weightKg = num(raw.weightKg) ?? num(raw.weight_kg);

  // Format Health Auto Export : { data: { metrics: [ { name, data: [{ date, qty }] } ] } }
  const dataObj = raw.data as { metrics?: Array<{ name?: string; data?: Array<Record<string, unknown>> }> } | undefined;
  if (Array.isArray(dataObj?.metrics)) {
    for (const metric of dataObj.metrics) {
      const name = (metric.name || "").toLowerCase();
      const entries = Array.isArray(metric.data) ? metric.data : [];
      if (entries.length === 0) continue;
      const latest = entries[entries.length - 1];
      const qty = typeof latest.qty === "number" ? latest.qty : Number(latest.qty);

      if (name.includes("step") && Number.isFinite(qty)) {
        // Sommer les pas du dernier jour si plusieurs entrées datées
        const lastDate = parseDatePrefix(String(latest.date || ""));
        const daySum = lastDate
          ? entries
              .filter((e) => parseDatePrefix(String(e.date || "")) === lastDate)
              .reduce((acc, e) => acc + (Number(e.qty) || 0), 0)
          : qty;
        direct.steps = Math.round(daySum);
        if (lastDate) direct.referenceDate = lastDate;
      } else if (name.includes("resting_heart_rate") && Number.isFinite(qty)) {
        direct.restingHr = Math.round(qty);
      } else if (
        (name.includes("heart_rate_variability") || name.includes("hrv")) &&
        Number.isFinite(qty)
      ) {
        direct.hrv = Math.round(qty);
      } else if (name.includes("sleep_analysis")) {
        const asleep = Number(latest.asleep ?? latest.totalSleep ?? latest.qty);
        if (Number.isFinite(asleep) && asleep > 0) {
          // Health Auto Export exprime parfois en heures ou minutes
          const hours = asleep > 24 ? asleep / 60 : asleep;
          direct.sleepHours = Math.round(hours * 10) / 10;
        }
      } else if ((name.includes("weight") || name.includes("body_mass")) && Number.isFinite(qty)) {
        direct.weightKg = Math.round(qty * 10) / 10;
      }
    }
  }

  if (direct.sleepHours && !direct.sleepScore) {
    direct.sleepScore = estimateSleepScore(direct.sleepHours);
  }

  const found: string[] = [];
  if (direct.sleepHours !== undefined) found.push(`Sommeil ${direct.sleepHours}h`);
  if (direct.restingHr !== undefined) found.push(`Pouls ${direct.restingHr} bpm`);
  if (direct.hrv !== undefined) found.push(`VFC ${direct.hrv} ms`);
  if (direct.steps !== undefined) found.push(`${direct.steps} pas`);
  if (direct.weightKg !== undefined) found.push(`${direct.weightKg} kg`);

  if (found.length === 0) {
    throw new Error("Aucune métrique Apple Santé reconnue dans ce fichier JSON.");
  }

  direct.summary = found.join(" • ");
  return direct;
}

/**
 * Parse un export CSV simple (QS Access ou tableur avec en-têtes).
 */
export function parseAppleHealthCsv(text: string): ParsedHealthMetrics {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Fichier CSV vide ou sans données.");
  }

  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));
  const lastRow = lines[lines.length - 1]
    .split(sep)
    .map((c) => c.trim().replace(/^"|"$/g, ""));

  const result: ParsedHealthMetrics = { summary: "" };
  headers.forEach((h, idx) => {
    const val = Number(lastRow[idx]?.replace(",", "."));
    if (!Number.isFinite(val)) return;
    if (h.includes("step") || h.includes("pas")) result.steps = Math.round(val);
    else if (h.includes("resting") || h.includes("pouls")) result.restingHr = Math.round(val);
    else if (h.includes("hrv") || h.includes("vfc") || h.includes("variab")) {
      result.hrv = Math.round(val);
    } else if (h.includes("sleep") || h.includes("sommeil")) {
      result.sleepHours = Math.round((val > 24 ? val / 60 : val) * 10) / 10;
    } else if (h.includes("weight") || h.includes("poids")) {
      result.weightKg = Math.round(val * 10) / 10;
    }
  });

  if (result.sleepHours && !result.sleepScore) {
    result.sleepScore = estimateSleepScore(result.sleepHours);
  }

  const found: string[] = [];
  if (result.sleepHours !== undefined) found.push(`Sommeil ${result.sleepHours}h`);
  if (result.restingHr !== undefined) found.push(`Pouls ${result.restingHr} bpm`);
  if (result.hrv !== undefined) found.push(`VFC ${result.hrv} ms`);
  if (result.steps !== undefined) found.push(`${result.steps} pas`);
  if (found.length === 0) {
    throw new Error("Colonnes non reconnues dans le CSV.");
  }
  result.summary = found.join(" • ");
  return result;
}

/**
 * Parse un fichier Apple Santé `export.xml` par morceaux (supporte les gros fichiers).
 */
export async function parseAppleHealthXmlFile(file: File): Promise<ParsedHealthMetrics> {
  const CHUNK_SIZE = 4 * 1024 * 1024; // 4 Mo
  const decoder = new TextDecoder("utf-8");

  let latestStepDate = "";
  const stepsByDate = new Map<string, number>();

  let latestHrDate = "";
  let latestHr: number | undefined;

  let latestHrvDate = "";
  let latestHrv: number | undefined;

  let latestWeightDate = "";
  let latestWeight: number | undefined;

  let latestSleepDate = "";
  const sleepMinutesByDate = new Map<string, number>();

  const recordRegex = /<Record\s+([^>]+?)\/?>/g;
  const attrVal = (attrs: string, name: string): string | undefined => {
    const m = attrs.match(new RegExp(`${name}="([^"]+)"`));
    return m ? m[1] : undefined;
  };

  let carry = "";
  for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
    const slice = file.slice(offset, Math.min(file.size, offset + CHUNK_SIZE));
    const buf = await slice.arrayBuffer();
    const chunkText = carry + decoder.decode(buf, { stream: offset + CHUNK_SIZE < file.size });
    const lastGt = chunkText.lastIndexOf(">");
    const processable = lastGt >= 0 ? chunkText.slice(0, lastGt + 1) : chunkText;
    carry = lastGt >= 0 ? chunkText.slice(lastGt + 1) : "";

    recordRegex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = recordRegex.exec(processable)) !== null) {
      const attrs = match[1];
      const type = attrVal(attrs, "type");
      if (!type) continue;

      if (type === "HKQuantityTypeIdentifierStepCount") {
        const start = attrVal(attrs, "startDate")?.slice(0, 10);
        const val = Number(attrVal(attrs, "value"));
        if (start && Number.isFinite(val)) {
          stepsByDate.set(start, (stepsByDate.get(start) ?? 0) + val);
          if (start > latestStepDate) latestStepDate = start;
        }
      } else if (type === "HKQuantityTypeIdentifierRestingHeartRate") {
        const start = attrVal(attrs, "startDate") ?? "";
        const val = Number(attrVal(attrs, "value"));
        if (start && Number.isFinite(val) && start >= latestHrDate) {
          latestHrDate = start;
          latestHr = Math.round(val);
        }
      } else if (type === "HKQuantityTypeIdentifierHeartRateVariabilitySDNN") {
        const start = attrVal(attrs, "startDate") ?? "";
        const val = Number(attrVal(attrs, "value"));
        if (start && Number.isFinite(val) && start >= latestHrvDate) {
          latestHrvDate = start;
          latestHrv = Math.round(val);
        }
      } else if (type === "HKQuantityTypeIdentifierBodyMass") {
        const start = attrVal(attrs, "startDate") ?? "";
        const val = Number(attrVal(attrs, "value"));
        if (start && Number.isFinite(val) && start >= latestWeightDate) {
          latestWeightDate = start;
          latestWeight = Math.round(val * 10) / 10;
        }
      } else if (type === "HKCategoryTypeIdentifierSleepAnalysis") {
        const val = attrVal(attrs, "value") ?? "";
        // Ignorer "InBed" / "Awake" si on a les phases de sommeil réel
        if (val.includes("Asleep") || val === "HKCategoryValueSleepAnalysisAsleep") {
          const startStr = attrVal(attrs, "startDate");
          const endStr = attrVal(attrs, "endDate");
          if (startStr && endStr) {
            const startMs = Date.parse(startStr.replace(" ", "T"));
            const endMs = Date.parse(endStr.replace(" ", "T"));
            if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
              const nightKey = endStr.slice(0, 10);
              const mins = (endMs - startMs) / 60000;
              sleepMinutesByDate.set(nightKey, (sleepMinutesByDate.get(nightKey) ?? 0) + mins);
              if (nightKey > latestSleepDate) latestSleepDate = nightKey;
            }
          }
        }
      }
    }
  }

  const steps = latestStepDate ? Math.round(stepsByDate.get(latestStepDate) ?? 0) : undefined;
  const sleepHours = latestSleepDate
    ? Math.round(((sleepMinutesByDate.get(latestSleepDate) ?? 0) / 60) * 10) / 10
    : undefined;

  const result: ParsedHealthMetrics = {
    steps,
    restingHr: latestHr,
    hrv: latestHrv,
    sleepHours,
    sleepScore: sleepHours ? estimateSleepScore(sleepHours) : undefined,
    weightKg: latestWeight,
    referenceDate: latestStepDate || latestSleepDate || undefined,
    summary: "",
  };

  const found: string[] = [];
  if (result.sleepHours !== undefined) found.push(`Sommeil ${result.sleepHours}h`);
  if (result.restingHr !== undefined) found.push(`Pouls ${result.restingHr} bpm`);
  if (result.hrv !== undefined) found.push(`VFC ${result.hrv} ms`);
  if (result.steps !== undefined) found.push(`${result.steps} pas`);
  if (result.weightKg !== undefined) found.push(`${result.weightKg} kg`);

  if (found.length === 0) {
    throw new Error("Aucune donnée Apple Santé exploitable trouvée dans cet export XML.");
  }

  result.summary = found.join(" • ");
  return result;
}

export async function parseAppleHealthFile(file: File): Promise<ParsedHealthMetrics> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xml")) {
    return parseAppleHealthXmlFile(file);
  }
  const text = await file.text();
  if (name.endsWith(".json")) {
    return parseAppleHealthJson(text);
  }
  if (name.endsWith(".csv")) {
    return parseAppleHealthCsv(text);
  }
  // Fallback auto-detection
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return parseAppleHealthJson(text);
  }
  if (trimmed.startsWith("<")) {
    return parseAppleHealthXmlFile(file);
  }
  return parseAppleHealthCsv(text);
}

export function buildHealthPatch(
  metrics: ParsedHealthMetrics,
  source: HealthData["syncSource"]
): Partial<HealthData> {
  const patch: Partial<HealthData> = {
    lastSyncedAt: new Date().toISOString(),
    syncSource: source,
  };
  if (typeof metrics.sleepScore === "number" && metrics.sleepScore > 0) {
    patch.sleepScore = Math.min(100, Math.max(0, Math.round(metrics.sleepScore)));
  }
  if (typeof metrics.sleepHours === "number" && metrics.sleepHours > 0) {
    patch.sleepHours = Math.min(24, Math.max(0, Math.round(metrics.sleepHours * 10) / 10));
  }
  if (typeof metrics.restingHr === "number" && metrics.restingHr >= 30) {
    patch.restingHr = Math.min(200, Math.round(metrics.restingHr));
  }
  if (typeof metrics.hrv === "number" && metrics.hrv >= 5) {
    patch.hrv = Math.min(250, Math.round(metrics.hrv));
  }
  if (typeof metrics.steps === "number" && metrics.steps >= 0) {
    patch.steps = Math.round(metrics.steps);
  }
  if (typeof metrics.weightKg === "number" && metrics.weightKg > 20) {
    patch.weightKg = Math.round(metrics.weightKg * 10) / 10;
  }
  if (metrics.withingsDetails) {
    patch.withingsDetails = metrics.withingsDetails;
  }
  return patch;
}
