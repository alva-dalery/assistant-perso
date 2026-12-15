import { NextResponse } from "next/server";
import type { MediaKind, MediaPlatform } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

function isPrivateHost(hostname: string): boolean {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
        host === "localhost" ||
        host === "::1" ||
        host === "0.0.0.0" ||
        host.endsWith(".local") ||
        host.endsWith(".internal")
    ) {
        return true;
    }
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return true;
    const match172 = host.match(/^172\.(\d+)\./);
    if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
    if (/^(fe80:|fc|fd)/i.test(host)) return true;
    return false;
}

function parsePublicUrl(raw: string): URL | null {
    try {
        const url = new URL(raw.trim());
        if (url.protocol !== "https:" && url.protocol !== "http:") return null;
        if (!url.hostname || isPrivateHost(url.hostname)) return null;
        return url;
    } catch {
        return null;
    }
}

function detectPlatform(url: URL): MediaPlatform {
    const host = url.hostname.toLowerCase();
    if (
        host === "youtu.be" ||
        host.endsWith("youtube.com") ||
        host.endsWith("youtube-nocookie.com")
    ) {
        return "youtube";
    }
    if (host.endsWith("arte.tv")) return "arte";
    if (host.endsWith("france.tv") || host.endsWith("francetvinfo.fr")) return "francetv";
    if (host.endsWith("tf1.fr")) return "tf1";
    return "autre";
}

function extractYouTubeId(url: URL): string | null {
    const host = url.hostname.toLowerCase();
    if (host === "youtu.be") {
        const id = url.pathname.split("/").filter(Boolean)[0];
        return id || null;
    }
    const v = url.searchParams.get("v");
    if (v) return v;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length >= 2 && ["shorts", "live", "embed", "v"].includes(parts[0])) {
        return parts[1];
    }
    return null;
}

function decodeHtmlEntities(text: string): string {
    return text
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&nbsp;/gi, " ")
        .replace(/&#(\d+);/g, (_m, code: string) => {
            const n = Number(code);
            return Number.isFinite(n) ? String.fromCodePoint(n) : "";
        })
        .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
            const n = Number.parseInt(hex, 16);
            return Number.isFinite(n) ? String.fromCodePoint(n) : "";
        })
        .trim();
}

function extractMetaContent(html: string, keys: string[]): string | null {
    const metaTags = html.match(/<meta\s+[^>]*>/gi) ?? [];
    for (const key of keys) {
        const lowerKey = key.toLowerCase();
        for (const tag of metaTags) {
            const attrMatch = tag.match(
                /(?:property|name|itemprop)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i
            );
            const attrValue = (attrMatch?.[1] ?? attrMatch?.[2] ?? attrMatch?.[3] ?? "").toLowerCase();
            if (attrValue !== lowerKey) continue;
            const contentMatch = tag.match(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
            const rawContent = contentMatch?.[1] ?? contentMatch?.[2] ?? "";
            if (rawContent.trim()) {
                return decodeHtmlEntities(rawContent);
            }
        }
    }
    return null;
}

function extractTitleTag(html: string): string | null {
    const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!match?.[1]) return null;
    const cleaned = decodeHtmlEntities(match[1].replace(/\s+/g, " "));
    return cleaned || null;
}

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanPlatformTitle(
    title: string | null,
    options?: { url?: URL; siteName?: string | null }
): string | null {
    if (!title) return null;
    let cleaned = title
        .replace(
            /\s*\(\s*(?:voir\s+|regarder\s+)?(?:en\s+replay|replay|en\s+streaming|streaming|vf|vostfr|documentaires?|reportages?|séries?|films?|vidéos?)\s*\)/gi,
            ""
        )
        .replace(/\s+(?:voir\s+|regarder\s+)?(?:en\s+replay|en\s+streaming)(?=\s*[|\-–:]|\s*$)/gi, "")
        // Retirer l'année entre parenthèses/crochets en fin de titre (ex. "The Drama (2026)")
        .replace(/\s*[\(\[]\s*(?:19\d{2}|20\d{2})\s*[\)\]]\s*$/g, "")
        .trim();

    const siteTokens: string[] = [];
    if (options?.siteName?.trim()) {
        siteTokens.push(options.siteName.trim());
    }
    if (options?.url) {
        const host = options.url.hostname.toLowerCase().replace(/^www\./, "");
        const mainLabel = host.split(".")[0];
        if (mainLabel && mainLabel.length >= 2) {
            siteTokens.push(mainLabel);
        }
        if (host && host.length >= 4) {
            siteTokens.push(host);
        }
    }

    const staticPattern =
        "(?:ARTE|arte\\.tv|France TV|france\\.tv|France Télévisions|TF1\\+|TF1|YouTube|Documentaires?|Reportages?|Séries?|Films?|Vidéos?|Replays?|Streaming(?:\\s+VF|\\s+VOSTFR)?)";
    const dynamicPattern =
        siteTokens.length > 0
            ? `(?:${siteTokens.map((t) => escapeRegex(t)).join("|")}|${staticPattern})`
            : staticPattern;

    const leadingSiteRegex = new RegExp(`^${dynamicPattern}\\s*[|\\-–:·]\\s*`, "i");
    const trailingSiteRegex = new RegExp(`\\s*[|\\-–:·]\\s*${dynamicPattern}\\s*$`, "i");

    for (let i = 0; i < 4; i += 1) {
        const next = cleaned
            .replace(leadingSiteRegex, "")
            .replace(trailingSiteRegex, "")
            .replace(/\s*[\(\[]\s*(?:19\d{2}|20\d{2})\s*[\)\]]\s*$/g, "")
            .replace(/\s*[|\-–:]\s*$/, "")
            .trim();
        if (next === cleaned) break;
        cleaned = next;
    }
    return cleaned || title.trim();
}

function formatSeconds(totalSeconds: number): string | null {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;
    const rounded = Math.round(totalSeconds);
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const seconds = rounded % 60;
    if (hours > 0) {
        return minutes > 0 ? `${hours}h${String(minutes).padStart(2, "0")}` : `${hours}h`;
    }
    if (minutes > 0) {
        return `${minutes} min`;
    }
    return `${seconds} s`;
}

function formatDuration(raw: string | number | null | undefined): string | null {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === "number") return formatSeconds(raw);
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
        return formatSeconds(Number(trimmed));
    }
    const iso = trimmed.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
    if (iso) {
        const days = Number(iso[1] ?? 0);
        const hours = Number(iso[2] ?? 0);
        const mins = Number(iso[3] ?? 0);
        const secs = Number(iso[4] ?? 0);
        return formatSeconds(days * 86400 + hours * 3600 + mins * 60 + secs);
    }
    return null;
}

function formatReleaseDate(raw: string | null | undefined, yearOnlyMode = false): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const fullDate = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (fullDate) {
        return yearOnlyMode ? fullDate[1] : `${fullDate[3]}/${fullDate[2]}/${fullDate[1]}`;
    }
    const yearOnly = trimmed.match(/\b(19\d{2}|20\d{2})\b/);
    if (yearOnly) {
        return yearOnly[1];
    }
    return null;
}

function extractReleaseYearFromHtml(
    html: string,
    title?: string | null,
    description?: string | null
): string | null {
    const textSources = [title ?? "", description ?? ""].join(" ");
    const explicitTextMatch = textSources.match(
        /(?:ann[ée]e(?:\s+de\s+(?:sortie|production))?|sortie(?:\s+en)?|produit\s+en|r[ée]alis[ée]\s+en)\s*:?\s*(19\d{2}|20\d{2})/i
    );
    if (explicitTextMatch) return explicitTextMatch[1];

    const parenYear = textSources.match(/\(\s*(19\d{2}|20\d{2})\s*\)/);
    if (parenYear) return parenYear[1];

    const jsonYearMatch = html.match(
        /"(?:productionYear|releaseYear|release_year|year|annee)"\s*:\s*"?(19\d{2}|20\d{2})"?/i
    );
    if (jsonYearMatch) return jsonYearMatch[1];

    return null;
}

function extractTitleFromUrlSlug(url: URL): string | null {
    const segments = url.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
    for (let i = segments.length - 1; i >= 0; i -= 1) {
        const seg = segments[i]
            .replace(/\.(html?|php|aspx?)$/i, "")
            .replace(/^(?:[a-z0-9]{4,}-\d+|\d+-[a-z0-9]+)$/i, "")
            .trim();
        if (!seg || /^\d+$/.test(seg) || seg.length < 3) continue;
        if (["films", "series", "documentaires", "videos", "watch", "replay", "fr", "en"].includes(seg.toLowerCase())) {
            continue;
        }
        const cleaned = decodeURIComponent(seg)
            .replace(/[-_]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (cleaned.length >= 3) {
            return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        }
    }
    return null;
}

async function lookupMovieInItunes(
    title: string,
    kind: MediaKind
): Promise<{ title: string | null; author: string | null; year: string | null; imageUrl: string | null }> {
    try {
        const media = kind === "serie" ? "tvShow" : "movie";
        const res = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&media=${media}&country=fr&limit=3`,
            { cache: "no-store", signal: AbortSignal.timeout(5000) }
        );
        if (!res.ok) return { title: null, author: null, year: null, imageUrl: null };
        const data = (await res.json()) as {
            results?: Array<{
                trackName?: string;
                collectionName?: string;
                artistName?: string;
                releaseDate?: string;
                artworkUrl100?: string;
            }>;
        };
        const results = data.results ?? [];
        if (results.length === 0) return { title: null, author: null, year: null, imageUrl: null };

        const targetNorm = normalizeForMatch(title);
        const best =
            results.find((r) => {
                const candidate = normalizeForMatch(r.trackName ?? r.collectionName ?? "");
                return candidate === targetNorm || candidate.includes(targetNorm) || targetNorm.includes(candidate);
            }) ?? results[0];

        const artwork = best.artworkUrl100
            ? best.artworkUrl100.replace("100x100", "600x600")
            : null;
        const year = best.releaseDate ? best.releaseDate.slice(0, 4) : null;
        return {
            title: best.trackName ?? best.collectionName ?? null,
            author: best.artistName ?? null,
            year: year && /^(19\d{2}|20\d{2})$/.test(year) ? year : null,
            imageUrl: artwork,
        };
    } catch {
        return { title: null, author: null, year: null, imageUrl: null };
    }
}

async function isReachableImage(url: string): Promise<boolean> {
    try {
        const res = await fetch(url, {
            method: "GET",
            redirect: "follow",
            cache: "no-store",
            headers: {
                Accept: "image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8",
                "User-Agent":
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            },
            signal: AbortSignal.timeout(2500),
        });
        if (!res.ok) return false;
        const ct = (res.headers.get("content-type") ?? "").toLowerCase();
        if (!ct.startsWith("image/")) return false;
        const buf = await res.arrayBuffer();
        return buf.byteLength >= 500;
    } catch {
        return false;
    }
}

async function lookupPosterDuckDuckGo(title: string, year?: string | null): Promise<string | null> {
    try {
        const q = year ? `${title} ${year} affiche film` : `${title} affiche film`;
        const pageRes = await fetch(
            `https://duckduckgo.com/?q=${encodeURIComponent(q)}&iax=images&ia=images`,
            {
                headers: {
                    "User-Agent":
                        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                    "Accept-Language": "fr-FR,fr;q=0.9",
                },
                signal: AbortSignal.timeout(5000),
            }
        );
        if (!pageRes.ok) return null;
        const pageHtml = await pageRes.text();
        const vqd = pageHtml.match(/vqd=["']?([0-9-]+)["']?/)?.[1];
        if (!vqd) return null;

        const imgRes = await fetch(
            `https://duckduckgo.com/i.js?l=fr-fr&o=json&q=${encodeURIComponent(q)}&vqd=${encodeURIComponent(vqd)}&f=,,,&p=1`,
            {
                headers: {
                    "User-Agent":
                        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                    Referer: "https://duckduckgo.com/",
                },
                signal: AbortSignal.timeout(5000),
            }
        );
        if (!imgRes.ok) return null;
        const data = (await imgRes.json()) as {
            results?: Array<{ image?: string; width?: number; height?: number }>;
        };
        const candidates = (data.results ?? [])
            .map((r) => r.image)
            .filter((u): u is string => typeof u === "string" && /^https?:\/\//i.test(u))
            .slice(0, 8);

        for (const candidate of candidates) {
            if (await isReachableImage(candidate)) {
                return candidate;
            }
        }
        return null;
    } catch {
        return null;
    }
}

async function lookupYearInWikipedia(title: string, kind: MediaKind): Promise<string | null> {
    try {
        const suffix = kind === "serie" ? "série télévisée" : "film";
        const res = await fetch(
            `https://fr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
                `${title} ${suffix}`
            )}&format=json&srlimit=3`,
            { cache: "no-store", signal: AbortSignal.timeout(4000) }
        );
        if (!res.ok) return null;
        const data = (await res.json()) as {
            query?: { search?: Array<{ title?: string; snippet?: string }> };
        };
        for (const item of data.query?.search ?? []) {
            const text = `${item.title ?? ""} ${(item.snippet ?? "").replace(/<[^>]+>/g, " ")}`;
            const explicit = text.match(
                /(?:film|s[ée]rie|documentaire)[^.]{0,60}?\b(19\d{2}|20\d{2})\b/i
            );
            if (explicit) return explicit[1];
            const anyYear = text.match(/\b(19\d{2}|20\d{2})\b/);
            if (anyYear) return anyYear[1];
        }
        return null;
    } catch {
        return null;
    }
}

function extractJsonLd(html: string): {
    title: string | null;
    imageUrl: string | null;
    author: string | null;
    duration: string | null;
    releaseDate: string | null;
    ldTypes: string[];
    genres: string[];
} {
    const scripts = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    let title: string | null = null;
    let imageUrl: string | null = null;
    let author: string | null = null;
    let duration: string | null = null;
    let releaseDate: string | null = null;
    const ldTypes: string[] = [];
    const genres: string[] = [];

    const visit = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
            for (const item of node) visit(item);
            return;
        }
        const obj = node as Record<string, unknown>;
        if (typeof obj["@type"] === "string") {
            ldTypes.push(obj["@type"].toLowerCase());
        } else if (Array.isArray(obj["@type"])) {
            for (const t of obj["@type"]) {
                if (typeof t === "string") ldTypes.push(t.toLowerCase());
            }
        }
        if (typeof obj.genre === "string") {
            genres.push(obj.genre);
        } else if (Array.isArray(obj.genre)) {
            for (const g of obj.genre) {
                if (typeof g === "string") genres.push(g);
            }
        }
        if (!title) {
            const candidate = obj.headline ?? obj.name;
            if (typeof candidate === "string" && candidate.trim()) {
                title = decodeHtmlEntities(candidate);
            }
        }
        if (!imageUrl) {
            const thumb = obj.thumbnailUrl ?? obj.image;
            if (typeof thumb === "string" && thumb.trim()) {
                imageUrl = thumb.trim();
            } else if (Array.isArray(thumb) && typeof thumb[0] === "string") {
                imageUrl = thumb[0].trim();
            } else if (thumb && typeof thumb === "object" && typeof (thumb as { url?: unknown }).url === "string") {
                imageUrl = ((thumb as { url: string }).url).trim();
            }
        }
        if (!author) {
            const auth = obj.author ?? obj.creator ?? obj.publisher;
            if (typeof auth === "string" && auth.trim()) {
                author = decodeHtmlEntities(auth);
            } else if (auth && typeof auth === "object" && typeof (auth as { name?: unknown }).name === "string") {
                author = decodeHtmlEntities((auth as { name: string }).name);
            }
        }
        if (!duration && (typeof obj.duration === "string" || typeof obj.duration === "number")) {
            duration = formatDuration(obj.duration);
        }
        if (!releaseDate) {
            const released = obj.uploadDate ?? obj.datePublished ?? obj.dateCreated;
            if (typeof released === "string") {
                releaseDate = formatReleaseDate(released);
            } else if (
                obj.releasedEvent &&
                typeof obj.releasedEvent === "object" &&
                typeof (obj.releasedEvent as { startDate?: unknown }).startDate === "string"
            ) {
                releaseDate = formatReleaseDate((obj.releasedEvent as { startDate: string }).startDate);
            }
        }
        if (obj["@graph"]) visit(obj["@graph"]);
    };

    for (const match of scripts) {
        try {
            const parsed = JSON.parse(match[1]);
            visit(parsed);
        } catch {
            // JSON-LD invalide ignoré
        }
    }
    return { title, imageUrl, author, duration, releaseDate, ldTypes, genres };
}

function normalizeForMatch(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

const KNOWN_REPORTAGE_SHOWS: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /\bcash[\s-]+investigation\b/i, label: "Cash Investigation" },
    { pattern: /\boff[\s-]+investigation\b/i, label: "Off Investigation" },
    { pattern: /\benvoy[eé][\s-]+sp[eé]cial\b/i, label: "Envoyé spécial" },
    { pattern: /\bcompl[eé]ment[\s-]+d['’\s-]?enqu[eê]te\b/i, label: "Complément d'enquête" },
    { pattern: /\bzone[\s-]+interdite\b/i, label: "Zone interdite" },
    { pattern: /\bsept[\s-]+(?:a|à)[\s-]+huit\b/i, label: "Sept à huit" },
    { pattern: /\b66[\s-]+minutes\b/i, label: "66 minutes" },
    { pattern: /\benqu[eê]te[\s-]+exclusive\b/i, label: "Enquête exclusive" },
    { pattern: /\bpi[eè]ces[\s-]+(?:a|à)[\s-]+conviction\b/i, label: "Pièces à conviction" },
    { pattern: /\bsur[\s-]+le[\s-]+front\b/i, label: "Sur le front" },
    { pattern: /\bsecrets[\s-]+d['’\s-]?histoire\b/i, label: "Secrets d'histoire" },
    { pattern: /\bcapital\b/i, label: "Capital" },
];

function formatProgramSlug(slug: string): string {
    return slug
        .split("-")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function stripShowFromTitle(title: string | null, showName: string): string | null {
    if (!title) return null;
    const escaped = escapeRegex(showName);
    const leading = new RegExp(`^${escaped}\\s*[|\\-–:·]\\s*`, "i");
    const trailing = new RegExp(`\\s*[|\\-–:·]\\s*${escaped}$`, "i");
    const stripped = title.replace(leading, "").replace(trailing, "").trim();
    return stripped || title;
}

const GENERIC_CHANNEL_REGEX =
    /^(arte|arte\.tv|france\s*tv|france\.tv|france t[ée]l[ée]visions|tf1\+?|youtube)$/i;

function extractReportageProgram(params: {
    url: URL;
    title: string | null;
    author?: string | null;
    kind: MediaKind;
}): { program: string | null; cleanedTitle: string | null } {
    const title = params.title?.trim() || null;
    if (params.kind !== "reportage" && params.kind !== "documentaire") {
        return { program: null, cleanedTitle: title };
    }

    const haystack = `${params.url.pathname} ${title ?? ""} ${params.author ?? ""}`;
    for (const show of KNOWN_REPORTAGE_SHOWS) {
        if (show.pattern.test(haystack)) {
            return {
                program: show.label,
                cleanedTitle: stripShowFromTitle(title, show.label),
            };
        }
    }

    const franceTvMatch = params.url.pathname.match(/^\/france-\d+\/([a-z0-9-]+)\//i);
    if (franceTvMatch?.[1]) {
        const formatted = formatProgramSlug(franceTvMatch[1]);
        return {
            program: formatted,
            cleanedTitle: stripShowFromTitle(title, formatted),
        };
    }

    const trimmedAuthor = params.author?.trim();
    if (trimmedAuthor && !GENERIC_CHANNEL_REGEX.test(trimmedAuthor)) {
        return {
            program: trimmedAuthor,
            cleanedTitle: stripShowFromTitle(title, trimmedAuthor),
        };
    }

    if (title) {
        const prefixMatch = title.match(/^([^|\-–·]{3,42})\s*[|\-–·]\s*(.+)$/);
        if (prefixMatch?.[1] && prefixMatch[2]) {
            return {
                program: prefixMatch[1].trim(),
                cleanedTitle: prefixMatch[2].trim(),
            };
        }
    }

    return { program: null, cleanedTitle: title };
}

function detectMediaKind(params: {
    url: URL;
    platform: MediaPlatform;
    title?: string | null;
    author?: string | null;
    description?: string | null;
    ogType?: string | null;
    ldTypes?: string[];
    genres?: string[];
}): MediaKind {
    const path = normalizeForMatch(params.url.pathname);
    const ogType = (params.ogType ?? "").toLowerCase();
    const ldTypes = params.ldTypes ?? [];
    const text = normalizeForMatch(
        [params.title, params.author, params.description, ...(params.genres ?? [])]
            .filter(Boolean)
            .join(" ")
    );

    // 1. Chemin URL explicite (ARTE, France TV, TF1+)
    if (/\/(reportages?|enquetes?)\b/.test(path)) return "reportage";
    if (/\/(documentaires?|docs?)\b/.test(path)) return "documentaire";
    if (/\/(series?|saison-|episode-)\b/.test(path)) return "serie";
    if (/\/(films?|cinema)\b/.test(path)) return "film";

    // 2. Métadonnées structurées (JSON-LD / OpenGraph)
    if (ldTypes.some((t) => t.includes("reportage"))) return "reportage";
    if (ldTypes.some((t) => t.includes("documentary"))) return "documentaire";
    if (
        ldTypes.some((t) => t === "tvseries" || t === "tvseason" || t === "tvepisode") ||
        ogType === "video.tv_show" ||
        ogType === "video.episode"
    ) {
        return "serie";
    }
    if (ldTypes.some((t) => t === "movie") || ogType === "video.movie") return "film";

    // 3. Indices dans le titre, la description ou le genre
    if (
        /\b(reportage|envoye special|complement d'enquete|cash investigation|off investigation|zone interdite|sept a huit|66 minutes|enquete exclusive)\b/.test(
            text
        )
    ) {
        return "reportage";
    }
    if (/\b(documentaire|documentary|docu)\b/.test(text)) {
        return "documentaire";
    }
    if (
        /\b(mini-serie|serie|saison\s*\d+|episode\s*\d+|s\d{1,2}e\d{1,2})\b/.test(text)
    ) {
        return "serie";
    }
    if (
        /\b(film complet|long metrage|court metrage|bande-annonce|cinema)\b/.test(text) ||
        (params.platform !== "youtube" && /\bfilm\b/.test(text))
    ) {
        return "film";
    }

    return "video";
}

function detectFranceTvPartnerPlatform(html: string): MediaPlatform | null {
    // 1. SVG officiel du bloc chaîne à côté du titre (ex. <svg ... data-type="channel">...#arte)
    const channelSvgMatch = html.match(
        /<svg[^>]*data-type=["']channel["'][^>]*>[\s\S]{0,400}?#([a-z0-9_-]+)/i
    );
    const svgChannel = channelSvgMatch?.[1]?.toLowerCase();
    if (svgChannel === "arte") return "arte";

    // 2. Payload Next.js / dataLayer ("channel":"arte" ou \"channel\":\"arte\")
    if (
        /(?:\\?"channel\\?")\s*:\s*(?:\\?"arte\\?")/i.test(html) &&
        /(?:\\?"channelType\\?"|\\?"channel_type\\?")\s*:\s*(?:\\?"partenaire\\?")/i.test(html)
    ) {
        return "arte";
    }

    return null;
}

function extractTf1LandscapeImage(html: string): string | null {
    const landscapeMatch = html.match(
        /https:\/\/photos\.tf1\.fr\/[^"'\s<>\\]*program-card-landscape[^"'\s<>\\]*\.(?:jpg|jpeg|webp|png)/i
    );
    if (landscapeMatch?.[0]) return landscapeMatch[0];

    const backgroundMatch = html.match(
        /https:\/\/photos\.tf1\.fr\/(?:1280\/720|640\/360)\/[^"'\s<>\\]*background-(?:ott|tv)[^"'\s<>\\]*\.(?:jpg|jpeg|webp|png)/i
    );
    if (backgroundMatch?.[0]) return backgroundMatch[0];

    return null;
}

function resolveMaybeRelativeUrl(candidate: string | null, base: URL): string | null {
    if (!candidate) return null;
    try {
        const resolved = new URL(candidate, base);
        if (resolved.protocol !== "https:" && resolved.protocol !== "http:") return null;
        if (isPrivateHost(resolved.hostname)) return null;
        return resolved.toString();
    } catch {
        return null;
    }
}

export async function GET(request: Request) {
    const rawUrl = new URL(request.url).searchParams.get("url") ?? "";
    if (!rawUrl.trim()) {
        return NextResponse.json({ error: "Paramètre url manquant." }, { status: 400 });
    }

    const parsed = parsePublicUrl(rawUrl);
    if (!parsed) {
        return NextResponse.json({ error: "URL invalide ou non autorisée." }, { status: 400 });
    }

    const platform = detectPlatform(parsed);

    // 1. YouTube : oEmbed officiel + page watch pour durée et date de diffusion
    if (platform === "youtube") {
        const videoId = extractYouTubeId(parsed);
        const fallbackThumb = videoId
            ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`
            : null;

        const fetchOembed = async () => {
            try {
                const oembedRes = await fetch(
                    `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.toString())}&format=json`,
                    {
                        cache: "no-store",
                        signal: AbortSignal.timeout(7000),
                    }
                );
                if (!oembedRes.ok) return null;
                return (await oembedRes.json()) as {
                    title?: string;
                    author_name?: string;
                    thumbnail_url?: string;
                };
            } catch {
                return null;
            }
        };

        const fetchYouTubeMeta = async (): Promise<{
            duration: string | null;
            releaseDate: string | null;
        }> => {
            try {
                const pageRes = await fetch(parsed.toString(), {
                    redirect: "follow",
                    cache: "no-store",
                    headers: {
                        "User-Agent":
                            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
                        Cookie: "CONSENT=YES+cb.20210328-17-p0.fr+FX+111",
                    },
                    signal: AbortSignal.timeout(6000),
                });
                if (!pageRes.ok) return { duration: null, releaseDate: null };
                const html = (await pageRes.text()).slice(0, 1_200_000);

                const rawDuration =
                    extractMetaContent(html, ["duration"]) ??
                    html.match(/"lengthSeconds"\s*:\s*"(\d+)"/)?.[1] ??
                    null;
                const rawDate =
                    extractMetaContent(html, ["uploadDate", "datePublished"]) ??
                    html.match(/"publishDate"\s*:\s*"([^"]+)"/)?.[1] ??
                    html.match(/"uploadDate"\s*:\s*"([^"]+)"/)?.[1] ??
                    null;

                return {
                    duration: formatDuration(rawDuration),
                    releaseDate: formatReleaseDate(rawDate),
                };
            } catch {
                return { duration: null, releaseDate: null };
            }
        };

        const [oembed, ytMeta] = await Promise.all([fetchOembed(), fetchYouTubeMeta()]);
        const title = oembed?.title?.trim() || null;
        const author = oembed?.author_name?.trim() || null;
        const imageUrl = oembed?.thumbnail_url?.trim() || fallbackThumb;
        const ytKind = detectMediaKind({ url: parsed, platform, title, author });
        const ytReportage = extractReportageProgram({
            url: parsed,
            title,
            author,
            kind: ytKind,
        });

        return NextResponse.json({
            platform,
            kind: ytKind,
            program: ytReportage.program,
            title: ytReportage.cleanedTitle,
            author,
            imageUrl,
            duration: ytMeta.duration,
            releaseDate: ytMeta.releaseDate,
            blocked: !title && !imageUrl,
        });
    }

    // 2. ARTE, France TV, TF1+, et autres plateformes : lecture des balises OpenGraph
    try {
        const response = await fetch(parsed.toString(), {
            redirect: "follow",
            cache: "no-store",
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
            },
            signal: AbortSignal.timeout(9000),
        });

        if (!response.ok) {
            const fallbackKind = detectMediaKind({ url: parsed, platform });
            const slugTitle = extractTitleFromUrlSlug(parsed);
            if (slugTitle) {
                const itunes = await lookupMovieInItunes(slugTitle, fallbackKind);
                const [poster, wikiYear] = await Promise.all([
                    itunes.imageUrl
                        ? Promise.resolve(itunes.imageUrl)
                        : lookupPosterDuckDuckGo(itunes.title ?? slugTitle),
                    itunes.year
                        ? Promise.resolve(itunes.year)
                        : lookupYearInWikipedia(itunes.title ?? slugTitle, fallbackKind),
                ]);
                if (itunes.title || poster || wikiYear) {
                    return NextResponse.json({
                        platform,
                        kind: fallbackKind,
                        title: itunes.title ?? slugTitle,
                        author: itunes.author,
                        imageUrl: poster,
                        releaseDate: wikiYear,
                        blocked: false,
                    });
                }
            }
            return NextResponse.json({
                platform,
                kind: fallbackKind,
                title: null,
                author: null,
                imageUrl: null,
                blocked: true,
            });
        }

        const contentType = response.headers.get("content-type") ?? "";
        if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
            return NextResponse.json({
                platform,
                kind: detectMediaKind({ url: parsed, platform }),
                title: null,
                author: null,
                imageUrl: null,
                blocked: true,
            });
        }

        // On ne lit que le début de la page (<head> + JSON-LD éventuel)
        const fullHtml = await response.text();
        const html = fullHtml.slice(0, 260_000);
        const resolvedPlatform: MediaPlatform =
            platform === "francetv"
                ? detectFranceTvPartnerPlatform(fullHtml) ?? platform
                : platform;
        const jsonLd = extractJsonLd(html);
        const ogSiteName = extractMetaContent(html, ["og:site_name"]);
        const rawTitle =
            extractMetaContent(html, ["og:title", "twitter:title"]) ??
            jsonLd.title ??
            extractTitleTag(html);
        const ogTitle = cleanPlatformTitle(rawTitle, { url: parsed, siteName: ogSiteName });
        const ogDescription = extractMetaContent(html, [
            "og:description",
            "description",
            "twitter:description",
        ]);
        const ogType = extractMetaContent(html, ["og:type"]);
        const rawImage =
            (platform === "tf1" ? extractTf1LandscapeImage(html) : null) ??
            extractMetaContent(html, [
                "og:image",
                "og:image:secure_url",
                "twitter:image",
                "twitter:image:src",
            ]) ??
            jsonLd.imageUrl;
        let imageUrl = resolveMaybeRelativeUrl(rawImage, parsed);
        let author =
            extractMetaContent(html, ["author", "og:site_name"]) ?? jsonLd.author;
        const duration =
            formatDuration(
                extractMetaContent(html, ["video:duration", "og:video:duration", "duration"])
            ) ?? jsonLd.duration;
        const kind = detectMediaKind({
            url: parsed,
            platform,
            title: rawTitle,
            author,
            description: ogDescription,
            ogType,
            ldTypes: jsonLd.ldTypes,
            genres: jsonLd.genres,
        });
        const resolvedKind: MediaKind =
            kind === "video" &&
            Boolean(rawTitle && /\(\s*(?:19\d{2}|20\d{2})\s*\)/.test(rawTitle))
                ? "film"
                : kind;
        const preferYearOnly = resolvedKind !== "video";
        let releaseDate =
            formatReleaseDate(
                extractMetaContent(html, [
                    "video:release_date",
                    "article:published_time",
                    "uploadDate",
                    "datePublished",
                    "pubdate",
                    "date",
                ]),
                preferYearOnly
            ) ??
            (preferYearOnly && jsonLd.releaseDate
                ? formatReleaseDate(jsonLd.releaseDate, true)
                : jsonLd.releaseDate) ??
            extractReleaseYearFromHtml(html, rawTitle, ogDescription);

        // Sur les sites de streaming génériques (ex. bodlav), on ignore l'image du lien
        // pour rechercher l'affiche officielle sur Internet par titre + année.
        if (platform === "autre" && (resolvedKind === "film" || resolvedKind === "serie")) {
            imageUrl = null;
        } else if (imageUrl && !(await isReachableImage(imageUrl))) {
            imageUrl = null;
        }

        // Si année de sortie ou affiche manquante (ou auteur générique type nom de plateforme),
        // on enrichit automatiquement via Apple iTunes puis DuckDuckGo Images.
        const genericAuthor =
            !author ||
            /^(arte|arte\.tv|france\s*tv|france\.tv|france t[ée]l[ée]visions|tf1\+?|youtube)$/i.test(
                author.trim()
            );
        const searchTitle = ogTitle ?? extractTitleFromUrlSlug(parsed);
        if (searchTitle && (!releaseDate || !imageUrl || genericAuthor)) {
            const itunes = await lookupMovieInItunes(searchTitle, resolvedKind);
            if (!releaseDate && itunes.year) {
                releaseDate = itunes.year;
            }
            if (!imageUrl && itunes.imageUrl) {
                imageUrl = itunes.imageUrl;
            }
            if (genericAuthor && itunes.author) {
                author = itunes.author;
            }
        }
        if (searchTitle && !imageUrl) {
            imageUrl = await lookupPosterDuckDuckGo(searchTitle, releaseDate);
        }
        if (searchTitle && !releaseDate && resolvedKind !== "video") {
            releaseDate = await lookupYearInWikipedia(searchTitle, resolvedKind);
        }

        const finalTitle = ogTitle ?? searchTitle;
        const reportageInfo = extractReportageProgram({
            url: parsed,
            title: finalTitle,
            author,
            kind: resolvedKind,
        });

        return NextResponse.json({
            platform: resolvedPlatform,
            siteName: ogSiteName?.trim() || null,
            kind: resolvedKind,
            program: reportageInfo.program,
            title: reportageInfo.cleanedTitle,
            author,
            imageUrl,
            duration,
            releaseDate,
            blocked: !ogTitle && !imageUrl,
        });
    } catch {
        return NextResponse.json({
            platform,
            kind: detectMediaKind({ url: parsed, platform }),
            title: null,
            author: null,
            imageUrl: null,
            blocked: true,
        });
    }
}
