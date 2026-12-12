import type { NextRequest, NextResponse } from "next/server";
import type {
  SleepStageSegment,
  WithingsDayHistory,
  WithingsDetails,
  WithingsWorkoutItem,
} from "@/types";

export const WITHINGS_TOKENS_COOKIE = "assistant_withings_tokens";
export const WITHINGS_STATE_COOKIE = "assistant_withings_state";
export const WITHINGS_CLIENT_COOKIE = "assistant_withings_client";

export interface WithingsTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number; // epoch ms
  userid?: string;
}

export interface WithingsCredentials {
  clientId: string;
  clientSecret: string;
  source: "env" | "client" | "none";
}

export function resolveWithingsCredentials(req: NextRequest): WithingsCredentials {
  const envId = (process.env.WITHINGS_CLIENT_ID ?? "").trim();
  const envSecret = (process.env.WITHINGS_CLIENT_SECRET ?? "").trim();
  if (envId && envSecret) {
    return { clientId: envId, clientSecret: envSecret, source: "env" };
  }

  const hdrId = (req.headers.get("x-withings-client-id") ?? "").trim();
  const hdrSecret = (req.headers.get("x-withings-client-secret") ?? "").trim();
  if (hdrId && hdrSecret) {
    return { clientId: hdrId, clientSecret: hdrSecret, source: "client" };
  }

  const cookieRaw = req.cookies.get(WITHINGS_CLIENT_COOKIE)?.value;
  if (cookieRaw) {
    try {
      const parsed = JSON.parse(cookieRaw) as { clientId?: string; clientSecret?: string };
      if (parsed.clientId && parsed.clientSecret) {
        return {
          clientId: parsed.clientId.trim(),
          clientSecret: parsed.clientSecret.trim(),
          source: "client",
        };
      }
    } catch {
      // ignore malformed cookie
    }
  }

  return { clientId: "", clientSecret: "", source: "none" };
}

export function readWithingsTokens(req: NextRequest): WithingsTokens | null {
  const raw = req.cookies.get(WITHINGS_TOKENS_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WithingsTokens;
    if (!parsed.access_token || !parsed.refresh_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSecureCookie(
  res: NextResponse,
  name: string,
  value: string,
  maxAgeSeconds: number
): void {
  res.cookies.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function getWithingsRedirectUri(req: NextRequest): string {
  const url = new URL(req.url);
  return `${url.origin}/api/health/withings/callback`;
}

export async function requestWithingsToken(
  params: Record<string, string>
): Promise<WithingsTokens> {
  const body = new URLSearchParams({
    action: "requesttoken",
    ...params,
  });

  const res = await fetch("https://wbsapi.withings.net/v2/oauth2", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  const data = (await res.json()) as {
    status: number;
    error?: string;
    body?: {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      userid?: string | number;
    };
  };

  if (!res.ok || data.status !== 0 || !data.body?.access_token || !data.body?.refresh_token) {
    throw new Error(
      data.error || `Erreur OAuth Withings (status=${data.status ?? res.status}).`
    );
  }

  const expiresInSec = Number(data.body.expires_in) || 10800;
  return {
    access_token: data.body.access_token,
    refresh_token: data.body.refresh_token,
    expires_at: Date.now() + expiresInSec * 1000 - 60_000,
    userid: data.body.userid !== undefined ? String(data.body.userid) : undefined,
  };
}

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface WithingsSyncPayload {
  sleepScore?: number;
  sleepHours?: number;
  restingHr?: number;
  steps?: number;
  weightKg?: number;
  withingsDetails?: WithingsDetails;
  syncedAt: string;
}

export async function fetchWithingsBiomarkers(
  accessToken: string,
  clientTodayYmd?: string
): Promise<WithingsSyncPayload> {
  const now = new Date();
  const todayYmd =
    clientTodayYmd && /^\d{4}-\d{2}-\d{2}$/.test(clientTodayYmd)
      ? clientTodayYmd
      : formatYmd(now);
  const [ty, tm, td] = todayYmd.split("-").map(Number);
  const baseDate = new Date(Date.UTC(ty, tm - 1, td));
  const formatUtcYmd = (d: Date) => d.toISOString().slice(0, 10);
  const sixDaysAgoYmd = formatUtcYmd(new Date(baseDate.getTime() - 6 * 24 * 60 * 60 * 1000));
  const thirtyDaysAgoSec = Math.floor((now.getTime() - 30 * 24 * 60 * 60 * 1000) / 1000);
  const nowSec = Math.floor(now.getTime() / 1000);

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };

  const thirtySixHoursAgoSec = nowSec - 36 * 3600;
  const fourteenDaysAgoYmd = formatUtcYmd(
    new Date(baseDate.getTime() - 13 * 24 * 60 * 60 * 1000)
  );

  const [sleepRes, sleepStagesRes, activityRes, workoutsRes, measRes] = await Promise.all([
    fetch("https://wbsapi.withings.net/v2/sleep", {
      method: "POST",
      headers: authHeaders,
      body: new URLSearchParams({
        action: "getsummary",
        startdateymd: sixDaysAgoYmd,
        enddateymd: todayYmd,
        data_fields:
          "sleep_score,total_sleep_time,hr_average,deepsleepduration,remsleepduration,lightsleepduration,wakeupduration,sleep_efficiency",
      }).toString(),
      cache: "no-store",
    }),
    fetch("https://wbsapi.withings.net/v2/sleep", {
      method: "POST",
      headers: authHeaders,
      body: new URLSearchParams({
        action: "get",
        startdate: String(thirtySixHoursAgoSec),
        enddate: String(nowSec),
      }).toString(),
      cache: "no-store",
    }),
    fetch("https://wbsapi.withings.net/v2/measure", {
      method: "POST",
      headers: authHeaders,
      body: new URLSearchParams({
        action: "getactivity",
        startdateymd: sixDaysAgoYmd,
        enddateymd: todayYmd,
        data_fields: "steps,distance,calories,soft,moderate,intense",
      }).toString(),
      cache: "no-store",
    }),
    fetch("https://wbsapi.withings.net/v2/measure", {
      method: "POST",
      headers: authHeaders,
      body: new URLSearchParams({
        action: "getworkouts",
        startdateymd: fourteenDaysAgoYmd,
        enddateymd: todayYmd,
        data_fields: "calories,distance,effduration,hr_average",
      }).toString(),
      cache: "no-store",
    }),
    fetch("https://wbsapi.withings.net/measure", {
      method: "POST",
      headers: authHeaders,
      body: new URLSearchParams({
        action: "getmeas",
        // 1=poids, 6=masse grasse %, 9=diastolique, 10=systolique, 11=pouls, 54=SpO2, 76=muscle, 77=eau, 88=os
        meastypes: "1,6,9,10,11,54,76,77,88",
        category: "1",
        startdate: String(thirtyDaysAgoSec),
        enddate: String(nowSec),
      }).toString(),
      cache: "no-store",
    }),
  ]);

  const details: WithingsDetails = {};
  const historyMap = new Map<string, WithingsDayHistory>();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(baseDate.getTime() - i * 24 * 60 * 60 * 1000);
    const ymd = formatUtcYmd(d);
    historyMap.set(ymd, { date: ymd });
  }

  const result: WithingsSyncPayload = {
    syncedAt: now.toISOString(),
  };

  if (sleepRes.ok) {
    const sleepJson = (await sleepRes.json()) as {
      status?: number;
      body?: {
        series?: Array<{
          date?: string;
          data?: {
            sleep_score?: number;
            total_sleep_time?: number;
            hr_average?: number;
            deepsleepduration?: number;
            remsleepduration?: number;
            lightsleepduration?: number;
            wakeupduration?: number;
            sleep_efficiency?: number;
          };
        }>;
      };
    };
    if (sleepJson.status === 0 && Array.isArray(sleepJson.body?.series) && sleepJson.body.series.length > 0) {
      for (const s of sleepJson.body.series) {
        if (s.date && historyMap.has(s.date) && s.data) {
          const entry = historyMap.get(s.date)!;
          if (s.data.sleep_score && s.data.sleep_score > 0) {
            entry.sleepScore = Math.round(s.data.sleep_score);
          }
          if (s.data.total_sleep_time && s.data.total_sleep_time > 0) {
            entry.sleepHours = Math.round((s.data.total_sleep_time / 3600) * 10) / 10;
          }
        }
      }

      const sortedSleep = [...sleepJson.body.series].sort((a, b) =>
        (a.date ?? "").localeCompare(b.date ?? "")
      );
      const latestSleep = sortedSleep[sortedSleep.length - 1];
      const d = latestSleep.data;
      if (d?.sleep_score && d.sleep_score > 0) {
        result.sleepScore = Math.round(d.sleep_score);
      }
      if (d?.total_sleep_time && d.total_sleep_time > 0) {
        result.sleepHours = Math.round((d.total_sleep_time / 3600) * 10) / 10;
      }
      if (d?.hr_average && d.hr_average >= 30) {
        result.restingHr = Math.round(d.hr_average);
      }
      if (d?.deepsleepduration && d.deepsleepduration > 0) {
        details.deepSleepMin = Math.round(d.deepsleepduration / 60);
      }
      if (d?.remsleepduration && d.remsleepduration > 0) {
        details.remSleepMin = Math.round(d.remsleepduration / 60);
      }
      if (d?.lightsleepduration && d.lightsleepduration > 0) {
        details.lightSleepMin = Math.round(d.lightsleepduration / 60);
      }
      if (d?.wakeupduration && d.wakeupduration > 0) {
        details.awakeSleepMin = Math.round(d.wakeupduration / 60);
      }
      if (d?.sleep_efficiency && d.sleep_efficiency > 0) {
        details.sleepEfficiency = Math.round(d.sleep_efficiency * 100);
      }
    }
  }

  if (sleepStagesRes.ok) {
    const stagesJson = (await sleepStagesRes.json()) as {
      status?: number;
      body?: {
        series?: Array<{
          startdate?: number;
          enddate?: number;
          state?: number;
        }>;
      };
    };
    if (stagesJson.status === 0 && Array.isArray(stagesJson.body?.series) && stagesJson.body.series.length > 0) {
      const valid: SleepStageSegment[] = stagesJson.body.series
        .filter(
          (s): s is { startdate: number; enddate: number; state: 0 | 1 | 2 | 3 } =>
            typeof s.startdate === "number" &&
            typeof s.enddate === "number" &&
            s.enddate > s.startdate &&
            (s.state === 0 || s.state === 1 || s.state === 2 || s.state === 3)
        )
        .sort((a, b) => a.startdate - b.startdate)
        .map((s) => ({ start: s.startdate, end: s.enddate, state: s.state }));

      // Ne garder que la dernière nuit (si un écart > 2h sépare deux sessions)
      let startIdx = 0;
      for (let i = valid.length - 1; i > 0; i -= 1) {
        if (valid[i].start - valid[i - 1].end > 2 * 3600) {
          startIdx = i;
          break;
        }
      }
      const latestNight = valid.slice(startIdx);
      if (latestNight.length > 0) {
        details.sleepTimeline = latestNight;
      }
    }
  }

  if (activityRes.ok) {
    const actJson = (await activityRes.json()) as {
      status?: number;
      body?: {
        activities?: Array<{
          date?: string;
          steps?: number;
          distance?: number;
          calories?: number;
          soft?: number;
          moderate?: number;
          intense?: number;
        }>;
      };
    };
    if (actJson.status === 0 && Array.isArray(actJson.body?.activities)) {
      for (const act of actJson.body.activities) {
        if (act.date && historyMap.has(act.date) && typeof act.steps === "number") {
          const prev = historyMap.get(act.date)!.steps ?? 0;
          historyMap.get(act.date)!.steps = Math.max(prev, Math.round(act.steps));
        }
      }

      const todayEntries = actJson.body.activities.filter((a) => a.date === todayYmd);
      if (todayEntries.length > 0) {
        // Si plusieurs sources pour aujourd'hui, on prend la valeur la plus élevée
        const bestToday = todayEntries.reduce((best, cur) =>
          (cur.steps ?? 0) > (best.steps ?? 0) ? cur : best
        );
        result.steps = Math.max(0, Math.round(bestToday.steps ?? 0));
        if (typeof bestToday.distance === "number" && bestToday.distance > 0) {
          details.distanceKm = Math.round((bestToday.distance / 1000) * 10) / 10;
        }
        if (typeof bestToday.calories === "number" && bestToday.calories > 0) {
          details.calories = Math.round(bestToday.calories);
        }
        const activeSec = (bestToday.moderate ?? 0) + (bestToday.intense ?? 0);
        if (activeSec > 0) {
          details.activeMinutes = Math.round(activeSec / 60);
        }
      } else {
        result.steps = 0;
      }
    }
  }

  if (workoutsRes.ok) {
    const workoutLabels: Record<number, string> = {
      1: "Marche",
      2: "Course à pied",
      3: "Randonnée",
      4: "Patinage",
      5: "Ski",
      6: "Vélo",
      7: "Natation",
      8: "Surf",
      9: "Tennis",
      10: "Ping-pong",
      11: "Squash",
      12: "Badminton",
      14: "Basketball",
      15: "Football",
      16: "Musculation",
      17: "Boxing",
      18: "Danse",
      19: "Escalade",
      22: "Yoga",
      27: "Vélo elliptique",
      28: "Pilates",
      30: "Rameur",
      36: "Fitness",
      187: "Mobilité / Étirements",
      272: "Activité multisport",
    };

    const wJson = (await workoutsRes.json()) as {
      status?: number;
      body?: {
        series?: Array<{
          id?: number | string;
          category?: number;
          startdate?: number;
          enddate?: number;
          date?: string;
          data?: {
            calories?: number;
            distance?: number;
            effduration?: number;
            hr_average?: number;
          };
        }>;
      };
    };

    if (wJson.status === 0 && Array.isArray(wJson.body?.series)) {
      const parsed: WithingsWorkoutItem[] = [...wJson.body.series]
        .filter((w) => typeof w.startdate === "number" && typeof w.enddate === "number")
        .sort((a, b) => (b.startdate ?? 0) - (a.startdate ?? 0))
        .slice(0, 6)
        .map((w, idx) => {
          const startMs = (w.startdate ?? 0) * 1000;
          const d = new Date(startMs);
          const durSec = w.data?.effduration ?? Math.max(0, (w.enddate ?? 0) - (w.startdate ?? 0));
          return {
            id: String(w.id ?? `${w.startdate}-${idx}`),
            categoryLabel: workoutLabels[w.category ?? 0] ?? "Activité physique",
            date: w.date ?? formatYmd(d),
            startTime: d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
            durationMin: Math.max(1, Math.round(durSec / 60)),
            calories:
              typeof w.data?.calories === "number" && w.data.calories > 0
                ? Math.round(w.data.calories)
                : undefined,
            distanceKm:
              typeof w.data?.distance === "number" && w.data.distance > 100
                ? Math.round((w.data.distance / 1000) * 10) / 10
                : undefined,
            hrAverage:
              typeof w.data?.hr_average === "number" && w.data.hr_average >= 30
                ? Math.round(w.data.hr_average)
                : undefined,
          };
        });
      details.workouts = parsed;
    }
  }

  if (measRes.ok) {
    const measJson = (await measRes.json()) as {
      status?: number;
      body?: {
        measuregrps?: Array<{
          date?: number;
          measures?: Array<{ type: number; value: number; unit: number }>;
        }>;
      };
    };
    if (measJson.status === 0 && Array.isArray(measJson.body?.measuregrps)) {
      const sorted = [...measJson.body.measuregrps].sort(
        (a, b) => (b.date ?? 0) - (a.date ?? 0)
      );
      for (const grp of sorted) {
        const grpYmd = grp.date ? formatYmd(new Date(grp.date * 1000)) : null;
        for (const m of grp.measures ?? []) {
          const val = m.value * Math.pow(10, m.unit);
          if (m.type === 1 && val > 20) {
            if (result.weightKg === undefined) {
              result.weightKg = Math.round(val * 10) / 10;
            }
            if (grpYmd && historyMap.has(grpYmd) && historyMap.get(grpYmd)!.weightKg === undefined) {
              historyMap.get(grpYmd)!.weightKg = Math.round(val * 10) / 10;
            }
          }
          if (m.type === 6 && details.fatRatioPct === undefined && val > 0 && val < 80) {
            details.fatRatioPct = Math.round(val * 10) / 10;
          }
          if (m.type === 76 && details.muscleMassKg === undefined && val > 5) {
            details.muscleMassKg = Math.round(val * 10) / 10;
          }
          if (m.type === 77 && details.hydrationKg === undefined && val > 5) {
            details.hydrationKg = Math.round(val * 10) / 10;
          }
          if (m.type === 88 && details.boneMassKg === undefined && val > 0.5) {
            details.boneMassKg = Math.round(val * 10) / 10;
          }
          if (m.type === 54 && details.spo2 === undefined && val >= 70 && val <= 100) {
            details.spo2 = Math.round(val);
          }
          if (m.type === 10 && details.systolicBp === undefined && val >= 60 && val <= 250) {
            details.systolicBp = Math.round(val);
          }
          if (m.type === 9 && details.diastolicBp === undefined && val >= 30 && val <= 160) {
            details.diastolicBp = Math.round(val);
          }
          if (m.type === 11 && result.restingHr === undefined && val >= 30) {
            result.restingHr = Math.round(val);
          }
        }
      }
    }
  }

  details.history7d = Array.from(historyMap.values());
  result.withingsDetails = details;
  return result;
}
