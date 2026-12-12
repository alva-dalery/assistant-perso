/**
 * Couvertures et métadonnées des livres empruntés (emails de la BM Lyon).
 *
 * La recherche automatique passe par `/api/book-lookup` (Apple Books FR, Open Library,
 * Google Books et recherche d'images sur internet) afin de :
 *  - retrouver le **titre complet** (sous-titre compris) ;
 *  - retrouver le **prénom + nom** de l'auteur ;
 *  - récupérer une liste de couvertures candidates.
 * Le lien de l'image peut ensuite être corrigé à la main ; ce choix est mémorisé
 * dans le navigateur, comme les autres mémoires de l'application.
 */

import { initialBooks, initialExpos, initialMovies } from "@/lib/initialCultureData";
import type { BookItem, CultureStatus, ExpoItem, MovieItem } from "@/types";

const STORAGE_KEY = "assistantPerso.loanCovers.v1";
const META_STORAGE_KEY = "assistantPerso.loanMeta.v1";
const EXTENSIONS_STORAGE_KEY = "assistantPerso.loanExtensions.v1";
const DUE_OVERRIDES_STORAGE_KEY = "assistantPerso.loanDueOverrides.v1";
const VALIDATED_STORAGE_KEY = "assistantPerso.loanValidated.v1";
const CULTURE_STORAGE_KEY = "assistantPerso.culture.v1";

export interface LoanMetaOverride {
    title?: string;
    author?: string;
}

export interface BookLookup {
    /** Titre complet tel que catalogué (sous-titre inclus). */
    title: string | null;
    /** Auteurs au format « Prénom Nom ». */
    authors: string[];
    /** Couvertures candidates, la plus grande d'abord. */
    covers: string[];
}

const EMPTY_LOOKUP: BookLookup = { title: null, authors: [], covers: [] };

/** Clé stable d'un ouvrage (titre + auteur, insensible à la casse et aux accents). */
export function loanCoverKey(title: string, author: string | null): string {
    return `${normalize(title)}|${normalize(author ?? "")}`;
}

function normalize(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9 ]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/** Met en forme un titre écrit en capitales par la bibliothèque. */
export function titleCase(value: string): string {
    if (value !== value.toUpperCase()) return value;
    return value
        .toLowerCase()
        .replace(/(^|[\s'’\-])([a-zà-ÿ])/g, (_match, prefix: string, letter: string) => {
            return `${prefix}${letter.toUpperCase()}`;
        });
}

const LOOKUP_CACHE = new Map<string, BookLookup>();
const LOOKUP_PROMISES = new Map<string, Promise<BookLookup>>();

/**
 * Recherche le titre complet, les auteurs et les couvertures d'un ouvrage.
 * Les résultats (même vides) sont mis en cache pour la session.
 */
export async function lookupBook(
    title: string,
    author: string | null,
    options?: { force?: boolean }
): Promise<BookLookup> {
    if (!title.trim()) return EMPTY_LOOKUP;
    const key = loanCoverKey(title, author);
    if (options?.force) LOOKUP_CACHE.delete(key);

    const cached = LOOKUP_CACHE.get(key);
    if (cached) return cached;

    const running = LOOKUP_PROMISES.get(key);
    if (running) return running;

    const task = (async (): Promise<BookLookup> => {
        let result = EMPTY_LOOKUP;
        try {
            const params = new URLSearchParams({ title: title.trim() });
            if (author?.trim()) params.set("author", author.trim());
            if (options?.force) params.set("force", "1");

            const response = await fetch(`/api/book-lookup?${params.toString()}`);
            if (response.ok) {
                const data = (await response.json()) as Partial<BookLookup>;
                result = {
                    title: typeof data.title === "string" ? data.title : null,
                    authors: Array.isArray(data.authors) ? data.authors : [],
                    covers: Array.isArray(data.covers) ? data.covers : [],
                };
            }
        } catch {
            result = EMPTY_LOOKUP;
        }

        LOOKUP_CACHE.set(key, result);
        LOOKUP_PROMISES.delete(key);
        return result;
    })();

    LOOKUP_PROMISES.set(key, task);
    return task;
}

/* ----------------------------- Liens choisis à la main ----------------------------- */

export function loadCoverOverrides(): Record<string, string> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return {};
        const result: Record<string, string> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof value === "string" && /^https?:\/\//i.test(value.trim())) {
                result[key] = value.trim();
            }
        }
        return result;
    } catch {
        return {};
    }
}

export function saveCoverOverrides(overrides: Record<string, string>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch {
        // Stockage indisponible : le lien reste valable pour la session.
    }
}

export function loadLoanExtensions(): Record<string, boolean> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(EXTENSIONS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return {};
        const result: Record<string, boolean> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (value === true) result[key] = true;
        }
        return result;
    } catch {
        return {};
    }
}

export function saveLoanExtensions(extensions: Record<string, boolean>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(EXTENSIONS_STORAGE_KEY, JSON.stringify(extensions));
    } catch {
        // Stockage indisponible : la prolongation reste valable pour la session.
    }
}

export function loadLoanDueOverrides(): Record<string, string> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(DUE_OVERRIDES_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return {};
        const result: Record<string, string> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
                result[key] = value;
            }
        }
        return result;
    } catch {
        return {};
    }
}

export function saveLoanDueOverrides(overrides: Record<string, string>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(DUE_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
    } catch {
        // Stockage indisponible : la date reste valable pour la session.
    }
}

export function loadLoanMetaOverrides(): Record<string, LoanMetaOverride> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(META_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return {};
        const result: Record<string, LoanMetaOverride> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (!value || typeof value !== "object") continue;
            const entry = value as Record<string, unknown>;
            const title = typeof entry.title === "string" ? entry.title.trim() : "";
            const author = typeof entry.author === "string" ? entry.author.trim() : "";
            if (title || author) {
                result[key] = {
                    ...(title ? { title } : {}),
                    ...(author ? { author } : {}),
                };
            }
        }
        return result;
    } catch {
        return {};
    }
}

export function saveLoanMetaOverrides(overrides: Record<string, LoanMetaOverride>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(overrides));
    } catch {
        // Stockage indisponible : la modification reste valable pour la session.
    }
}

export function loadValidatedLoans(): Record<string, boolean> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(VALIDATED_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return {};
        const result: Record<string, boolean> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (value === true) result[key] = true;
        }
        return result;
    } catch {
        return {};
    }
}

export function saveValidatedLoans(validated: Record<string, boolean>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(VALIDATED_STORAGE_KEY, JSON.stringify(validated));
    } catch {
        // Stockage indisponible : la validation reste valable pour la session.
    }
}

export interface CultureBookInput {
    title: string;
    author: string | null;
    coverUrl?: string | null;
    dueDate?: string | null;
    extended?: boolean;
    status?: CultureStatus;
    library?: boolean;
}

/**
 * Ajoute un ou plusieurs livres validés dans le module Culture (`assistantPerso.culture.v1`),
 * en évitant les doublons sur le titre normalisé. Retourne le nombre de livres ajoutés.
 */
export function addBooksToCulture(items: CultureBookInput[]): number {
    if (typeof window === "undefined" || items.length === 0) return 0;
    try {
        const raw = window.localStorage.getItem(CULTURE_STORAGE_KEY);
        let stored: { books: BookItem[]; movies: MovieItem[]; expos: ExpoItem[] } = {
            books: [...initialBooks],
            movies: [...initialMovies],
            expos: [...initialExpos],
        };
        if (raw) {
            const parsed = JSON.parse(raw) as Partial<typeof stored>;
            stored = {
                books: Array.isArray(parsed.books) ? parsed.books : [...initialBooks],
                movies: Array.isArray(parsed.movies) ? parsed.movies : [...initialMovies],
                expos: Array.isArray(parsed.expos) ? parsed.expos : [...initialExpos],
            };
        }

        const existingTitles = new Set(stored.books.map((b) => normalize(b.title)));
        let added = 0;

        for (const item of items) {
            const cleanTitle = item.title.trim();
            if (!cleanTitle) continue;
            const norm = normalize(cleanTitle);
            if (existingTitles.has(norm)) continue;
            existingTitles.add(norm);

            const isLib = item.library ?? true;
            stored.books.unshift({
                id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                title: cleanTitle,
                author: item.author?.trim() || "Auteur inconnu",
                coverUrl: item.coverUrl?.trim() || undefined,
                status: item.status ?? "reading",
                library: isLib || undefined,
                dueDate: item.dueDate || undefined,
                extended: item.extended || undefined,
                notes: isLib
                    ? item.dueDate
                        ? `BM Lyon — À rendre le ${item.dueDate}`
                        : "BM Lyon"
                    : undefined,
            });
            added += 1;
        }

        window.localStorage.setItem(CULTURE_STORAGE_KEY, JSON.stringify(stored));
        window.dispatchEvent(new Event("assistantPerso:cultureUpdated"));
        fetch("/api/state?key=culture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: stored }),
        }).catch(() => {});
        return added;
    } catch {
        return 0;
    }
}

/** Retire un ou plusieurs livres du module Culture (`assistantPerso.culture.v1`). */
export function removeBooksFromCulture(titles: string[]): number {
    if (typeof window === "undefined" || titles.length === 0) return 0;
    try {
        const raw = window.localStorage.getItem(CULTURE_STORAGE_KEY);
        if (!raw) return 0;
        const parsed = JSON.parse(raw) as {
            books?: BookItem[];
            movies?: MovieItem[];
            expos?: ExpoItem[];
        };
        if (!Array.isArray(parsed.books)) return 0;

        const targets = new Set(titles.map((t) => normalize(t)).filter(Boolean));
        const before = parsed.books.length;
        const remaining = parsed.books.filter((b) => !targets.has(normalize(b.title)));
        const removed = before - remaining.length;

        const nextStored = { ...parsed, books: remaining };
        window.localStorage.setItem(
            CULTURE_STORAGE_KEY,
            JSON.stringify(nextStored)
        );
        window.dispatchEvent(new Event("assistantPerso:cultureUpdated"));
        fetch("/api/state?key=culture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: nextStored }),
        }).catch(() => {});
        return removed;
    } catch {
        return 0;
    }
}

/* ----------------------------- Affichage des images ----------------------------- */

/**
 * Les couvertures sont servies par notre propre route `/api/cover` : cela évite
 * les blocages de hotlink, les redirections refusées et les pixels factices.
 */
export function coverSrc(url: string | null | undefined): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) return null;
    return `/api/cover?url=${encodeURIComponent(trimmed)}`;
}
