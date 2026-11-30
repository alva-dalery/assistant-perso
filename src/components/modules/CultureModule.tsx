"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowRight,
    BookOpen,
    CalendarDays,
    CalendarPlus,
    Check,
    ExternalLink,
    Film,
    Library,
    Loader2,
    MapPin,
    PenLine,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import type { BookItem, CultureStatus, ExpoItem, MovieItem } from "@/types";
import { initialBooks, initialExpos, initialMovies } from "@/lib/initialCultureData";
import { coverSrc, lookupBook } from "@/lib/loanCovers";

const STORAGE_KEY = "assistantPerso.culture.v1";

const BOOK_STATUS_LABEL: Record<CultureStatus, string> = {
    wishlist: "À lire",
    reading: "En cours",
    owned: "Ma bibliothèque",
};

const MOVIE_STATUS_LABEL: Record<CultureStatus, string> = {
    wishlist: "À voir",
    reading: "En cours",
    owned: "Ma collection",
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
}> = ({ url, title, className = "" }) => {
    const [broken, setBroken] = useState(false);

    return (
        <div
            className={`relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 ${className}`}
        >
            {url && !broken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={url}
                    alt={`Couverture de ${title}`}
                    loading="lazy"
                    onError={() => setBroken(true)}
                    className="h-full w-full object-cover"
                />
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

export const CultureModule: React.FC = () => {
    const [tab, setTab] = useState<"expos" | "books" | "movies">("books");
    const [books, setBooks] = useState<BookItem[]>(initialBooks);
    const [movies, setMovies] = useState<MovieItem[]>(initialMovies);
    const [expos, setExpos] = useState<ExpoItem[]>(initialExpos);

    const [bookFilter, setBookFilter] = useState<"all" | CultureStatus | "library">("all");
    const [selectedLibraryBooks, setSelectedLibraryBooks] = useState<Record<string, boolean>>({});
    const [bulkLibraryDueDate, setBulkLibraryDueDate] = useState("");
    const [movieFilter, setMovieFilter] = useState<"all" | CultureStatus>("all");
    const [cityFilter, setCityFilter] = useState("");

    const [feedback, setFeedback] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);

    // Formulaires
    const [showBookForm, setShowBookForm] = useState(false);
    const [bookQuery, setBookQuery] = useState("");
    const [bookStatus, setBookStatus] = useState<CultureStatus>("wishlist");
    const [bookSearching, setBookSearching] = useState(false);

    const [showMovieForm, setShowMovieForm] = useState(false);
    const [movieTitle, setMovieTitle] = useState("");
    const [movieDirector, setMovieDirector] = useState("");
    const [movieYear, setMovieYear] = useState("");
    const [movieCover, setMovieCover] = useState("");
    const [movieStatus, setMovieStatus] = useState<CultureStatus>("wishlist");
    const [movieSearching, setMovieSearching] = useState(false);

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
                    const cleanupFlag = "assistantPerso.cleanup.rnBook.v1";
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
        readFromStorage();
        setLoaded(true);

        window.addEventListener("assistantPerso:cultureUpdated", readFromStorage);
        return () => window.removeEventListener("assistantPerso:cultureUpdated", readFromStorage);
    }, []);

    useEffect(() => {
        if (!loaded) return;
        try {
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({ books, movies, expos } satisfies StoredCulture)
            );
        } catch {
            // quota / navigation privée : on ignore
        }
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
        () => (movieFilter === "all" ? movies : movies.filter((movie) => movie.status === movieFilter)),
        [movies, movieFilter]
    );
    const filteredExpos = useMemo(() => {
        const city = cityFilter.trim().toLowerCase();
        if (!city) return expos;
        return expos.filter(
            (expo) =>
                expo.city.toLowerCase().includes(city) || expo.venue.toLowerCase().includes(city)
        );
    }, [expos, cityFilter]);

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

    const addMovie = () => {
        if (!movieTitle.trim()) {
            setFeedback("Indiquez au moins le titre du film.");
            return;
        }
        setMovies((previous) => [
            {
                id: newId("movie"),
                title: movieTitle.trim(),
                director: movieDirector.trim() || undefined,
                year: movieYear.trim() || undefined,
                coverUrl: movieCover.trim() || undefined,
                status: movieStatus,
            },
            ...previous,
        ]);
        setMovieTitle("");
        setMovieDirector("");
        setMovieYear("");
        setMovieCover("");
        setMovieStatus("wishlist");
        setShowMovieForm(false);
        setFeedback("Film ajouté.");
    };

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
                        Expositions près de chez toi, livres et films — rangés par couvertures.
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
                        {movies.length} film{movies.length > 1 ? "s" : ""}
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
                        ["books", `Livres (${books.length})`, BookOpen],
                        ["movies", `Films (${movies.length})`, Film],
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

            {/* FILMS */}
            {tab === "movies" && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    ["all", `Tous (${movies.length})`],
                                    ["wishlist", `À voir (${movies.filter((m) => m.status === "wishlist").length})`],
                                    ["reading", `En cours (${movies.filter((m) => m.status === "reading").length})`],
                                    ["owned", `Ma collection (${movies.filter((m) => m.status === "owned").length})`],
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
                        </div>

                        <button
                            onClick={() => setShowMovieForm((value) => !value)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                        >
                            {showMovieForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            <span>{showMovieForm ? "Fermer" : "Ajouter un film"}</span>
                        </button>
                    </div>

                    {showMovieForm && (
                        <div className="p-5 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    value={movieTitle}
                                    onChange={(event) => setMovieTitle(event.target.value)}
                                    placeholder="Titre *"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={movieDirector}
                                    onChange={(event) => setMovieDirector(event.target.value)}
                                    placeholder="Réalisateur"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={movieYear}
                                    onChange={(event) => setMovieYear(event.target.value)}
                                    placeholder="Année"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <input
                                    value={movieCover}
                                    onChange={(event) => setMovieCover(event.target.value)}
                                    placeholder="URL de l'affiche"
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                />
                                <select
                                    value={movieStatus}
                                    onChange={(event) => setMovieStatus(event.target.value as CultureStatus)}
                                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="wishlist">À voir</option>
                                    <option value="reading">En cours</option>
                                    <option value="owned">Je l'ai déjà</option>
                                </select>
                                <button
                                    onClick={() => void lookupMovie()}
                                    disabled={movieSearching}
                                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 disabled:opacity-60"
                                >
                                    {movieSearching ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Search className="h-3.5 w-3.5" />
                                    )}
                                    <span>Chercher l'affiche</span>
                                </button>
                            </div>
                            <button
                                onClick={addMovie}
                                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                            >
                                Ajouter le film
                            </button>
                        </div>
                    )}

                    {filteredMovies.length === 0 && (
                        <p className="text-xs text-slate-500 p-4">Aucun film dans cette catégorie.</p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredMovies.map((movie) => (
                            <div
                                key={movie.id}
                                className="group rounded-2xl bg-white border border-slate-200/70 shadow-sm overflow-hidden"
                            >
                                <div className="relative">
                                    <Cover url={movie.coverUrl} title={movie.title} className="aspect-[2/3]" />
                                    <button
                                        onClick={() => setMovies((previous) => previous.filter((item) => item.id !== movie.id))}
                                        title="Retirer ce film"
                                        aria-label="Retirer ce film"
                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                <div className="p-3 space-y-1.5">
                                    <p className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2">
                                        {movie.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {[movie.director, movie.year].filter(Boolean).join(" · ") || "Réalisateur inconnu"}
                                    </p>
                                    <select
                                        value={movie.status}
                                        onChange={(event) =>
                                            setMovies((previous) =>
                                                previous.map((item) =>
                                                    item.id === movie.id
                                                        ? { ...item, status: event.target.value as CultureStatus }
                                                        : item
                                                )
                                            )
                                        }
                                        className={`w-full text-[10px] font-bold rounded-lg border px-2 py-1 ${STATUS_STYLE[movie.status]}`}
                                    >
                                        <option value="wishlist">{MOVIE_STATUS_LABEL.wishlist}</option>
                                        <option value="reading">{MOVIE_STATUS_LABEL.reading}</option>
                                        <option value="owned">{MOVIE_STATUS_LABEL.owned}</option>
                                    </select>
                                </div>
                            </div>
                        ))}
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
