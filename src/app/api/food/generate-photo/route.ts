import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function slugifyProduct(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function cleanQueryWords(raw: string, maxWords: number): string {
  const stop = new Set([
    "de",
    "du",
    "des",
    "au",
    "aux",
    "a",
    "à",
    "et",
    "en",
    "la",
    "le",
    "les",
    "d",
    "l",
  ]);
  return raw
    .replace(/\([^)]*\)/g, " ")
    .replace(/[&/'’]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !stop.has(w.toLowerCase()))
    .slice(0, maxWords)
    .join(" ");
}

async function generateWithGemini(prompt: string, apiKey: string): Promise<Buffer | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: "1:1" },
        }),
        signal: AbortSignal.timeout(20_000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string }>;
    };
    const b64 = data.predictions?.[0]?.bytesBase64Encoded;
    return b64 ? Buffer.from(b64, "base64") : null;
  } catch {
    return null;
  }
}

async function fetchBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "AssistantPerso/1.0 (https://github.com/alva-dalery/assistant-perso)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function fetchFromOpenFoodFacts(name: string): Promise<Buffer | null> {
  const queries = Array.from(
    new Set([cleanQueryWords(name, 4), cleanQueryWords(name, 2), cleanQueryWords(name, 1)].filter(Boolean))
  );

  for (const q of queries) {
    try {
      const url = new URL("https://search.openfoodfacts.org/search");
      url.searchParams.set("q", q);
      url.searchParams.set("page_size", "5");
      url.searchParams.set("langs", "fr");
      url.searchParams.set("fields", "image_front_small_url,image_front_url");

      const res = await fetch(url.toString(), {
        headers: {
          "User-Agent": "AssistantPerso/1.0 (https://github.com/alva-dalery/assistant-perso)",
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        hits?: Array<{ image_front_small_url?: string; image_front_url?: string }>;
      };
      for (const hit of data.hits ?? []) {
        const imgUrl = hit.image_front_small_url || hit.image_front_url;
        if (!imgUrl) continue;
        const buf = await fetchBuffer(imgUrl);
        if (buf) return buf;
      }
    } catch {
      // try next query
    }
  }
  return null;
}

async function fetchFromWikipedia(name: string): Promise<Buffer | null> {
  const q = cleanQueryWords(name, 2);
  if (!q) return null;
  try {
    const url = new URL("https://fr.wikipedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("generator", "search");
    url.searchParams.set("gsrsearch", `${q} aliment`);
    url.searchParams.set("gsrlimit", "3");
    url.searchParams.set("prop", "pageimages");
    url.searchParams.set("pithumbsize", "400");
    url.searchParams.set("format", "json");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "AssistantPerso/1.0 (https://github.com/alva-dalery/assistant-perso)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
    };
    const pages = Object.values(data.query?.pages ?? {});
    for (const page of pages) {
      if (page.thumbnail?.source) {
        const buf = await fetchBuffer(page.thumbnail.source);
        if (buf) return buf;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function POST(request: Request) {
  let body: { name?: string };
  try {
    body = (await request.json()) as { name?: string };
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Nom du produit requis." }, { status: 400 });
  }

  const slug = slugifyProduct(name) || `produit-${Date.now()}`;
  const fileName = `${slug}.jpg`;
  const foodDir = path.join(process.cwd(), "public", "food");
  const filePath = path.join(foodDir, fileName);
  const publicUrl = `/food/${fileName}`;

  // Retourner immédiatement si la photo existe déjà sur disque
  try {
    await fs.access(filePath);
    return NextResponse.json({ imageUrl: publicUrl, cached: true });
  } catch {
    // Le fichier n'existe pas encore
  }

  const cleanName = name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const prompt = `Realistic studio product photograph of ${cleanName}, isolated on a pure solid #FFFFFF white background, clean cutout style, soft natural studio lighting, no text, no watermark`;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  let imageBuffer = geminiKey ? await generateWithGemini(prompt, geminiKey) : null;

  // Priorité aux photos d'aliments bruts sans marque ni emballage (Wikipédia / Wikimedia)
  if (!imageBuffer) {
    imageBuffer = await fetchFromWikipedia(name);
  }
  if (!imageBuffer) {
    imageBuffer = await fetchFromOpenFoodFacts(name);
  }

  if (!imageBuffer) {
    return NextResponse.json(
      { error: "Aucune photo trouvée pour ce produit." },
      { status: 404 }
    );
  }

  // Sauvegarde dans public/food/<slug>.jpg si le système de fichiers est accessible en écriture
  try {
    await fs.mkdir(foodDir, { recursive: true });
    await fs.writeFile(filePath, imageBuffer);
    return NextResponse.json({ imageUrl: publicUrl, cached: false });
  } catch {
    const dataUrl = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`;
    return NextResponse.json({ imageUrl: dataUrl, cached: false });
  }
}
