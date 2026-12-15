"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    ArrowRight,
    BookOpen,
    CalendarDays,
    CalendarPlus,
    Check,
    ExternalLink,
    Film,
    Library,
    Link2,
    Loader2,
    MapPin,
    PenLine,
    Play,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import type {
    BookItem,
    CultureStatus,
    DriveVideoItem,
    DriveVideoKind,
    ExpoItem,
    MediaKind,
    MediaPlatform,
    MovieItem,
} from "@/types";
import { initialBooks, initialExpos, initialMovies } from "@/lib/initialCultureData";
import { initialDriveVideos } from "@/lib/driveVideosData";
import { coverSrc, lookupBook } from "@/lib/loanCovers";

const STORAGE_KEY = "assistantPerso.culture.v1";

const BOOK_STATUS_LABEL: Record<CultureStatus, string> = {
    wishlist: "À lire",
    reading: "En cours",
    owned: "Ma bibliothèque",
};

const MOVIE_STATUS_LABEL: Record<CultureStatus, string> = {
    wishlist: "À regarder",
    reading: "En cours",
    owned: "Déjà vu",
};

const MEDIA_KIND_LABEL: Record<MediaKind, string> = {
    film: "Film",
    serie: "Série",
    documentaire: "Documentaire",
    reportage: "Reportage",
    video: "Vidéo",
};

const MEDIA_PLATFORM_LABEL: Record<MediaPlatform, string> = {
    youtube: "YouTube",
    arte: "ARTE",
    francetv: "France TV",
    tf1: "TF1+",
    autre: "Autre",
};

const MEDIA_PLATFORM_STYLE: Record<MediaPlatform, string> = {
    youtube: "bg-red-600/90 text-white",
    arte: "bg-orange-500/95 text-white",
    francetv: "bg-sky-600/95 text-white",
    tf1: "bg-indigo-600/95 text-white",
    autre: "bg-slate-800/90 text-white",
};

function detectPlatformFromUrl(raw: string): MediaPlatform | undefined {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    try {
        const host = new URL(trimmed).hostname.toLowerCase();
        if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
            return "youtube";
        }
        if (host.endsWith("arte.tv")) return "arte";
        if (host.endsWith("france.tv") || host.endsWith("francetvinfo.fr")) return "francetv";
        if (host.endsWith("tf1.fr")) return "tf1";
        return "autre";
    } catch {
        return undefined;
    }
}

function extractSiteNameFromUrl(raw?: string): string | undefined {
    const trimmed = raw?.trim();
    if (!trimmed) return undefined;
    try {
        const host = new URL(trimmed).hostname.toLowerCase().replace(/^(?:www|m)\./, "");
        const main = host.split(".")[0];
        if (!main || main.length < 2) return undefined;
        return main.charAt(0).toUpperCase() + main.slice(1);
    } catch {
        return undefined;
    }
}

function getPlatformDisplayLabel(
    platform: MediaPlatform,
    movie?: Pick<MovieItem, "siteName" | "link">
): string {
    if (platform !== "autre") {
        return MEDIA_PLATFORM_LABEL[platform];
    }
    return (
        movie?.siteName?.trim() ||
        extractSiteNameFromUrl(movie?.link) ||
        MEDIA_PLATFORM_LABEL.autre
    );
}

const KNOWN_REPORTAGE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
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

function stripProgramFromTitle(title: string, program: string): string {
    const escaped = program.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const leading = new RegExp(`^${escaped}\\s*[|\\-–:·]\\s*`, "i");
    const trailing = new RegExp(`\\s*[|\\-–:·]\\s*${escaped}$`, "i");
    const stripped = title.replace(leading, "").replace(trailing, "").trim();
    return stripped || title;
}

function resolveReportageDisplay(movie: MovieItem): { program?: string; title: string } {
    const kind = movie.kind ?? "film";
    if (kind !== "reportage" && kind !== "documentaire") {
        return { title: movie.title };
    }

    const explicitProgram = movie.program?.trim();
    if (explicitProgram) {
        return {
            program: explicitProgram,
            title: stripProgramFromTitle(movie.title, explicitProgram),
        };
    }

    const haystack = `${movie.link ?? ""} ${movie.title} ${movie.director ?? ""}`;
    for (const show of KNOWN_REPORTAGE_PATTERNS) {
        if (show.pattern.test(haystack)) {
            return {
                program: show.label,
                title: stripProgramFromTitle(movie.title, show.label),
            };
        }
    }

    if (movie.link) {
        try {
            const pathname = new URL(movie.link).pathname;
            const franceTvMatch = pathname.match(/^\/france-\d+\/([a-z0-9-]+)\//i);
            if (franceTvMatch?.[1]) {
                const formatted = franceTvMatch[1]
                    .split("-")
                    .filter(Boolean)
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(" ");
                return {
                    program: formatted,
                    title: stripProgramFromTitle(movie.title, formatted),
                };
            }
        } catch {
            // URL invalide ignorée
        }
    }

    const director = movie.director?.trim();
    if (
        director &&
        !/^(arte|arte\.tv|france\s*tv|france\.tv|france t[ée]l[ée]visions|tf1\+?|youtube)$/i.test(
            director
        )
    ) {
        return {
            program: director,
            title: stripProgramFromTitle(movie.title, director),
        };
    }

    const prefixMatch = movie.title.match(/^([^|\-–·]{3,42})\s*[|\-–·]\s*(.+)$/);
    if (prefixMatch?.[1] && prefixMatch[2]) {
        return {
            program: prefixMatch[1].trim(),
            title: prefixMatch[2].trim(),
        };
    }

    return { title: movie.title };
}

function getPlatformBadgeStyle(platform: MediaPlatform, siteLabel?: string): string {
    if (platform === "autre" && siteLabel?.toLowerCase().includes("bodlav")) {
        return "bg-[#12B981] text-white";
    }
    return MEDIA_PLATFORM_STYLE[platform];
}

/** Logo officiel France TV (.tv) avec dégradés uniques par instance. */
const FranceTvOfficialLogo: React.FC<{ className?: string }> = ({
    className = "h-5 w-auto",
}) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const clipId = `ftv-a-${uid}`;
    const gradB = `ftv-b-${uid}`;
    const gradC = `ftv-c-${uid}`;
    const gradD = `ftv-d-${uid}`;
    const gradE = `ftv-e-${uid}`;

    return (
        <svg viewBox="0 31 122 66" aria-hidden="true" className={className}>
            <g clipPath={`url(#${clipId})`}>
                <path
                    fill={`url(#${gradB})`}
                    d="M121.86 45.717h-13.716L94.631 75.782 81.118 45.717H56.32V32H43.082v13.717H30.39V56.89h12.692v17.267c0 7.013 1.122 11.377 3.657 14.733 3.356 4.469 9.15 7.11 17.064 7.11a32.59 32.59 0 0 0 8.23-1.016l-2.03-11.173c-1.779.321-3.58.492-5.388.512-3.25 0-5.387-.918-6.703-2.438-1.122-1.325-1.626-3.153-1.626-6.2V56.89h16.252l17.519 38.094h9.14l22.663-49.267Z"
                />
                <path
                    fill={`url(#${gradC})`}
                    d="M13.457 83.81c7.431 0 13.456-6.024 13.456-13.456 0-7.432-6.025-13.456-13.457-13.456C6.026 56.898 0 62.922 0 70.353 0 77.785 6.025 83.81 13.457 83.81Z"
                />
                <path
                    fill={`url(#${gradD})`}
                    d="M81.118 45.717H56.32V32H43.082v13.717H30.39V56.89h12.692v17.267c0 7.013 1.122 11.377 3.657 14.733 3.356 4.469 9.15 7.11 17.064 7.11a32.59 32.59 0 0 0 8.23-1.016l-2.03-11.173c-1.779.321-3.58.492-5.388.512-3.25 0-5.387-.918-6.703-2.438-1.122-1.325-1.626-3.153-1.626-6.2V56.89h16.252l17.519 38.094h.942a80.664 80.664 0 0 0 3.616-19.21L81.118 45.717Z"
                />
                <path
                    fill={`url(#${gradE})`}
                    d="M43.083 45.717H30.39V56.89h12.693v17.267c0 7.013 1.121 11.377 3.657 14.733l.292.357a38.51 38.51 0 0 0-3.95-43.53Z"
                />
            </g>
            <defs>
                <radialGradient
                    id={gradB}
                    cx="0"
                    cy="0"
                    r="1"
                    gradientTransform="matrix(-113.279 0 0 -113.283 13.448 70.346)"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stopColor="#64C8D7" />
                    <stop offset=".28" stopColor="#60C4D6" />
                    <stop offset=".57" stopColor="#53B9D2" />
                    <stop offset=".86" stopColor="#3FA7CC" />
                    <stop offset="1" stopColor="#329BC8" />
                </radialGradient>
                <radialGradient
                    id={gradC}
                    cx="0"
                    cy="0"
                    r="1"
                    gradientTransform="translate(13.457 70.354) scale(38.533)"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stopColor="#FF503C" />
                    <stop offset=".46" stopColor="#FF5447" />
                    <stop offset="1" stopColor="#FF5A5A" />
                </radialGradient>
                <radialGradient
                    id={gradD}
                    cx="0"
                    cy="0"
                    r="1"
                    gradientTransform="matrix(-81.3535 0 0 -81.3566 13.448 70.346)"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset=".6" stopColor="#FFAA46" />
                    <stop offset=".75" stopColor="#FDAB48" />
                    <stop offset=".81" stopColor="#F6B04F" />
                    <stop offset=".86" stopColor="#E9B85B" />
                    <stop offset=".9" stopColor="#D8C36C" />
                    <stop offset=".93" stopColor="#C1D182" />
                    <stop offset=".96" stopColor="#A4E39D" />
                    <stop offset=".99" stopColor="#83F8BD" />
                    <stop offset="1" stopColor="#78FFC8" />
                </radialGradient>
                <radialGradient
                    id={gradE}
                    cx="0"
                    cy="0"
                    r="1"
                    gradientTransform="matrix(1024.24 0 0 2064.22 10036.3 5528.38)"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stopColor="#FF503C" />
                    <stop offset=".46" stopColor="#FF5447" />
                    <stop offset="1" stopColor="#FF5A5A" />
                </radialGradient>
                <clipPath id={clipId}>
                    <path fill="#fff" d="M0 32h121.86v64H0z" />
                </clipPath>
            </defs>
        </svg>
    );
};

/** Logo officiel directement posé sur la vignette (sans cadre). */
const PlatformOverlayLogo: React.FC<{
    platform: MediaPlatform;
    siteName?: string;
}> = ({ platform, siteName }) => {
    if (platform === "autre" && siteName?.toLowerCase().includes("bodlav")) {
        return (
            <span className="inline-flex items-center justify-center h-5 w-5 rounded-md bg-[#12B981] text-white">
                <Play className="h-3 w-3 fill-current" />
            </span>
        );
    }
    switch (platform) {
        case "francetv":
            return <FranceTvOfficialLogo className="h-[15px] w-auto" />;
        case "arte":
            return (
                <svg
                    viewBox="0 35 230 58"
                    aria-hidden="true"
                    className="h-[13px] w-auto"
                >
                    <path
                        fill="#FA481C"
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M206.339 69.122c-.025-.04.943-9.278-9.839-9.292-10.398-.053-9.257 9.253-9.253 9.292h19.092ZM196.5 45.77c37.79.42 31.678 34.745 31.659 34.792h-40.317V92h-16.485c.051-.003-6.764-6.162-6.638-18.348.243-28.396 30.592-27.906 31.781-27.882ZM147.284 36h-22.53v10.724h-9.369v13.94h9.369v18.468c.02 3.983-.065 7.232 2.845 10.36 2.545 2.617 5.88 2.495 9.843 2.508h9.842V60.664h13.52v-13.94h-13.52V36Zm-45.419 9.889c-7.453 1.096-10.068 7.285-10.079 7.27v-6.435H70.915V92h22.769V70.314c.025-3.83 1.093-5.549 2.488-6.91 1.573-1.623 4.33-2.76 7.353-2.74h6.403v-13.94c-.004-.02-3.287-1.537-8.063-.835Zm-67.93-.477c12.705.036 28.342 3.49 28.342 16.205V92H39.866V78.894c-.013-.04-5.44 1.93-9.607 3.218-2.805.776-4.928 2.366-5.097 5.242-.22 2.42 2.517 4.643 2.49 4.646H5.712c-.027-.003-4.89-1.764-4.742-7.033.452-10.041 8.236-13.736 27.395-15.962 10.32-1.28 11.488-2.28 11.5-4.885-.012-2.137-1.269-4.559-7.114-4.648-8.426.003-7.838 5.733-7.828 5.72H3.46c-.045-.01.207-19.757 30.475-19.78Z"
                    />
                </svg>
            );
        case "youtube":
            return (
                <svg
                    viewBox="0 0 28 20"
                    aria-hidden="true"
                    className="h-[15px] w-auto"
                >
                    <path
                        d="M27.4 3.1a3.5 3.5 0 0 0-2.5-2.5C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z"
                        fill="#FF0000"
                    />
                    <path d="M11.2 14.3V5.7L18.5 10l-7.3 4.3Z" fill="#FFFFFF" />
                </svg>
            );
        case "tf1":
            return (
                <span className="inline-flex items-baseline font-black text-xs tracking-tight text-white">
                    TF1<span className="text-[#FF2E63] ml-0.5">+</span>
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white/95">
                    <Link2 className="h-3.5 w-3.5" />
                    {siteName && <span>{siteName}</span>}
                </span>
            );
    }
};

/** Logo vectoriel net pour chaque plateforme vidéo supportée. */
const PlatformLogo: React.FC<{
    platform: MediaPlatform;
    siteName?: string;
    className?: string;
}> = ({ platform, siteName, className = "h-3.5 w-3.5" }) => {
    if (platform === "autre" && siteName?.toLowerCase().includes("bodlav")) {
        return <Play className={`${className} fill-current`} />;
    }
    switch (platform) {
        case "youtube":
            return (
                <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                </svg>
            );
        case "arte":
            return (
                <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
                    <rect x="2" y="5" width="20" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
                    <path d="M6.5 14.8V9.2h1.6v1.1c.4-.8 1.1-1.2 2-1.2v1.6h-.4c-1 0-1.6.6-1.6 1.7v2.4H6.5Zm7.2-5.6c1.9 0 3.2 1.2 3.2 3v.6h-4.7c.2.8.8 1.3 1.8 1.3.7 0 1.3-.2 1.7-.6l.9 1c-.6.6-1.5 1-2.7 1-1.9 0-3.3-1.2-3.3-3.1 0-1.9 1.4-3.2 3.1-3.2Zm-1.5 2.4h3.1c-.1-.8-.7-1.2-1.5-1.2s-1.4.4-1.6 1.2Z" />
                </svg>
            );
        case "francetv":
            return (
                <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
                    <circle cx="6.5" cy="12" r="2.8" />
                    <path d="M12.2 6.8h3v2.3h2.1v2.2h-2.1v3.4c0 .9.4 1.3 1.2 1.3.4 0 .7-.1 1-.2v2.1c-.5.2-1.1.3-1.8.3-2 0-3.4-1.1-3.4-3.3v-3.6h-1.4V9.1h1.4V6.8Z" />
                </svg>
            );
        case "tf1":
            return (
                <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
                    <path d="M2 7h7v2.2H6.7V17H4.3V9.2H2V7Zm8.2 0h5.4v2.1h-3v1.9h2.6v2h-2.6V17h-2.4V7Zm6.8 1.7 2.2-1.7h1.9v10h-2.4V9.9l-1.7 1.2V8.7Z" />
                </svg>
            );
        default:
            return <Link2 className={className} />;
    }
};

const STATUS_STYLE: Record<CultureStatus, string> = {
    wishlist: "bg-sky-50 text-sky-700 border-sky-200",
    reading: "bg-teal-50 text-teal-700 border-teal-200",
    owned: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

interface StoredCulture {
    books: BookItem[];
    movies: MovieItem[];
    expos: ExpoItem[];
}

function formatDate(value: string): string {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function newId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isLibraryBook(book: BookItem): boolean {
    return Boolean(book.library || book.notes?.startsWith("BM Lyon"));
}

function bookDueDate(book: BookItem): string | null {
    return book.dueDate ?? book.notes?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
}

function addDaysIso(iso: string | null, days: number): string | null {
    if (!iso) return null;
    const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    date.setDate(date.getDate() + days);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function formatShortDate(iso: string): string {
    const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return iso;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function dueTone(iso: string | null): "overdue" | "soon" | "normal" {
    if (!iso) return "normal";
    const due = new Date(`${iso}T23:59:59`).getTime();
    if (Number.isNaN(due)) return "normal";
    const days = Math.ceil((due - Date.now()) / 86_400_000);
    if (days < 0) return "overdue";
    if (days <= 7) return "soon";
    return "normal";
}

/** Couverture avec repli élégant si l'image est absente ou cassée. */
const Cover: React.FC<{
    url?: string;
    title: string;
    className?: string;
    adaptivePortrait?: boolean;
}> = ({ url, title, className = "", adaptivePortrait = false }) => {
    const [broken, setBroken] = useState(false);
    const [isPortrait, setIsPortrait] = useState(false);
    const imgRef = useRef<HTMLImageElement | null>(null);

    const checkOrientation = (img: HTMLImageElement | null) => {
        if (!adaptivePortrait || !img) return;
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setIsPortrait(img.naturalWidth / img.naturalHeight < 0.95);
        }
    };

    useEffect(() => {
        setBroken(false);
        setIsPortrait(false);
        if (imgRef.current?.complete) {
            checkOrientation(imgRef.current);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url, adaptivePortrait]);

    return (
        <div
            className={`relative isolate overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 ${className}`}
        >
            {url && !broken ? (
                <>
                    {adaptivePortrait && isPortrait && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={url}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full scale-105 object-cover blur-[3px] saturate-110 brightness-90"
                        />
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        ref={imgRef}
                        src={url}
                        alt={`Couverture de ${title}`}
                        loading="lazy"
                        onLoad={(e) => checkOrientation(e.currentTarget)}
                        onError={() => setBroken(true)}
                        className={
                            adaptivePortrait && isPortrait
                                ? "relative z-10 h-full w-full object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                                : "h-full w-full object-cover"
                        }
                    />
                </>
            ) : (
                <div className="flex h-full w-full items-center justify-center p-3 text-center text-[11px] font-bold leading-snug text-white/90">
                    {title}
                </div>
            )}
        </div>
    );
};

const LibraryBookCard: React.FC<{
    book: BookItem;
    selected: boolean;
    onToggleSelect: () => void;
    onExtend: () => void;
    onUpdate: (patch: Partial<BookItem>) => void;
    onDelete: () => void;
}> = ({ book, selected, onToggleSelect, onExtend, onUpdate, onDelete }) => {
    const [editing, setEditing] = useState(false);
    const due = bookDueDate(book);
    const tone = dueTone(due);
    const [titleDraft, setTitleDraft] = useState(book.title);
    const [authorDraft, setAuthorDraft] = useState(book.author);
    const [dateDraft, setDateDraft] = useState(due ?? "");
    const [coverDraft, setCoverDraft] = useState(book.coverUrl ?? "");

    useEffect(() => {
        setTitleDraft(book.title);
        setAuthorDraft(book.author);
        setDateDraft(due ?? "");
        setCoverDraft(book.coverUrl ?? "");
    }, [book.title, book.author, book.coverUrl, due]);

    return (
        <div className="relative pt-10 flex flex-col">
            <div
                className={`absolute inset-x-0 top-10 bottom-0 rounded-2xl bg-white transition-all ${
                    selected
                        ? "border-2 border-amber-500 ring-2 ring-amber-200/70 shadow-sm"
                        : "border border-amber-200/60 shadow-sm"
                }`}
            />

            <div className="relative z-10 px-3 -mt-10">
                <div className="group relative aspect-[2/3] rounded-[3px] bg-slate-100 overflow-hidden shadow-[0_8px_18px_rgba(15,23,42,0.18)] ring-1 ring-black/5">
                    <button
                        type="button"
                        onClick={onToggleSelect}
                        aria-label={selected ? `Désélectionner ${book.title}` : `Sélectionner ${book.title}`}
                        className={`absolute top-1.5 left-1.5 z-10 h-5 w-5 rounded-md border flex items-center justify-center shadow-sm transition-all ${
                            selected
                                ? "bg-amber-600 border-amber-600 text-white"
                                : "bg-white/90 border-slate-300 text-transparent hover:border-amber-500"
                        }`}
                    >
                        <Check className="h-3 w-3" />
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        title="Retirer ce livre"
                        aria-label="Retirer ce livre"
                        className="absolute top-1.5 right-1.5 z-10 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <Trash2 className="h-3 w-3" />
                    </button>
                    <Cover url={book.coverUrl} title={book.title} className="h-full w-full" />
                </div>
            </div>

            <div className="relative z-10 p-2.5 pt-2 flex-1 flex flex-col justify-between gap-1.5">
                <div className="space-y-0.5 text-center">
                    <p className="text-[11px] font-bold text-slate-800 leading-tight line-clamp-2">
                        {book.title}
                    </p>
                    {book.author && (
                        <p className="text-[9px] text-slate-500 truncate">{book.author}</p>
                    )}
                </div>
                <div className="flex items-center justify-between gap-1">
                    <button
                        type="button"
                        onClick={() => setEditing((prev) => !prev)}
                        title="Modifier le titre, l'auteur, la date ou la couverture"
                        aria-label={`Modifier ${book.title}`}
                        aria-expanded={editing}
                        className="p-0.5 text-slate-400 hover:text-amber-700 transition-all shrink-0"
                    >
                        <PenLine className="h-3 w-3" />
                    </button>
                    {due && (
                        <span
                            className={`inline-flex items-center gap-1 text-right text-[9px] font-bold ${
                                tone === "overdue"
                                    ? "text-rose-600"
                                    : tone === "soon"
                                      ? "text-amber-700"
                                      : "text-slate-500"
                            }`}
                        >
                            <ArrowRight className="h-2.5 w-2.5 shrink-0" />
                            <span>{formatShortDate(due)}</span>
                        </span>
                    )}
                </div>
            </div>

            {editing ? (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        onUpdate({
                            title: titleDraft.trim() || book.title,
                            author: authorDraft.trim() || "Auteur inconnu",
                            dueDate: dateDraft || undefined,
                            coverUrl: coverDraft.trim() || undefined,
                        });
                        setEditing(false);
                    }}
                    className="relative z-10 p-2 border-t border-amber-200/70 space-y-1.5"
                >
                    <input
                        autoFocus
                        value={titleDraft}
                        onChange={(event) => setTitleDraft(event.target.value)}
                        placeholder="Titre du livre"
                        aria-label="Titre du livre"
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    />
                    <input
                        value={authorDraft}
                        onChange={(event) => setAuthorDraft(event.target.value)}
                        placeholder="Auteur(s)"
                        aria-label="Auteur du livre"
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    />
                    <input
                        type="date"
                        value={dateDraft}
                        onChange={(event) => setDateDraft(event.target.value)}
                        aria-label={`Date de retour de ${book.title}`}
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    />
                    <input
                        value={coverDraft}
                        onChange={(event) => setCoverDraft(event.target.value)}
                        placeholder="https://…/couverture.jpg"
                        inputMode="url"
                        aria-label={`Lien de l'image de ${book.title}`}
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    />
                    <div className="flex items-center gap-1">
                        <button
                            type="submit"
                            className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[9px] font-bold hover:bg-amber-700 transition-all"
                        >
                            Enregistrer
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="px-2 py-1 rounded-lg text-slate-500 text-[9px] font-bold hover:bg-slate-100 transition-all"
                        >
                            Annuler
                        </button>
                    </div>
                </form>
            ) : !book.extended && due ? (
                <div className="relative z-10 p-1.5 flex items-center border-t border-amber-200/70">
                    <button
                        type="button"
                        onClick={onExtend}
                        title="Prolonger de 3 semaines (+21 jours)"
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold text-emerald-700 hover:bg-emerald-50 transition-all"
                    >
                        <CalendarPlus className="h-3 w-3" />
                        <span>Prolonger</span>
                    </button>
                </div>
            ) : null}
        </div>
    );
};

const RegularBookCard: React.FC<{
    book: BookItem;
    onUpdate: (patch: Partial<BookItem>) => void;
    onDelete: () => void;
}> = ({ book, onUpdate, onDelete }) => {
    const [editing, setEditing] = useState(false);
    const [searching, setSearching] = useState(false);
    const [titleDraft, setTitleDraft] = useState(book.title);
    const [authorDraft, setAuthorDraft] = useState(book.author);
    const [coverDraft, setCoverDraft] = useState(book.coverUrl ?? "");

    useEffect(() => {
        setTitleDraft(book.title);
        setAuthorDraft(book.author);
        setCoverDraft(book.coverUrl ?? "");
    }, [book.title, book.author, book.coverUrl]);

    const refreshBookMetadata = async () => {
        setSearching(true);
        try {
            const found = await lookupBook(
                titleDraft.trim() || book.title,
                authorDraft.trim() && authorDraft.trim() !== "Auteur inconnu"
                    ? authorDraft.trim()
                    : null,
                { force: true }
            );
            if (found.title) setTitleDraft(found.title);
            if (found.authors.length > 0) setAuthorDraft(found.authors.join(", "));
            for (const candidate of found.covers) {
                const proxied = coverSrc(candidate);
                if (!proxied) continue;
                try {
                    const check = await fetch(proxied);
                    if (check.ok) {
                        setCoverDraft(proxied);
                        break;
                    }
                } catch {
                    // essayer la couverture suivante
                }
            }
        } finally {
            setSearching(false);
        }
    };

    return (
        <div className="group rounded-2xl bg-white border border-slate-200/70 shadow-sm overflow-hidden flex flex-col">
            <div className="relative">
                <Cover url={book.coverUrl} title={book.title} className="aspect-[2/3]" />
                <button
                    type="button"
                    onClick={onDelete}
                    title="Retirer ce livre"
                    aria-label="Retirer ce livre"
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <Trash2 className="h-3.5 w-3.5" />
                </button>
            </div>
            <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                <div>
                    <p className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2">
                        {book.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                        {book.author || "Auteur inconnu"}
                    </p>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setEditing((prev) => !prev)}
                        title="Modifier le titre, l'auteur ou la couverture"
                        aria-label={`Modifier ${book.title}`}
                        aria-expanded={editing}
                        className="p-0.5 text-slate-400 hover:text-indigo-600 transition-all shrink-0"
                    >
                        <PenLine className="h-3.5 w-3.5" />
                    </button>
                    <select
                        value={book.status}
                        onChange={(event) =>
                            onUpdate({ status: event.target.value as CultureStatus })
                        }
                        className={`flex-1 min-w-0 text-[10px] font-bold rounded-lg border px-2 py-1 ${STATUS_STYLE[book.status]}`}
                    >
                        <option value="wishlist">{BOOK_STATUS_LABEL.wishlist}</option>
                        <option value="reading">{BOOK_STATUS_LABEL.reading}</option>
                        <option value="owned">{BOOK_STATUS_LABEL.owned}</option>
                    </select>
                </div>
            </div>
            {editing && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        onUpdate({
                            title: titleDraft.trim() || book.title,
                            author: authorDraft.trim() || "Auteur inconnu",
                            coverUrl: coverDraft.trim() || undefined,
                        });
                        setEditing(false);
                    }}
                    className="p-2 border-t border-slate-100 space-y-1.5"
                >
                    <input
                        autoFocus
                        value={titleDraft}
                        onChange={(event) => setTitleDraft(event.target.value)}
                        placeholder="Titre du livre"
                        aria-label="Titre du livre"
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <input
                        value={authorDraft}
                        onChange={(event) => setAuthorDraft(event.target.value)}
                        placeholder="Auteur(s)"
                        aria-label="Auteur du livre"
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <input
                        value={coverDraft}
                        onChange={(event) => setCoverDraft(event.target.value)}
                        placeholder="https://…/couverture.jpg"
                        inputMode="url"
                        aria-label={`Lien de l'image de ${book.title}`}
                        className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-[9px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <div className="flex items-center gap-1">
                        <button
                            type="submit"
                            className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[9px] font-bold hover:bg-indigo-700 transition-all"
                        >
                            Enregistrer
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="px-2 py-1 rounded-lg text-slate-500 text-[9px] font-bold hover:bg-slate-100 transition-all"
                        >
                            Annuler
                        </button>
                        <button
                            type="button"
                            onClick={() => void refreshBookMetadata()}
                            disabled={searching}
                            title="Rechercher la couverture à plat et les infos"
                            className="ml-auto inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[9px] font-bold hover:bg-indigo-100 disabled:opacity-50 transition-all"
                        >
                            {searching ? (
                                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                                <Search className="h-2.5 w-2.5" />
                            )}
                            <span>Auto</span>
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

const DRIVE_VIDEOS_SEEN_KEY = "assistantPerso.driveVideosSeen.v1";

const DRIVE_KIND_LABEL: Record<DriveVideoKind, string> = {
    film: "Film",
    serie: "Série",
    documentaire: "Documentaire",
};

export const CultureModule: React.FC = () => {
    const [tab, setTab] = useState<"expos" | "books" | "movies" | "videos">("movies");
    const [books, setBooks] = useState<BookItem[]>(initialBooks);
    const [movies, setMovies] = useState<MovieItem[]>(initialMovies);
    const [expos, setExpos] = useState<ExpoItem[]>(initialExpos);
    const [driveVideos, setDriveVideos] = useState<DriveVideoItem[]>(initialDriveVideos);

    const [bookFilter, setBookFilter] = useState<"all" | CultureStatus | "library">("all");
    const [selectedLibraryBooks, setSelectedLibraryBooks] = useState<Record<string, boolean>>({});
    const [bulkLibraryDueDate, setBulkLibraryDueDate] = useState("");
    const [movieFilter, setMovieFilter] = useState<"all" | CultureStatus>("all");
    const [movieKindFilter, setMovieKindFilter] = useState<"all" | MediaKind>("all");
    const [moviePlatformFilter, setMoviePlatformFilter] = useState<"all" | MediaPlatform>("all");
    const [driveStatusFilter, setDriveStatusFilter] = useState<"all" | "unseen" | "seen">("all");
    const [driveKindFilter, setDriveKindFilter] = useState<"all" | DriveVideoKind>("all");
    const [driveSearch, setDriveSearch] = useState("");
    const [cityFilter, setCityFilter] = useState("");

    const [feedback, setFeedback] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);
    const skipNextRemoteCultureSyncRef = useRef(false);
    const remoteCultureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Formulaires
    const [showBookForm, setShowBookForm] = useState(false);
    const [bookQuery, setBookQuery] = useState("");
    const [bookStatus, setBookStatus] = useState<CultureStatus>("wishlist");
    const [bookSearching, setBookSearching] = useState(false);

    const [showMovieForm, setShowMovieForm] = useState(false);
    const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
    const [movieLink, setMovieLink] = useState("");
    const [movieKind, setMovieKind] = useState<MediaKind>("film");
    const [moviePlatform, setMoviePlatform] = useState<MediaPlatform | "">("");
    const [movieSiteName, setMovieSiteName] = useState("");
    const [movieTitle, setMovieTitle] = useState("");
    const [movieProgram, setMovieProgram] = useState("");
    const [movieDirector, setMovieDirector] = useState("");
    const [movieYear, setMovieYear] = useState("");
    const [movieDuration, setMovieDuration] = useState("");
    const [movieCover, setMovieCover] = useState("");
    const [movieNotes, setMovieNotes] = useState("");
    const [movieStatus, setMovieStatus] = useState<CultureStatus>("wishlist");
    const [movieSearching, setMovieSearching] = useState(false);
    const [movieLinkSearching, setMovieLinkSearching] = useState(false);
    const lastLookedUpUrlRef = useRef<string>("");
    const autoFilledMovieRef = useRef<{
        title?: string;
        program?: string;
        director?: string;
        cover?: string;
        kind?: MediaKind;
        year?: string;
        duration?: string;
    }>({});

    const [showExpoForm, setShowExpoForm] = useState(false);
    const [expoTitle, setExpoTitle] = useState("");
    const [expoVenue, setExpoVenue] = useState("");
    const [expoCity, setExpoCity] = useState("Nouméa");
    const [expoStart, setExpoStart] = useState("");
    const [expoEnd, setExpoEnd] = useState("");
    const [expoLink, setExpoLink] = useState("");
    const [expoImage, setExpoImage] = useState("");

    useEffect(() => {
        const readFromStorage = () => {
            try {
                const raw = window.localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw) as Partial<StoredCulture>;
                    let loadedBooks = Array.isArray(parsed.books) ? parsed.books : null;

                    // Nettoyage ponctuel du livre « Le RN contre les français » (et ses entrées associées)
                    const cleanupFlag = "assistantPerso.cleanup.rnBook.v2";
                    if (loadedBooks && !window.localStorage.getItem(cleanupFlag)) {
                        const isTarget = (value: string) =>
                            value
                                .toLowerCase()
                                .normalize("NFD")
                                .replace(/[\u0300-\u036f]/g, "")
                                .includes("rn contre les francais");
                        loadedBooks = loadedBooks.filter((b) => !isTarget(b.title));
                        window.localStorage.setItem(
                            STORAGE_KEY,
                            JSON.stringify({
                                books: loadedBooks,
                                movies: Array.isArray(parsed.movies) ? parsed.movies : initialMovies,
                                expos: Array.isArray(parsed.expos) ? parsed.expos : initialExpos,
                            })
                        );
                        for (const extraKey of [
                            "assistantPerso.loanCovers.v1",
                            "assistantPerso.loanMeta.v1",
                            "assistantPerso.loanValidated.v1",
                        ]) {
                            const extraRaw = window.localStorage.getItem(extraKey);
                            if (!extraRaw) continue;
                            const extraParsed = JSON.parse(extraRaw) as Record<string, unknown>;
                            let changed = false;
                            for (const k of Object.keys(extraParsed)) {
                                if (isTarget(k)) {
                                    delete extraParsed[k];
                                    changed = true;
                                }
                            }
                            if (changed) {
                                window.localStorage.setItem(extraKey, JSON.stringify(extraParsed));
                            }
                        }
                        window.localStorage.setItem(cleanupFlag, "1");
                    }

                    if (loadedBooks) setBooks(loadedBooks);
                    if (Array.isArray(parsed.movies)) setMovies(parsed.movies);
                    if (Array.isArray(parsed.expos)) setExpos(parsed.expos);
                }
            } catch {
                // stockage indisponible : on garde les données de démarrage
            }
        };
        const handleCultureUpdated = (event: Event) => {
            const detail = (event as CustomEvent<{ remote?: boolean }> | undefined)?.detail;
            if (detail?.remote) {
                skipNextRemoteCultureSyncRef.current = true;
            }
            readFromStorage();
        };
        readFromStorage();
        setLoaded(true);

        window.addEventListener("assistantPerso:cultureUpdated", handleCultureUpdated);
        return () => window.removeEventListener("assistantPerso:cultureUpdated", handleCultureUpdated);
    }, []);

    useEffect(() => {
        if (!loaded) return;
        const payload: StoredCulture = { books, movies, expos };
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
            // quota / navigation privée : on ignore
        }

        if (skipNextRemoteCultureSyncRef.current) {
            skipNextRemoteCultureSyncRef.current = false;
            return;
        }

        if (remoteCultureTimerRef.current) clearTimeout(remoteCultureTimerRef.current);
        remoteCultureTimerRef.current = setTimeout(() => {
            fetch("/api/state?key=culture", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ state: payload }),
            }).catch(() => {});
        }, 700);
    }, [loaded, books, movies, expos]);

    useEffect(() => {
        if (!feedback) return;
        const timer = setTimeout(() => setFeedback(null), 4500);
        return () => clearTimeout(timer);
    }, [feedback]);

    const libraryBooks = useMemo(() => books.filter((book) => isLibraryBook(book)), [books]);

    const filteredBooks = useMemo(
        () =>
            bookFilter === "all"
                ? books
                : bookFilter === "library"
                  ? libraryBooks
                  : books.filter((book) => book.status === bookFilter),
        [books, libraryBooks, bookFilter]
    );
    const filteredMovies = useMemo(
        () =>
            movies.filter((movie) => {
                if (movieFilter !== "all" && movie.status !== movieFilter) return false;
                const kind = movie.kind ?? "film";
                if (movieKindFilter !== "all" && kind !== movieKindFilter) return false;
                if (moviePlatformFilter !== "all") {
                    const platform = movie.platform ?? detectPlatformFromUrl(movie.link ?? "") ?? "autre";
                    if (platform !== moviePlatformFilter) return false;
                }
                return true;
            }),
        [movies, movieFilter, movieKindFilter, moviePlatformFilter]
    );
    const filteredExpos = useMemo(() => {
        const city = cityFilter.trim().toLowerCase();
        if (!city) return expos;
        return expos.filter(
            (expo) =>
                expo.city.toLowerCase().includes(city) || expo.venue.toLowerCase().includes(city)
        );
    }, [expos, cityFilter]);

    const filteredDriveVideos = useMemo(() => {
        const query = driveSearch.trim().toLowerCase();
        return driveVideos.filter((video) => {
            if (driveStatusFilter === "unseen" && video.seen) return false;
            if (driveStatusFilter === "seen" && !video.seen) return false;
            if (driveKindFilter !== "all" && video.kind !== driveKindFilter) return false;
            if (query && !video.title.toLowerCase().includes(query)) return false;
            return true;
        });
    }, [driveVideos, driveStatusFilter, driveKindFilter, driveSearch]);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(DRIVE_VIDEOS_SEEN_KEY);
            if (!raw) return;
            const seenMap = JSON.parse(raw) as Record<string, boolean>;
            setDriveVideos(
                initialDriveVideos.map((v) =>
                    typeof seenMap[v.id] === "boolean" ? { ...v, seen: seenMap[v.id] } : v
                )
            );
        } catch {
            // stockage indisponible
        }
    }, []);

    const toggleDriveVideoSeen = (id: string) => {
        setDriveVideos((previous) => {
            const next = previous.map((item) =>
                item.id === id ? { ...item, seen: !item.seen } : item
            );
            try {
                const overrides: Record<string, boolean> = {};
                for (const item of next) {
                    const initial = initialDriveVideos.find((d) => d.id === item.id);
                    if (initial && initial.seen !== item.seen) {
                        overrides[item.id] = item.seen;
                    }
                }
                window.localStorage.setItem(DRIVE_VIDEOS_SEEN_KEY, JSON.stringify(overrides));
            } catch {
                // ignore
            }
            return next;
        });
    };

    const addBookSmart = async () => {
        const raw = bookQuery.trim();
        if (!raw) {
            setFeedback("Indiquez le titre (et éventuellement l'auteur) du livre.");
            return;
        }

        // Séparer titre / auteur si saisi avec « , », « / » ou « - »
        let parsedTitle = raw;
        let parsedAuthor: string | null = null;
        const sep = raw.match(/^(.{3,}?)\s*(?:,|\/| - )\s*(.{2,})$/);
        if (sep) {
            parsedTitle = sep[1].trim();
            parsedAuthor = sep[2].trim();
        }

        setBookSearching(true);
        try {
            const found = await lookupBook(parsedTitle, parsedAuthor);
            const resolvedTitle = found.title?.trim() || parsedTitle;
            const resolvedAuthor =
                found.authors.length > 0
                    ? found.authors.join(", ")
                    : parsedAuthor || "Auteur inconnu";

            let resolvedCover: string | undefined;
            for (const candidate of found.covers) {
                const proxied = coverSrc(candidate);
                if (!proxied) continue;
                try {
                    const check = await fetch(proxied);
                    if (check.ok) {
                        resolvedCover = proxied;
                        break;
                    }
                } catch {
                    // essayer la couverture suivante
                }
            }

            setBooks((previous) => [
                {
                    id: newId("book"),
                    title: resolvedTitle,
                    author: resolvedAuthor,
                    coverUrl: resolvedCover,
                    status: bookStatus,
                },
                ...previous,
            ]);
            setBookQuery("");
            setBookStatus("wishlist");
            setShowBookForm(false);
            setFeedback(
                resolvedCover
                    ? `« ${resolvedTitle} » ajouté avec sa couverture.`
                    : `« ${resolvedTitle} » ajouté.`
            );
        } catch {
            setBooks((previous) => [
                {
                    id: newId("book"),
                    title: parsedTitle,
                    author: parsedAuthor || "Auteur inconnu",
                    status: bookStatus,
                },
                ...previous,
            ]);
            setBookQuery("");
            setBookStatus("wishlist");
            setShowBookForm(false);
            setFeedback(`« ${parsedTitle} » ajouté.`);
        } finally {
            setBookSearching(false);
        }
    };

    const resetMovieForm = () => {
        setEditingMovieId(null);
        setMovieLink("");
        setMovieKind("film");
        setMoviePlatform("");
        setMovieSiteName("");
        setMovieTitle("");
        setMovieProgram("");
        setMovieDirector("");
        setMovieYear("");
        setMovieDuration("");
        setMovieCover("");
        setMovieNotes("");
        setMovieStatus("wishlist");
        lastLookedUpUrlRef.current = "";
        autoFilledMovieRef.current = {};
        setShowMovieForm(false);
    };

    const startEditMovie = (movie: MovieItem) => {
        setEditingMovieId(movie.id);
        setMovieLink(movie.link ?? "");
        setMovieKind(movie.kind ?? "film");
        setMoviePlatform(movie.platform ?? detectPlatformFromUrl(movie.link ?? "") ?? "");
        setMovieSiteName(movie.siteName ?? "");
        setMovieTitle(movie.title);
        setMovieProgram(movie.program ?? "");
        setMovieDirector(movie.director ?? "");
        setMovieYear(movie.year ?? "");
        setMovieDuration(movie.duration ?? "");
        setMovieCover(movie.coverUrl ?? "");
        setMovieNotes(movie.notes ?? "");
        setMovieStatus(movie.status === "reading" ? "wishlist" : movie.status);
        lastLookedUpUrlRef.current = movie.link?.trim() ?? "";
        autoFilledMovieRef.current = {};
        setShowMovieForm(true);
    };

    const addMovie = () => {
        if (!movieTitle.trim()) {
            setFeedback("Indiquez au moins le titre.");
            return;
        }
        const resolvedPlatform =
            moviePlatform || (movieLink.trim() ? detectPlatformFromUrl(movieLink) : undefined);

        const resolvedSiteName =
            resolvedPlatform === "autre"
                ? movieSiteName.trim() || extractSiteNameFromUrl(movieLink)
                : undefined;

        const supportsProgram = movieKind === "reportage" || movieKind === "documentaire";
        const cleanedProgram = supportsProgram ? movieProgram.trim() || undefined : undefined;
        const cleanedTitle = cleanedProgram
            ? stripProgramFromTitle(movieTitle.trim(), cleanedProgram)
            : movieTitle.trim();

        const payload: Omit<MovieItem, "id"> = {
            title: cleanedTitle,
            program: cleanedProgram,
            kind: movieKind,
            platform: resolvedPlatform,
            siteName: resolvedSiteName || undefined,
            link: movieLink.trim() || undefined,
            director: movieDirector.trim() || undefined,
            year: movieYear.trim() || undefined,
            duration: movieDuration.trim() || undefined,
            coverUrl: movieCover.trim() || undefined,
            notes: movieNotes.trim() || undefined,
            status: movieStatus,
        };

        if (editingMovieId) {
            setMovies((previous) =>
                previous.map((item) => (item.id === editingMovieId ? { ...item, ...payload } : item))
            );
            resetMovieForm();
            setFeedback("Fiche mise à jour.");
            return;
        }

        setMovies((previous) => [
            {
                id: newId("movie"),
                ...payload,
            },
            ...previous,
        ]);
        resetMovieForm();
        setFeedback(`${MEDIA_KIND_LABEL[movieKind]} ajouté.`);
    };

    const lookupMovieFromLink = async (overrideUrl?: string, silent = false) => {
        const raw = (overrideUrl ?? movieLink).trim();
        if (!raw) {
            if (!silent) setFeedback("Collez d'abord le lien de la vidéo ou du replay.");
            return;
        }

        lastLookedUpUrlRef.current = raw;
        setMovieLinkSearching(true);
        try {
            const response = await fetch(`/api/video-lookup?url=${encodeURIComponent(raw)}`);
            const data = (await response.json()) as {
                platform?: MediaPlatform;
                siteName?: string | null;
                kind?: MediaKind;
                program?: string | null;
                title?: string | null;
                author?: string | null;
                imageUrl?: string | null;
                duration?: string | null;
                releaseDate?: string | null;
                blocked?: boolean;
                error?: string;
            };

            if (!response.ok) {
                if (!silent) setFeedback(data.error ?? "Lien invalide.");
                return;
            }

            if (data.platform) {
                setMoviePlatform(data.platform);
            }
            setMovieSiteName(data.siteName?.trim() || extractSiteNameFromUrl(raw) || "");

            const prevAuto = autoFilledMovieRef.current;
            const nextAuto: {
                title?: string;
                program?: string;
                director?: string;
                cover?: string;
                kind?: MediaKind;
                year?: string;
                duration?: string;
            } = {};

            const forceRefresh = !silent;

            if (data.kind) {
                setMovieKind((current) => {
                    if (forceRefresh || current === "film" || current === prevAuto.kind) {
                        nextAuto.kind = data.kind;
                        return data.kind ?? current;
                    }
                    return current;
                });
            }

            if (data.program) {
                setMovieProgram((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.program) {
                        nextAuto.program = data.program ?? undefined;
                        return data.program ?? "";
                    }
                    return current;
                });
            }
            if (data.title) {
                setMovieTitle((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.title) {
                        nextAuto.title = data.title ?? undefined;
                        return data.title ?? "";
                    }
                    return current;
                });
            }
            if (data.author) {
                setMovieDirector((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.director) {
                        nextAuto.director = data.author ?? undefined;
                        return data.author ?? "";
                    }
                    return current;
                });
            }
            if (data.releaseDate) {
                setMovieYear((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.year) {
                        nextAuto.year = data.releaseDate ?? undefined;
                        return data.releaseDate ?? "";
                    }
                    return current;
                });
            }
            if (data.duration) {
                setMovieDuration((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.duration) {
                        nextAuto.duration = data.duration ?? undefined;
                        return data.duration ?? "";
                    }
                    return current;
                });
            }
            if (data.imageUrl) {
                setMovieCover((current) => {
                    if (forceRefresh || !current.trim() || current === prevAuto.cover) {
                        nextAuto.cover = data.imageUrl ?? undefined;
                        return data.imageUrl ?? "";
                    }
                    return current;
                });
            }
            autoFilledMovieRef.current = nextAuto;

            const platformLabel = data.platform
                ? getPlatformDisplayLabel(data.platform, {
                      siteName: data.siteName ?? undefined,
                      link: raw,
                  })
                : "la plateforme";
            if (data.blocked && !data.title && !data.imageUrl) {
                setFeedback(
                    `${platformLabel} détecté, mais ce site bloque la lecture automatique. Saisissez le titre et le visuel manuellement.`
                );
            } else {
                setFeedback(`Infos et vignette récupérées depuis ${platformLabel}.`);
            }
        } catch {
            if (!silent) {
                setFeedback("Impossible de lire ce lien automatiquement. Saisissez les infos manuellement.");
            }
        } finally {
            setMovieLinkSearching(false);
        }
    };

    useEffect(() => {
        if (!showMovieForm) return;
        const raw = movieLink.trim();
        if (!raw || raw === lastLookedUpUrlRef.current) return;
        let isValidPublicUrl = false;
        try {
            const parsed = new URL(raw);
            isValidPublicUrl =
                (parsed.protocol === "https:" || parsed.protocol === "http:") &&
                parsed.hostname.includes(".");
        } catch {
            isValidPublicUrl = false;
        }
        if (!isValidPublicUrl) return;

        const timer = setTimeout(() => {
            void lookupMovieFromLink(raw, true);
        }, 350);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showMovieForm, movieLink]);

    const addExpo = () => {
        if (!expoTitle.trim() || !expoCity.trim()) {
            setFeedback("Indiquez le titre et la ville de l'exposition.");
            return;
        }
        setExpos((previous) => [
            {
                id: newId("expo"),
                title: expoTitle.trim(),
                venue: expoVenue.trim(),
                city: expoCity.trim(),
                startDate: expoStart,
                endDate: expoEnd,
                link: expoLink.trim() || undefined,
                imageUrl: expoImage.trim() || undefined,
            },
            ...previous,
        ]);
        setExpoTitle("");
        setExpoVenue("");
        setExpoStart("");
        setExpoEnd("");
        setExpoLink("");
        setExpoImage("");
        setShowExpoForm(false);
        setFeedback("Exposition ajoutée.");
    };

    const lookupMovie = async () => {
        if (!movieTitle.trim()) {
            setFeedback("Renseignez le titre du film pour chercher l'affiche.");
            return;
        }

        setMovieSearching(true);
        try {
            const response = await fetch(
                `https://itunes.apple.com/search?term=${encodeURIComponent(
                    movieTitle.trim()
                )}&media=movie&limit=1`
            );
            const data = (await response.json()) as {
                results?: Array<{
                    trackName?: string;
                    artistName?: string;
                    releaseDate?: string;
                    artworkUrl100?: string;
                }>;
            };
            const result = data.results?.[0];
            if (!result?.artworkUrl100) {
                setFeedback("Aucune affiche trouvée. Collez une URL d'image.");
                return;
            }
            setMovieCover(result.artworkUrl100.replace("100x100", "600x600"));
            if (!movieDirector.trim() && result.artistName) setMovieDirector(result.artistName);
            if (!movieYear.trim() && result.releaseDate) setMovieYear(result.releaseDate.slice(0, 4));
            setFeedback(`Affiche trouvée : ${result.trackName ?? "film"}.`);
        } catch {
            setFeedback("Recherche indisponible. Collez l'URL de l'affiche.");
        } finally {
            setMovieSearching(false);
        }
    };

    const webSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
        `expositions ${cityFilter.trim() || "Nouméa"} ${new Date().getFullYear()}`
    )}`;

    return (
        <div className="space-y-6">
            {/* En-tête */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm">
                <div>
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-indigo-600" />
                        <span>Culture</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                        Expositions près de chez toi, livres, films, séries, docus et vidéos à regarder.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                        {expos.length} exposition{expos.length > 1 ? "s" : ""}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold">
                        {books.length} livre{books.length > 1 ? "s" : ""}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                        {movies.length} streaming
                    </span>
                    <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                        {driveVideos.length} vidéo{driveVideos.length > 1 ? "s" : ""} Drive
                    </span>
                </div>
            </div>

            {feedback && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                    {feedback}
                </div>
            )}

            {/* Onglets */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/80 border border-slate-200/60 w-fit">
                {(
                    [
                        ["movies", `Streaming (${movies.length})`, Play],
                        ["books", `Livres (${books.length})`, BookOpen],
                        ["videos", `Vidéos (${driveVideos.length})`, Film],
                        ["expos", `Expositions (${expos.length})`, MapPin],
                    ] as const
                ).map(([value, label, Icon]) => (
                    <button
                        key={value}
                        onClick={() => setTab(value)}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-all ${tab === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                            }`}
                    >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            {/* LIVRES */}
            {tab === "books" && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    ["all", `Tous (${books.length})`],
                                    ["library", `Bibliothèque Lyon (${libraryBooks.length})`],
                                    ["wishlist", `À lire (${books.filter((b) => b.status === "wishlist").length})`],
                                    ["reading", `En cours (${books.filter((b) => b.status === "reading").length})`],
                                    ["owned", `Ma bibliothèque (${books.filter((b) => b.status === "owned").length})`],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    onClick={() => {
                                        setBookFilter(value);
                                        setSelectedLibraryBooks({});
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${bookFilter === value
                                            ? "bg-slate-900 text-white border-slate-900"
                                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowBookForm((value) => !value)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                        >
                            {showBookForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{showBookForm ? "Fermer" : "Ajouter un livre"}</span>
                        </button>
                    </div>

                    {showBookForm && (
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                void addBookSmart();
                            }}
                            className="p-4 rounded-3xl bg-white border border-slate-200/70 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                        >
                            <input
                                autoFocus
                                value={bookQuery}
                                onChange={(event) => setBookQuery(event.target.value)}
                                placeholder="Titre et auteur (ex. La Horde du Contrevent, Alain Damasio)"
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-indigo-500"
                            />
                            <select
                                value={bookStatus}
                                onChange={(event) => setBookStatus(event.target.value as CultureStatus)}
                                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                            >
                                <option value="wishlist">À lire</option>
                                <option value="reading">En cours de lecture</option>
                                <option value="owned">Je l'ai déjà</option>
                            </select>
                            <button
                                type="submit"
                                disabled={bookSearching}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-60 transition-all shrink-0"
                            >
                                {bookSearching ? (
                                    <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        <span>Recherche…</span>
                                    </>
                                ) : (
                                    <>
                                        <Search className="h-3.5 w-3.5" />
                                        <span>Ajouter</span>
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    {filteredBooks.length === 0 && (
                        <p className="text-xs text-slate-500 p-4">Aucun livre dans cette catégorie.</p>
                    )}

                    {(() => {
                        const visibleLibrary = filteredBooks.filter(isLibraryBook);
                        if (visibleLibrary.length === 0) return null;
                        const selectedCount = visibleLibrary.filter((b) => selectedLibraryBooks[b.id]).length;
                        const allSelected = selectedCount === visibleLibrary.length;
                        const extendableSelectedCount = visibleLibrary.filter(
                            (b) => selectedLibraryBooks[b.id] && !b.extended && Boolean(bookDueDate(b))
                        ).length;
                        const firstSelectedDue =
                            visibleLibrary
                                .map((b) => (selectedLibraryBooks[b.id] ? bookDueDate(b) : null))
                                .find((d): d is string => Boolean(d)) ??
                            new Date().toISOString().slice(0, 10);
                        const suggestedBulkDue = addDaysIso(firstSelectedDue, 21) ?? "";
                        const effectiveBulkDue = bulkLibraryDueDate || suggestedBulkDue;

                        return (
                            <div className="rounded-2xl bg-amber-50/60 border border-amber-200/70 p-3 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                                        <Library className="h-3.5 w-3.5" />
                                        Bibliothèque Lyon ({visibleLibrary.length})
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (allSelected) {
                                                setSelectedLibraryBooks({});
                                            } else {
                                                const next: Record<string, boolean> = {};
                                                for (const b of visibleLibrary) next[b.id] = true;
                                                setSelectedLibraryBooks(next);
                                            }
                                        }}
                                        className="px-2 py-1 rounded-lg bg-white border border-amber-200 text-[10px] font-bold text-amber-800 hover:bg-amber-100/70 transition-all"
                                    >
                                        {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
                                    </button>
                                </div>

                                {selectedCount > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-amber-200/80 px-2.5 py-2">
                                        <span className="text-[10px] font-bold text-slate-600">
                                            {selectedCount} sélectionné{selectedCount > 1 ? "s" : ""}
                                        </span>
                                        {extendableSelectedCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setBooks((previous) =>
                                                        previous.map((item) => {
                                                            if (!selectedLibraryBooks[item.id] || item.extended) {
                                                                return item;
                                                            }
                                                            const nextDue = addDaysIso(bookDueDate(item), 21);
                                                            if (!nextDue) return item;
                                                            return { ...item, dueDate: nextDue, extended: true };
                                                        })
                                                    );
                                                    setSelectedLibraryBooks({});
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-all"
                                            >
                                                <CalendarPlus className="h-3 w-3" />
                                                <span>Prolonger (+3 sem.)</span>
                                            </button>
                                        )}
                                        <form
                                            onSubmit={(event) => {
                                                event.preventDefault();
                                                if (!effectiveBulkDue) return;
                                                setBooks((previous) =>
                                                    previous.map((item) =>
                                                        selectedLibraryBooks[item.id]
                                                            ? { ...item, dueDate: effectiveBulkDue }
                                                            : item
                                                    )
                                                );
                                                setSelectedLibraryBooks({});
                                                setBulkLibraryDueDate("");
                                            }}
                                            className="flex items-center gap-1.5 ml-auto"
                                        >
                                            <input
                                                type="date"
                                                value={effectiveBulkDue}
                                                onChange={(event) => setBulkLibraryDueDate(event.target.value)}
                                                aria-label="Date de retour pour la sélection"
                                                className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-200"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!effectiveBulkDue}
                                                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold hover:bg-amber-700 disabled:opacity-40 transition-all"
                                            >
                                                Appliquer date
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-3 gap-y-4">
                        {filteredBooks.map((book) =>
                            isLibraryBook(book) ? (
                                <LibraryBookCard
                                    key={book.id}
                                    book={book}
                                    selected={Boolean(selectedLibraryBooks[book.id])}
                                    onToggleSelect={() =>
                                        setSelectedLibraryBooks((prev) => ({
                                            ...prev,
                                            [book.id]: !prev[book.id],
                                        }))
                                    }
                                    onExtend={() => {
                                        const nextDue = addDaysIso(bookDueDate(book), 21);
                                        if (!nextDue) return;
                                        setBooks((previous) =>
                                            previous.map((item) =>
                                                item.id === book.id
                                                    ? { ...item, dueDate: nextDue, extended: true }
                                                    : item
                                            )
                                        );
                                    }}
                                    onUpdate={(patch) =>
                                        setBooks((previous) =>
                                            previous.map((item) =>
                                                item.id === book.id ? { ...item, ...patch } : item
                                            )
                                        )
                                    }
                                    onDelete={() =>
                                        setBooks((previous) => previous.filter((item) => item.id !== book.id))
                                    }
                                />
                            ) : (
                                <RegularBookCard
                                    key={book.id}
                                    book={book}
                                    onUpdate={(patch) =>
                                        setBooks((previous) =>
                                            previous.map((item) =>
                                                item.id === book.id ? { ...item, ...patch } : item
                                            )
                                        )
                                    }
                                    onDelete={() =>
                                        setBooks((previous) => previous.filter((item) => item.id !== book.id))
                                    }
                                />
                            )
                        )}
                    </div>
                </div>
            )}

            {/* FILMS & VIDÉOS */}
            {tab === "movies" && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    ["all", `Tous (${movies.length})`],
                                    ["wishlist", `À regarder (${movies.filter((m) => m.status === "wishlist").length})`],
                                    ["owned", `Déjà vu (${movies.filter((m) => m.status === "owned").length})`],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    onClick={() => setMovieFilter(value)}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${movieFilter === value
                                            ? "bg-slate-900 text-white border-slate-900"
                                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}

                            <select
                                value={movieKindFilter}
                                onChange={(event) => setMovieKindFilter(event.target.value as "all" | MediaKind)}
                                aria-label="Filtrer par type"
                                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
                            >
                                <option value="all">Tous types</option>
                                {(Object.keys(MEDIA_KIND_LABEL) as MediaKind[]).map((kind) => (
                                    <option key={kind} value={kind}>
                                        {MEDIA_KIND_LABEL[kind]}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={moviePlatformFilter}
                                onChange={(event) =>
                                    setMoviePlatformFilter(event.target.value as "all" | MediaPlatform)
                                }
                                aria-label="Filtrer par plateforme"
                                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
                            >
                                <option value="all">Toutes plateformes</option>
                                {(Object.keys(MEDIA_PLATFORM_LABEL) as MediaPlatform[]).map((platform) => (
                                    <option key={platform} value={platform}>
                                        {MEDIA_PLATFORM_LABEL[platform]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            onClick={() => {
                                if (showMovieForm) {
                                    resetMovieForm();
                                } else {
                                    setShowMovieForm(true);
                                }
                            }}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                        >
                            {showMovieForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{showMovieForm ? "Fermer" : "Ajouter une vidéo / film"}</span>
                        </button>
                    </div>

                    {showMovieForm && (
                        <div className="p-5 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-3">
                            {/* Collage rapide d'URL (détection & remplissage automatiques) */}
                            <div className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-1">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                                        {moviePlatform ? (
                                            (() => {
                                                const formPlatformLabel = getPlatformDisplayLabel(moviePlatform, {
                                                    siteName: movieSiteName,
                                                    link: movieLink,
                                                });
                                                return (
                                                    <span
                                                        className={`inline-flex items-center justify-center h-5 w-5 rounded-md ${getPlatformBadgeStyle(moviePlatform, formPlatformLabel)}`}
                                                        title={formPlatformLabel}
                                                    >
                                                        <PlatformLogo
                                                            platform={moviePlatform}
                                                            siteName={formPlatformLabel}
                                                            className="h-3 w-3"
                                                        />
                                                    </span>
                                                );
                                            })()
                                        ) : (
                                            <Link2 className="h-3.5 w-3.5 text-slate-400" />
                                        )}
                                    </div>
                                    <input
                                        value={movieLink}
                                        onChange={(event) => {
                                            const next = event.target.value;
                                            setMovieLink(next);
                                            const detected = detectPlatformFromUrl(next);
                                            if (detected) setMoviePlatform(detected);
                                        }}
                                        placeholder="Colle le lien de la vidéo (YouTube, ARTE, France TV, TF1+…)"
                                        className={`w-full bg-slate-50 border border-slate-200 rounded-xl pr-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${
                                            moviePlatform ? "pl-10" : "pl-8"
                                        }`}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void lookupMovieFromLink()}
                                    disabled={movieLinkSearching}
                                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 disabled:opacity-60 shrink-0"
                                >
                                    {movieLinkSearching ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Search className="h-3.5 w-3.5" />
                                    )}
                                    <span>{movieLinkSearching ? "Recherche…" : "Actualiser"}</span>
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <input
                                    value={movieTitle}
                                    onChange={(event) => setMovieTitle(event.target.value)}
                                    placeholder="Titre *"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 sm:col-span-2 lg:col-span-1"
                                />
                                {(movieKind === "reportage" || movieKind === "documentaire") && (
                                    <input
                                        value={movieProgram}
                                        onChange={(event) => setMovieProgram(event.target.value)}
                                        placeholder="Nom du programme / chaîne (ex. Cash Investigation, Off Investigation)"
                                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                    />
                                )}
                                <select
                                    value={movieKind}
                                    onChange={(event) => setMovieKind(event.target.value as MediaKind)}
                                    aria-label="Type de média"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                >
                                    {(Object.keys(MEDIA_KIND_LABEL) as MediaKind[]).map((kind) => (
                                        <option key={kind} value={kind}>
                                            {MEDIA_KIND_LABEL[kind]}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={moviePlatform}
                                    onChange={(event) => setMoviePlatform(event.target.value as MediaPlatform | "")}
                                    aria-label="Plateforme"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="">Plateforme (auto ou aucune)</option>
                                    {(Object.keys(MEDIA_PLATFORM_LABEL) as MediaPlatform[]).map((platform) => (
                                        <option key={platform} value={platform}>
                                            {MEDIA_PLATFORM_LABEL[platform]}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    value={movieDirector}
                                    onChange={(event) => setMovieDirector(event.target.value)}
                                    placeholder="Réalisateur / Chaîne"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={movieYear}
                                    onChange={(event) => setMovieYear(event.target.value)}
                                    placeholder="Date de diffusion / Année"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={movieDuration}
                                    onChange={(event) => setMovieDuration(event.target.value)}
                                    placeholder="Durée (ex. 52 min, 1h 45)"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <select
                                    value={movieStatus}
                                    onChange={(event) => setMovieStatus(event.target.value as CultureStatus)}
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="wishlist">À regarder</option>
                                    <option value="owned">Déjà vu</option>
                                </select>
                                <div className="flex gap-2 sm:col-span-2">
                                    <input
                                        value={movieCover}
                                        onChange={(event) => setMovieCover(event.target.value)}
                                        placeholder="URL du visuel (affiche / miniature)"
                                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => void lookupMovie()}
                                        disabled={movieSearching}
                                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-200 disabled:opacity-60 shrink-0"
                                    >
                                        {movieSearching ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <Search className="h-3.5 w-3.5" />
                                        )}
                                        <span>Affiche film</span>
                                    </button>
                                </div>
                                <input
                                    value={movieNotes}
                                    onChange={(event) => setMovieNotes(event.target.value)}
                                    placeholder="Note (ex. épisode, durée, qui l'a conseillé…)"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={addMovie}
                                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                                >
                                    {editingMovieId ? "Enregistrer les modifications" : "Ajouter à la liste"}
                                </button>
                                {editingMovieId && (
                                    <button
                                        type="button"
                                        onClick={resetMovieForm}
                                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                                    >
                                        Annuler
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {filteredMovies.length === 0 && (
                        <p className="text-xs text-slate-500 p-4">Aucun élément dans cette catégorie.</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredMovies.map((movie) => {
                            const kind = movie.kind ?? "film";
                            const platform =
                                movie.platform ??
                                (movie.link ? detectPlatformFromUrl(movie.link) : undefined);
                            const platformLabel = platform
                                ? getPlatformDisplayLabel(platform, movie)
                                : undefined;
                            const reportageHeader = resolveReportageDisplay(movie);
                            const formattedDuration = movie.duration
                                ?.trim()
                                .replace(/(\d+)\s*h\s+(\d+)/gi, "$1h$2");
                            const metadataParts = [
                                movie.year,
                                formattedDuration,
                            ].filter(Boolean);
                            const proxiedCover = coverSrc(movie.coverUrl) ?? movie.coverUrl;

                            return (
                                <div
                                    key={movie.id}
                                    className={`group relative rounded-2xl bg-white border border-slate-200/70 shadow-sm overflow-hidden flex flex-col ${
                                        movie.link ? "cursor-pointer hover:shadow-md transition-shadow" : ""
                                    }`}
                                >
                                    {movie.link && (
                                        <a
                                            href={movie.link}
                                            target="_blank"
                                            rel="noreferrer"
                                            title={`Regarder ${movie.title}`}
                                            aria-label={`Regarder ${movie.title}`}
                                            className="absolute inset-0 z-[25]"
                                        />
                                    )}

                                    <div className="relative">
                                        <Cover
                                            url={proxiedCover}
                                            title={movie.title}
                                            className="aspect-video"
                                            adaptivePortrait
                                        />

                                        <div className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-20 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />

                                        {platform && platformLabel && (
                                            <div
                                                title={platformLabel}
                                                aria-label={platformLabel}
                                                className="absolute top-3 left-3.5 z-20 pointer-events-none flex items-center"
                                            >
                                                <PlatformOverlayLogo platform={platform} siteName={platformLabel} />
                                            </div>
                                        )}

                                        <div className="absolute bottom-2 left-2 z-20 pointer-events-none">
                                            <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-white text-[10px] font-bold">
                                                {MEDIA_KIND_LABEL[kind]}
                                            </span>
                                        </div>

                                        <div className="absolute top-2 right-2 z-30 flex items-center gap-1">
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    type="button"
                                                    onClick={() => startEditMovie(movie)}
                                                    title="Modifier"
                                                    aria-label="Modifier"
                                                    className="p-1.5 rounded-full bg-black/55 text-white hover:bg-black/75"
                                                >
                                                    <PenLine className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setMovies((previous) =>
                                                            previous.filter((item) => item.id !== movie.id)
                                                        )
                                                    }
                                                    title="Retirer de la liste"
                                                    aria-label="Retirer de la liste"
                                                    className="p-1.5 rounded-full bg-black/55 text-white hover:bg-red-600"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setMovies((previous) =>
                                                        previous.map((item) =>
                                                            item.id === movie.id
                                                                ? {
                                                                      ...item,
                                                                      status:
                                                                          item.status === "owned"
                                                                              ? "wishlist"
                                                                              : "owned",
                                                                  }
                                                                : item
                                                        )
                                                    )
                                                }
                                                title={
                                                    movie.status === "owned"
                                                        ? "Repasser en À regarder"
                                                        : "Marquer comme Déjà vu"
                                                }
                                                aria-label={
                                                    movie.status === "owned"
                                                        ? "Repasser en À regarder"
                                                        : "Marquer comme Déjà vu"
                                                }
                                                className={`p-1.5 rounded-full border backdrop-blur-sm transition-colors ${
                                                    movie.status === "owned"
                                                        ? "bg-emerald-500/95 border-emerald-400 text-white hover:bg-emerald-600"
                                                        : "bg-black/50 border-white/25 text-white hover:bg-black/70"
                                                }`}
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="p-3 space-y-1 flex-1 flex flex-col justify-start">
                                        <div>
                                            {reportageHeader.program && (
                                                <p className="text-xs font-extrabold uppercase text-slate-900 leading-snug truncate">
                                                    {reportageHeader.program}
                                                </p>
                                            )}
                                            <p
                                                className={`text-xs font-extrabold text-slate-900 leading-snug line-clamp-2 ${
                                                    kind === "reportage" || kind === "documentaire"
                                                        ? "italic"
                                                        : ""
                                                }`}
                                            >
                                                {reportageHeader.title}
                                            </p>
                                        </div>
                                        {metadataParts.length > 0 && (
                                            <p className="text-[11px] text-slate-500 truncate">
                                                {metadataParts.join(" · ")}
                                            </p>
                                        )}
                                        {movie.notes && (
                                            <p className="text-[11px] text-slate-500 line-clamp-2">
                                                {movie.notes}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* VIDÉOS (GOOGLE DRIVE) */}
            {tab === "videos" && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    ["all", `Toutes (${driveVideos.length})`],
                                    ["unseen", `À voir (${driveVideos.filter((v) => !v.seen).length})`],
                                    ["seen", `Déjà vu (${driveVideos.filter((v) => v.seen).length})`],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    onClick={() => setDriveStatusFilter(value)}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${driveStatusFilter === value
                                            ? "bg-slate-900 text-white border-slate-900"
                                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}

                            <select
                                value={driveKindFilter}
                                onChange={(event) =>
                                    setDriveKindFilter(event.target.value as "all" | DriveVideoKind)
                                }
                                aria-label="Filtrer par dossier"
                                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
                            >
                                <option value="all">Tous dossiers</option>
                                <option value="film">Films ({driveVideos.filter((v) => v.kind === "film").length})</option>
                                <option value="serie">Séries ({driveVideos.filter((v) => v.kind === "serie").length})</option>
                                <option value="documentaire">Documentaires ({driveVideos.filter((v) => v.kind === "documentaire").length})</option>
                            </select>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                value={driveSearch}
                                onChange={(event) => setDriveSearch(event.target.value)}
                                placeholder="Rechercher dans mes vidéos…"
                                className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    {filteredDriveVideos.length === 0 && (
                        <p className="text-xs text-slate-500 p-4">Aucune vidéo trouvée pour ces filtres.</p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {filteredDriveVideos.map((video) => {
                            const proxiedPoster = coverSrc(video.posterUrl) ?? video.posterUrl;
                            return (
                                <div
                                    key={video.id}
                                    className="group rounded-2xl bg-white border border-slate-200/70 shadow-sm overflow-hidden flex flex-col"
                                >
                                    <div className="relative">
                                        <a
                                            href={video.driveUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            title={`Ouvrir ${video.title} sur Google Drive`}
                                            className="block"
                                        >
                                            <Cover
                                                url={proxiedPoster}
                                                title={video.title}
                                                className="aspect-[2/3]"
                                            />
                                        </a>

                                        <div className="absolute top-2 left-2 pointer-events-none">
                                            <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-white text-[10px] font-bold">
                                                {DRIVE_KIND_LABEL[video.kind]}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => toggleDriveVideoSeen(video.id)}
                                            title={video.seen ? "Marquer comme à voir" : "Marquer comme déjà vu"}
                                            className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm transition-colors ${
                                                video.seen
                                                    ? "bg-emerald-600/95 text-white hover:bg-emerald-700"
                                                    : "bg-sky-600/95 text-white hover:bg-sky-700"
                                            }`}
                                        >
                                            {video.seen && <Check className="h-2.5 w-2.5" />}
                                            <span>{video.seen ? "Vu" : "À voir"}</span>
                                        </button>
                                    </div>

                                    <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                                        <div className="space-y-1">
                                            <p className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2">
                                                {video.title}
                                            </p>
                                            <p className="text-[11px] text-slate-500 truncate">
                                                {video.releaseDate || "Date de sortie inconnue"}
                                            </p>
                                        </div>

                                        <a
                                            href={video.driveUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline pt-1"
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                            <span>Ouvrir sur Drive</span>
                                        </a>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* EXPOSITIONS */}
            {tab === "expos" && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <input
                                value={cityFilter}
                                onChange={(event) => setCityFilter(event.target.value)}
                                placeholder="Filtrer par ville ou lieu"
                                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs w-56 focus:outline-none focus:border-indigo-500"
                            />
                            <a
                                href={webSearchUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200"
                            >
                                <Search className="h-3.5 w-3.5" />
                                <span>Rechercher sur le web</span>
                            </a>
                        </div>

                        <button
                            onClick={() => setShowExpoForm((value) => !value)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                        >
                            {showExpoForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{showExpoForm ? "Fermer" : "Ajouter une exposition"}</span>
                        </button>
                    </div>

                    {showExpoForm && (
                        <div className="p-5 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    value={expoTitle}
                                    onChange={(event) => setExpoTitle(event.target.value)}
                                    placeholder="Titre de l'exposition *"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={expoVenue}
                                    onChange={(event) => setExpoVenue(event.target.value)}
                                    placeholder="Lieu (musée, galerie…)"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={expoCity}
                                    onChange={(event) => setExpoCity(event.target.value)}
                                    placeholder="Ville *"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="date"
                                        value={expoStart}
                                        onChange={(event) => setExpoStart(event.target.value)}
                                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                    />
                                    <input
                                        type="date"
                                        value={expoEnd}
                                        onChange={(event) => setExpoEnd(event.target.value)}
                                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                                <input
                                    value={expoLink}
                                    onChange={(event) => setExpoLink(event.target.value)}
                                    placeholder="Lien (site, billetterie)"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={expoImage}
                                    onChange={(event) => setExpoImage(event.target.value)}
                                    placeholder="URL d'une image"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                            </div>
                            <button
                                onClick={addExpo}
                                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                            >
                                Ajouter l'exposition
                            </button>
                        </div>
                    )}

                    {filteredExpos.length === 0 && (
                        <p className="text-xs text-slate-500 p-4">
                            Aucune exposition enregistrée pour ce filtre. Ajoutez-en une ou lancez la recherche web.
                        </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredExpos.map((expo) => (
                            <div
                                key={expo.id}
                                className="group rounded-2xl bg-white border border-slate-200/70 shadow-sm overflow-hidden"
                            >
                                <div className="relative">
                                    <Cover url={expo.imageUrl} title={expo.title} className="aspect-[16/9]" />
                                    <button
                                        onClick={() => setExpos((previous) => previous.filter((item) => item.id !== expo.id))}
                                        title="Retirer cette exposition"
                                        aria-label="Retirer cette exposition"
                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                <div className="p-4 space-y-1.5">
                                    <p className="text-sm font-extrabold text-slate-900 leading-snug">{expo.title}</p>
                                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        <span>
                                            {[expo.venue, expo.city].filter(Boolean).join(" · ") || "Lieu à préciser"}
                                        </span>
                                    </p>
                                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                        <CalendarDays className="h-3 w-3" />
                                        <span>
                                            {expo.startDate || expo.endDate
                                                ? `${formatDate(expo.startDate)}${expo.endDate ? ` → ${formatDate(expo.endDate)}` : ""}`
                                                : "Dates à préciser"}
                                        </span>
                                    </p>
                                    {expo.link && (
                                        <a
                                            href={expo.link}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline"
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                            <span>Voir les détails</span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
