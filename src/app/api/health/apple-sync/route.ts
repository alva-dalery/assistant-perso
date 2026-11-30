import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

const LOCAL_FILE = path.join(process.cwd(), ".data", "apple-health-latest.json");

export interface AppleSyncPayload {
  sleepScore?: number;
  sleepHours?: number;
  restingHr?: number;
  hrv?: number;
  steps?: number;
  weightKg?: number;
  syncedAt: string;
}

let inMemoryLatest: AppleSyncPayload | null = null;

async function readLatest(): Promise<AppleSyncPayload | null> {
  if (inMemoryLatest) return inMemoryLatest;
  try {
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    const parsed = JSON.parse(raw) as AppleSyncPayload;
    inMemoryLatest = parsed;
    return parsed;
  } catch {
    return null;
  }
}

async function writeLatest(payload: AppleSyncPayload): Promise<void> {
  inMemoryLatest = payload;
  try {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, JSON.stringify(payload, null, 2), "utf8");
  } catch {
    // Lecture/écriture disque indisponible en serverless read-only : on garde en mémoire
  }
}

export async function GET() {
  const latest = await readLatest();
  return NextResponse.json({ ok: true, data: latest });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const toNum = (v: unknown) => {
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const payload: AppleSyncPayload = {
      sleepScore: toNum(body.sleepScore),
      sleepHours: toNum(body.sleepHours),
      restingHr: toNum(body.restingHr),
      hrv: toNum(body.hrv),
      steps: toNum(body.steps),
      weightKg: toNum(body.weightKg),
      syncedAt: new Date().toISOString(),
    };

    await writeLatest(payload);
    return NextResponse.json({ ok: true, data: payload });
  } catch {
    return NextResponse.json(
      { error: "Payload JSON invalide pour la synchronisation Apple Santé." },
      { status: 400 }
    );
  }
}
