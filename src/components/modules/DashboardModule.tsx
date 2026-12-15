import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Check,
  Truck,
  ExternalLink,
  ChevronDown,
  Trash2,
  Mail,
  Scale,
  FolderGit2,
  ArrowUpRight,
  ArrowRight,
  X,
  Edit3,
  MapPin,
  Moon,
  Footprints,
  Activity,
  Sparkles,
  Send,
  Loader2,
  Dumbbell,
  Utensils,
  SportShoe,
  Shirt,
  Library,
  Wallet,
  BedDouble,
  Plane,
  Bus,
  TrainFront,
  Car,
  Ship,
  Smartphone,
  ShieldCheck,
  Compass,
  Cigarette,
  MoreVertical,
  Hand,
} from "lucide-react";
import { PBA_CIRCUITS, PBA_ROUTINE_NUMBERS } from "@/lib/techniquesData";
import { PbaPointDiagram } from "@/components/PbaPointDiagram";
import type {
  BookItem,
  BrainDumpConfirmAction,
  DisputeCase,
  HealthData,
  LiveEmailSummary,
  ModuleType,
  MoodState,
  OutfitSuggestion,
  PantryItem,
  PersonalProject,
  RecipeItem,
  ReminderItem,
  UserProfile,
  WorkoutLog,
} from "@/types";
import {
  learnLabelEdit,
  loadParcels,
  removeParcel,
  TRACKING_EVENT,
  updateParcel,
} from "@/lib/trackingMemory";
import type { SavedParcel } from "@/lib/trackingMemory";
import { getLaPosteHeaders, aiPost } from "@/lib/aiClient";
import { todayDateString } from "@/lib/storage";

const FRENCH_MONTHS: Record<string, number> = {
  janvier: 0,
  fevrier: 1,
  février: 1,
  mars: 2,
  avril: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  aout: 7,
  août: 7,
  septembre: 8,
  octobre: 9,
  novembre: 10,
  decembre: 11,
  décembre: 11,
};

function formatSingleTime(rawTime: string): string {
  const m = rawTime.trim().match(/^(\d{1,2})(?:[:h](\d{2})|h)?$/i);
  if (!m) return rawTime.trim();
  const h = Number(m[1]);
  const min = m[2];
  return min && min !== "00" ? `${h}h${min}` : `${h}h`;
}

function compactTimeSlot(rawSlot: string): string {
  const range = rawSlot.match(
    /(?:entre|de|à partir de)?\s*(\d{1,2}(?:[:h]\d{2}|h))\s*(?:et|à|[-–—])\s*(\d{1,2}(?:[:h]\d{2}|h))/i
  );
  if (range?.[1] && range?.[2]) {
    return `${formatSingleTime(range[1])}-${formatSingleTime(range[2])}`;
  }
  return rawSlot.trim();
}

function extractTimeSlotFromHistory(history: string[]): string | null {
  for (const line of history) {
    if (!/livr/i.test(line)) continue;
    const match = line.match(
      /(?:entre|de|à partir de)\s+\d{1,2}(?:[:h]\d{2}|h)\s*(?:et|à|[-–—])\s*\d{1,2}(?:[:h]\d{2}|h)/i
    );
    if (match?.[0]) return compactTimeSlot(match[0]);
  }
  return null;
}

function formatDeliveryDisplay(
  raw: string,
  history: string[] = []
): { headline: string; detail: string | null } {
  const timeMatch = raw.match(/\(([^)]+)\)\s*$/);
  const inlineTimeMatch = !timeMatch
    ? raw.match(
        /\b((?:(?:entre|de|à partir de)\s+)?\d{1,2}(?:[:h]\d{2}|h)\s*(?:et|à|[-–—])\s*\d{1,2}(?:[:h]\d{2}|h))\s*$/i
      )
    : null;
  const rawSlot = timeMatch?.[1] ?? inlineTimeMatch?.[1] ?? null;
  const timeSlot = rawSlot ? compactTimeSlot(rawSlot) : extractTimeSlotFromHistory(history);
  const dateOnly = timeMatch
    ? raw.slice(0, timeMatch.index).trim()
    : inlineTimeMatch
      ? raw.slice(0, inlineTimeMatch.index).trim()
      : raw.trim();

  // Fourchette de dates : on l'affiche telle quelle.
  if (/\s[–-]\s/.test(dateOnly)) {
    return {
      headline: timeSlot ? `${dateOnly} ${timeSlot}` : dateOnly,
      detail: null,
    };
  }

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let targetDate: Date | null = null;

  if (/^aujourd['’]?hui$/i.test(dateOnly)) {
    targetDate = todayMidnight;
  } else if (/^demain$/i.test(dateOnly)) {
    targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  } else {
    const numMatch = dateOnly.match(/(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?/);
    if (numMatch) {
      const day = Number(numMatch[1]);
      const month = Number(numMatch[2]) - 1;
      const rawYear = numMatch[3] ? Number(numMatch[3]) : now.getFullYear();
      const year = rawYear < 100 ? 2000 + rawYear : rawYear;
      targetDate = new Date(year, month, day);
    } else {
      const textMatch = dateOnly.match(
        /(\d{1,2})\s+(janvier|janv\.?|f[ée]vrier|f[ée]vr\.?|mars|avril|avr\.?|mai|juin|juillet|juil\.?|ao[uû]t|septembre|sept\.?|octobre|oct\.?|novembre|nov\.?|d[ée]cembre|d[ée]c\.?)(?:\s+(20\d{2}))?/i
      );
      if (textMatch) {
        const day = Number(textMatch[1]);
        const monthKey = textMatch[2].toLowerCase().replace(/\.$/, "");
        const abbrMap: Record<string, number> = {
          ...FRENCH_MONTHS,
          janv: 0,
          fevr: 1,
          févr: 1,
          avr: 3,
          juil: 6,
          sept: 8,
          oct: 9,
          nov: 10,
          dec: 11,
          déc: 11,
        };
        const month = abbrMap[monthKey];
        const year = textMatch[3] ? Number(textMatch[3]) : now.getFullYear();
        if (month !== undefined) {
          targetDate = new Date(year, month, day);
          if (!textMatch[3] && targetDate.getTime() - todayMidnight.getTime() < -180 * 86_400_000) {
            targetDate = new Date(year + 1, month, day);
          }
        }
      }
    }
  }

  const withTime = (label: string) => (timeSlot ? `${label} ${timeSlot}` : label);

  if (targetDate && !Number.isNaN(targetDate.getTime())) {
    const diffDays = Math.round(
      (targetDate.getTime() - todayMidnight.getTime()) / 86_400_000
    );
    if (diffDays === 0) return { headline: withTime("Aujourd'hui"), detail: null };
    if (diffDays === 1) return { headline: withTime("Demain"), detail: null };
    if (diffDays === 2) return { headline: withTime("Après-demain"), detail: null };
    if (diffDays === 3) return { headline: withTime("Dans 3 jours"), detail: null };
  }

  return { headline: withTime(dateOnly), detail: null };
}

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function toIsoDate(year: number, monthZeroIndexed: number, day: number): string {
  return `${year}-${String(monthZeroIndexed + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface DashboardModuleProps {
  user: UserProfile;
  liveEmails: LiveEmailSummary[];
  gmailConfigured: boolean | null;
  gmailLoading: boolean;
  onRefreshLivePreview: () => void;
  outfit: OutfitSuggestion;
  health: HealthData;
  recipes: RecipeItem[];
  pantry: PantryItem[];
  disputes: DisputeCase[];
  projects: PersonalProject[];
  reminders: ReminderItem[];
  workoutLogs: WorkoutLog[];
  onAddReminder: (reminder: Omit<ReminderItem, "id" | "completed">) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onNavigate: (module: ModuleType) => void;
  onExecuteAssistantAction?: (action: BrainDumpConfirmAction) => void;
  onSetMood?: (mood: MoodState) => void;
}

const DASHBOARD_MOODS: Array<{ id: MoodState; image: string; label: string; prompt: string }> = [
  { id: "enthousiaste", image: "/moods/enthousiaste.png", label: "Enthousiaste", prompt: "Quelle idée ou quel projet veux-tu lancer ?" },
  { id: "bien", image: "/moods/bien.png", label: "Joyeuse", prompt: "Sur quoi veux-tu avancer sereinement aujourd'hui ?" },
  { id: "reconnaissant", image: "/moods/reconnaissant.png", label: "Apaisée", prompt: "Demande-moi n'importe quoi..." },
  { id: "energique", image: "/moods/energique.png", label: "Énergique", prompt: "Profite de ton élan : quelle priorité on attaque ?" },
  { id: "sensible", image: "/moods/sensible.png", label: "Sensible", prompt: "Besoin d'alléger la journée ou de trier en douceur ?" },
  { id: "disperse", image: "/moods/disperse.png", label: "Dispersée", prompt: "Vide tout ce que tu as en tête, je trie pour toi..." },
  { id: "ennuye", image: "/moods/ennuye.png", label: "Lassée", prompt: "Envie d'une micro-étape rapide de 2 min pour démarrer ?" },
  { id: "anxieux", image: "/moods/anxieux.png", label: "Anxieuse", prompt: "Pose ce qui t'inquiète ici, on fait redescendre la pression..." },
  { id: "enerve", image: "/moods/enerve.png", label: "Énervée", prompt: "Besoin de souffler ou de rédiger une réponse posée ?" },
  { id: "bloque", image: "/moods/bloque.png", label: "Bloquée", prompt: "Sur quelle tâche bloques-tu ? On la découpe en 2 min..." },
  { id: "epuise", image: "/moods/epuise.png", label: "Épuisée", prompt: "Qu'est-ce qu'on peut reporter à demain sans culpabilité ?" },
  { id: "coupable", image: "/moods/coupable.png", label: "Coupable", prompt: "On pose le poids et on choisit 1 seul petit geste doux..." },
];

interface AlfredMessage {
  role: "user" | "assistant";
  content: string;
  targetModule?: ModuleType;
  moduleLabel?: string;
  suggestedAction?: BrainDumpConfirmAction;
  actionExecuted?: boolean;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  user,
  liveEmails,
  gmailConfigured,
  gmailLoading,
  onRefreshLivePreview,
  outfit,
  health,
  recipes,
  pantry,
  disputes,
  projects,
  reminders,
  workoutLogs,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onNavigate,
  onExecuteAssistantAction,
  onSetMood,
}) => {
  const [alfredInput, setAlfredInput] = useState("");
  const [alfredLoading, setAlfredLoading] = useState(false);
  const [alfredMessages, setAlfredMessages] = useState<AlfredMessage[]>([]);

  const handleAskAlfred = async (customQuery?: string) => {
    const query = (customQuery ?? alfredInput).trim();
    if (!query || alfredLoading) return;
    if (!customQuery) setAlfredInput("");

    const nextHistory: AlfredMessage[] = [
      ...alfredMessages,
      { role: "user", content: query },
    ];
    setAlfredMessages(nextHistory);
    setAlfredLoading(true);

    try {
      const res = await aiPost<{
        reply: string;
        targetModule: ModuleType;
        moduleLabel: string;
        suggestedAction?: BrainDumpConfirmAction;
      }>("/api/ai/assistant", {
        message: query,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        context: {
          userName: user.name,
          energyToday: user.energyToday,
          moodToday: user.moodToday,
          pendingEmailsCount: liveEmails.filter((e) => e.needsReply && !e.answered).length,
          openRemindersToday: reminders.filter((r) => !r.completed).length,
          disputes: disputes.map((d) => ({
            id: d.id,
            title: d.title,
            adversary: d.adversary,
            status: d.status,
            actionRequired: d.actionRequired,
          })),
          projects: projects.map((p) => ({
            id: p.id,
            title: p.title,
            category: p.category,
          })),
          health: {
            steps: health.steps,
            sleepScore: health.sleepScore,
            sleepHours: health.sleepHours,
            restingHr: health.restingHr,
            hrv: health.hrv,
            weightKg: health.weightKg,
            history7d: health.withingsDetails?.history7d ?? [],
          },
        },
      });

      setAlfredMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          targetModule: res.targetModule,
          moduleLabel: res.moduleLabel,
          suggestedAction: res.suggestedAction,
        },
      ]);
    } catch {
      setAlfredMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Je n'ai pas pu traiter ton demande à l'instant. Essaie à nouveau ou ouvrez directement un module.",
        },
      ]);
    } finally {
      setAlfredLoading(false);
    }
  };
  const [selectedEmailUid, setSelectedEmailUid] = useState<number | null>(null);
  const [parcels, setParcels] = useState<SavedParcel[]>([]);
  const [libraryBooks, setLibraryBooks] = useState<BookItem[]>([]);
  const [readingBooks, setReadingBooks] = useState<BookItem[]>([]);
  const [openParcel, setOpenParcel] = useState<number | null>(null);
  const [editingParcelUid, setEditingParcelUid] = useState<number | null>(null);
  const [editParcelNumber, setEditParcelNumber] = useState("");
  const [editParcelCarrier, setEditParcelCarrier] = useState("");
  const [editParcelTitle, setEditParcelTitle] = useState("");
  const [editParcelCity, setEditParcelCity] = useState("");
  const [editParcelStore, setEditParcelStore] = useState("");
  const [refreshingParcelUid, setRefreshingParcelUid] = useState<number | null>(null);
  const [parcelErrors, setParcelErrors] = useState<Record<number, string>>({});

  // Calendrier réel dynamique (valeur initiale déterministe pour le SSR, puis synchronisée côté client)
  const [todayStr, setTodayStr] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date(2026, 10, 1));

  useEffect(() => {
    const syncLibraryBooks = () => {
      try {
        const raw = window.localStorage.getItem("assistantPerso.culture.v1");
        if (!raw) {
          setLibraryBooks([]);
          return;
        }
        const parsed = JSON.parse(raw) as { books?: BookItem[] };
        const items = Array.isArray(parsed.books) ? parsed.books : [];
        const isLib = (b: BookItem) => Boolean(b.library || b.notes?.startsWith("BM Lyon"));
        const borrowed = items
          .filter(isLib)
          .sort((a, b) => {
            const da = a.dueDate ?? a.notes?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? "9999-12-31";
            const db = b.dueDate ?? b.notes?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? "9999-12-31";
            return da.localeCompare(db);
          });
        setLibraryBooks(borrowed);
        setReadingBooks(items.filter((b) => b.status === "reading" && !isLib(b)));
      } catch {
        setLibraryBooks([]);
        setReadingBooks([]);
      }
    };
    syncLibraryBooks();
    window.addEventListener("assistantPerso:cultureUpdated", syncLibraryBooks);
    window.addEventListener("storage", syncLibraryBooks);
    return () => {
      window.removeEventListener("assistantPerso:cultureUpdated", syncLibraryBooks);
      window.removeEventListener("storage", syncLibraryBooks);
    };
  }, []);

  useEffect(() => {
    const now = new Date();
    const today = todayDateString();
    setTodayStr(today);
    setSelectedDate((prev) => prev || today);
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  }, []);

  // Formulaire rapide "+ Ajouter un rappel"
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [newRemTitle, setNewRemTitle] = useState("");
  const [newRemTime, setNewRemTime] = useState("10:00");
  const [newRemNote, setNewRemNote] = useState("");

  // Budget Voyage Thaïlande : Dépenses du jour + ajout rapide
  interface VoyageExpenseItem {
    id: string;
    label: string;
    category: string;
    amount: number;
    currency: string;
    startDate: string;
    days: number;
    includeInMonthly: boolean;
  }
  const [voyageExpenses, setVoyageExpenses] = useState<VoyageExpenseItem[]>([]);
  const [voyageMonthlyBudget, setVoyageMonthlyBudget] = useState<number>(1500);
  const [voyageLoaded, setVoyageLoaded] = useState(false);
  const [showVoyageAdd, setShowVoyageAdd] = useState(false);
  const [vLabel, setVLabel] = useState("");
  const [vCat, setVCat] = useState("Restos & Courses");
  const [vCatManual, setVCatManual] = useState(false);
  const [vAmount, setVAmount] = useState("");
  const [vCurrency, setVCurrency] = useState<"THB" | "EUR" | "XPF">("THB");
  const [vDate, setVDate] = useState(() => todayDateString());
  const [vDays, setVDays] = useState("1");
  const [vSaving, setVSaving] = useState(false);

  // Édition / Suppression / Swipe / Menu 3 points sur les dépenses du jour du Dashboard
  const [vOpenMenuId, setVOpenMenuId] = useState<string | null>(null);
  const [vSwipeOpenId, setVSwipeOpenId] = useState<string | null>(null);
  const [vSwipeDrag, setVSwipeDrag] = useState<{ id: string; x: number } | null>(null);
  const vTouchRef = React.useRef<{ id: string; x: number; y: number; base: number; lock: "h" | "v" | null } | null>(null);
  const [vEditingId, setVEditingId] = useState<string | null>(null);
  const [vEditLabel, setVEditLabel] = useState("");
  const [vEditCat, setVEditCat] = useState("Restos & Courses");
  const [vEditAmount, setVEditAmount] = useState("");
  const [vEditCurrency, setVEditCurrency] = useState<"THB" | "EUR" | "XPF">("THB");
  const [vEditDate, setVEditDate] = useState("");
  const [vEditDays, setVEditDays] = useState("1");

  useEffect(() => {
    if (!vOpenMenuId) return;
    const close = () => setVOpenMenuId(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [vOpenMenuId]);

  const persistVoyageExpenses = async (next: VoyageExpenseItem[]) => {
    setVoyageExpenses(next);
    try {
      window.localStorage.setItem("thailande-2026-budget-v3", JSON.stringify(next));
      window.dispatchEvent(new Event("budget-updated"));
    } catch {
      // ignore
    }
    try {
      await fetch("/api/voyage-budget", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses: next, monthlyBudget: voyageMonthlyBudget }),
      });
    } catch {
      // ignore
    }
  };

  const startEditVoyageExpense = (item: VoyageExpenseItem) => {
    setVOpenMenuId(null);
    setVSwipeOpenId(null);
    setVEditingId(item.id);
    setVEditLabel(item.label);
    setVEditCat(item.category);
    setVEditAmount(String(item.amount));
    setVEditCurrency(
      item.currency === "EUR" ? "EUR" : item.currency === "XPF" ? "XPF" : "THB"
    );
    setVEditDate(item.startDate || todayDateString());
    setVEditDays(String(Math.max(1, item.days || 1)));
  };

  const handleSaveVoyageEdit = async (id: string) => {
    const num = parseFloat(vEditAmount.replace(",", "."));
    const days = Math.max(1, parseInt(vEditDays, 10) || 1);
    if (!vEditLabel.trim() || Number.isNaN(num) || num <= 0) return;
    const next = voyageExpenses.map((it) =>
      it.id === id
        ? {
            ...it,
            label: vEditLabel.trim(),
            category: vEditCat,
            amount: num,
            currency: vEditCurrency,
            startDate: vEditDate || todayDateString(),
            days,
          }
        : it
    );
    setVEditingId(null);
    await persistVoyageExpenses(next);
  };

  const handleDeleteVoyageExpense = async (id: string) => {
    setVOpenMenuId(null);
    setVSwipeOpenId(null);
    if (vEditingId === id) setVEditingId(null);
    const next = voyageExpenses.filter((it) => it.id !== id);
    await persistVoyageExpenses(next);
  };

  const loadVoyageBudget = useCallback(async () => {
    try {
      const res = await fetch("/api/voyage-budget", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          configured?: boolean;
          data?: { expenses?: VoyageExpenseItem[]; monthlyBudget?: number } | null;
        };
        if (json.configured && json.data && Array.isArray(json.data.expenses)) {
          setVoyageExpenses(json.data.expenses);
          if (typeof json.data.monthlyBudget === "number") {
            setVoyageMonthlyBudget(json.data.monthlyBudget);
          }
          setVoyageLoaded(true);
          return;
        }
      }
    } catch {
      // fallback localStorage
    }
    try {
      const rawExp = window.localStorage.getItem("thailande-2026-budget-v3");
      if (rawExp) setVoyageExpenses(JSON.parse(rawExp) as VoyageExpenseItem[]);
      const rawMonthly = window.localStorage.getItem("thailande-2026-monthly-budget-v2");
      if (rawMonthly) setVoyageMonthlyBudget(parseFloat(rawMonthly) || 1500);
    } catch {
      // ignore
    }
    setVoyageLoaded(true);
  }, []);

  useEffect(() => {
    loadVoyageBudget();
    const onVis = () => {
      if (document.visibilityState === "visible") loadVoyageBudget();
    };
    const onBudget = () => loadVoyageBudget();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("budget-updated", onBudget);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("budget-updated", onBudget);
    };
  }, [loadVoyageBudget]);

  const detectVoyageCategory = (text: string): string => {
    const k = text.toLowerCase();
    if (/massage|spa|foot|reflexo|bien[- ]?[eê]tre|soin|hammam|sauna/.test(k)) return "Massage & bien-être";
    if (/coffee|caf[eé]|latte|matcha|espresso|cappuccino|starbucks|bubble\s?tea/.test(k)) return "Coffee Shop";
    if (/v[eê]tement|fringue|habit|robe|pantalon|short|t-?shirt|chaussure|sandale|maillot|shopping|uniqlo|zara|crocs/.test(k)) return "Vêtements";
    if (/hotel|hôtel|hostel|auberge|guesthouse|airbnb|chambre|nuit|bungalow|resort|condo|room/.test(k)) return "Hébergement";
    if (/vol|avion|etihad|airasia|nok|vietjet|lion|flight|bangkok airways/.test(k)) return "Vol / Avion";
    if (/train|srt|couchette|bts|mrt|métro|metro|skytrain/.test(k)) return "Train";
    if (/bus|minivan|\bvan\b|nakhonchai|sombat/.test(k)) return "Bus / Minivan";
    if (/grab|bolt|taxi|tuk-?tuk|scooter|moto/.test(k)) return "Taxi / Grab / Bolt";
    if (/ferry|bateau|boat|lomprayah|speed\s?boat/.test(k)) return "Ferry / Bateau";
    if (/visa|extension|assurance|chapka|heymondo|acs|safetywing|immigration|tm\.?7/.test(k)) return "Assurance / Visa";
    if (/laverie|linge|lessive|laundry|machine/.test(k)) return "Laverie";
    if (/esim|\bsim\b|saily|\bais\b|true|dtac|internet|forfait|t[ée]l[ée]phone/.test(k)) return "eSIM / Téléphone";
    if (/temple|visite|excursion|plongée|kayak|parc|activité|musée/.test(k)) return "Activités";
    return "Restos & Courses";
  };

  const handleAddVoyageExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(vAmount.replace(",", "."));
    const days = Math.max(1, parseInt(vDays, 10) || 1);
    if (!vLabel.trim() || Number.isNaN(num) || num <= 0 || vSaving) return;
    setVSaving(true);
    const newItem: VoyageExpenseItem = {
      id: `exp-${Date.now()}`,
      label: vLabel.trim(),
      category: vCat,
      amount: num,
      currency: vCurrency,
      startDate: vDate || todayDateString(),
      days,
      includeInMonthly: true,
    };
    const next = [...voyageExpenses, newItem];
    setVoyageExpenses(next);
    try {
      window.localStorage.setItem("thailande-2026-budget-v3", JSON.stringify(next));
      window.dispatchEvent(new Event("budget-updated"));
    } catch {
      // ignore
    }
    try {
      await fetch("/api/voyage-budget", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses: next, monthlyBudget: voyageMonthlyBudget }),
      });
    } catch {
      // ignore
    } finally {
      setVSaving(false);
    }
    setVLabel("");
    setVAmount("");
    setVDays("1");
    setVCat("Restos & Courses");
    setVCatManual(false);
    setShowVoyageAdd(false);
  };

  const refreshParcels = useCallback(() => setParcels(loadParcels()), []);

  const handleRefreshParcelHistory = async (parcel: SavedParcel) => {
    const trackingNumber = parcel.numbers[0];
    if (!trackingNumber || refreshingParcelUid !== null) return;
    setRefreshingParcelUid(parcel.uid);
    setParcelErrors((prev) => {
      const next = { ...prev };
      delete next[parcel.uid];
      return next;
    });
    try {
      const res = await fetch("/api/gmail/tracking-history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getLaPosteHeaders(),
        },
        credentials: "same-origin",
        body: JSON.stringify({ trackingNumber }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: string | null;
        history?: string[];
        note?: string;
        error?: string;
      };
      if (!res.ok) {
        setParcelErrors((prev) => ({
          ...prev,
          [parcel.uid]: data.error || "Impossible de charger l'historique.",
        }));
        setOpenParcel(parcel.uid);
        return;
      }
      const nextHistory =
        Array.isArray(data.history) && data.history.length > 0
          ? data.history
          : parcel.history;
      const updated = updateParcel(parcel.uid, {
        status: data.status || parcel.status,
        history: nextHistory,
      });
      setParcels(updated);
      setOpenParcel(parcel.uid);
      if (data.note && nextHistory.length === 0) {
        setParcelErrors((prev) => ({ ...prev, [parcel.uid]: data.note! }));
      }
    } catch {
      setParcelErrors((prev) => ({
        ...prev,
        [parcel.uid]: "Erreur réseau lors de la récupération Ship24.",
      }));
      setOpenParcel(parcel.uid);
    } finally {
      setRefreshingParcelUid(null);
    }
  };

  useEffect(() => {
    refreshParcels();
    window.addEventListener(TRACKING_EVENT, refreshParcels);
    window.addEventListener("storage", refreshParcels);
    return () => {
      window.removeEventListener(TRACKING_EVENT, refreshParcels);
      window.removeEventListener("storage", refreshParcels);
    };
  }, [refreshParcels]);

  useEffect(() => {
    if (liveEmails.length > 0 && selectedEmailUid === null) {
      setSelectedEmailUid(liveEmails[0].uid);
    }
  }, [liveEmails, selectedEmailUid]);

  const selectedEmail =
    liveEmails.find((e) => e.uid === selectedEmailUid) || liveEmails[0] || null;

  // Métriques réelles pour les 4 cartes pastel
  const openRemindersToday = todayStr
    ? reminders.filter((r) => !r.completed && r.date === todayStr).length
    : 0;
  const activeProjectsCount = projects.filter((p) => p.tasks.some((t) => !t.completed)).length;
  const urgentDisputesCount = disputes.filter((d) => d.status === "action_requise").length;
  const pendingEmailsCount = liveEmails.filter((e) => e.needsReply && !e.answered).length;

  const avgYuka = useMemo(() => {
    const scored = pantry.filter((p) => typeof p.yukaScore === "number");
    if (scored.length === 0) return 0;
    return Math.round(scored.reduce((s, p) => s + (p.yukaScore ?? 0), 0) / scored.length);
  }, [pantry]);

  const weeklyWorkoutMinutes = useMemo(() => {
    if (!todayStr) return 0;
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return workoutLogs
      .filter((l) => new Date(l.completedAt).getTime() >= weekAgo)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
  }, [workoutLogs, todayStr]);

  // Grille du mois calendrier
  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Lundi=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: Array<{ day: number; iso: string; currentMonth: boolean }> = [];
    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const prevDay = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, prevDay);
      cells.push({
        day: prevDay,
        iso: toIsoDate(prevDate.getFullYear(), prevDate.getMonth(), prevDay),
        currentMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: toIsoDate(year, month, d),
        currentMonth: true,
      });
    }
    const trailing = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      const nextDate = new Date(year, month + 1, d);
      cells.push({
        day: d,
        iso: toIsoDate(nextDate.getFullYear(), nextDate.getMonth(), d),
        currentMonth: false,
      });
    }
    return cells;
  }, [viewMonth]);

  const reminderDatesSet = useMemo(
    () => new Set(reminders.filter((r) => !r.completed).map((r) => r.date)),
    [reminders]
  );

  const dayReminders = useMemo(
    () =>
      selectedDate
        ? reminders
            .filter((r) => r.date === selectedDate)
            .sort((a, b) => a.time.localeCompare(b.time))
        : [],
    [reminders, selectedDate]
  );

  const monthLabel = viewMonth.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const selectedDayLabel = useMemo(() => {
    if (!selectedDate) return "Aujourd'hui";
    const d = new Date(`${selectedDate}T12:00:00`);
    if (Number.isNaN(d.getTime())) return selectedDate;
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  }, [selectedDate]);

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemTitle.trim()) return;
    onAddReminder({
      title: newRemTitle.trim(),
      date: selectedDate,
      time: newRemTime || "10:00",
      note: newRemNote.trim() || undefined,
      module: "dashboard",
    });
    setNewRemTitle("");
    setNewRemNote("");
    setShowReminderForm(false);
  };

  const [activePbaNumber, setActivePbaNumber] = useState<number | null>(null);
  const [dashPbaStepIdx, setDashPbaStepIdx] = useState(0);
  const [dashPbaRound, setDashPbaRound] = useState<1 | 2 | 3>(1);
  const dashCarouselRef = useRef<HTMLDivElement | null>(null);
  const dashEdgeTouchXRef = useRef<number | null>(null);
  const routinePbaCircuits = useMemo(
    () => PBA_CIRCUITS.filter((c) => PBA_ROUTINE_NUMBERS.includes(c.number)),
    []
  );
  const selectedDashPba = useMemo(
    () => routinePbaCircuits.find((c) => c.number === activePbaNumber) ?? null,
    [activePbaNumber, routinePbaCircuits]
  );
  const { prevDashPba, nextDashPba } = useMemo(() => {
    if (!selectedDashPba) return { prevDashPba: null, nextDashPba: null };
    const idx = routinePbaCircuits.findIndex((c) => c.number === selectedDashPba.number);
    return {
      prevDashPba: routinePbaCircuits[(idx - 1 + routinePbaCircuits.length) % routinePbaCircuits.length],
      nextDashPba: routinePbaCircuits[(idx + 1) % routinePbaCircuits.length],
    };
  }, [routinePbaCircuits, selectedDashPba]);

  const selectDashPba = (num: number | null) => {
    setActivePbaNumber(num);
    setDashPbaStepIdx(0);
    setDashPbaRound(1);
    if (dashCarouselRef.current) {
      dashCarouselRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  };

  const scrollToDashCard = (idx: number) => {
    setDashPbaStepIdx(idx);
    const el = dashCarouselRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  };

  const mainRecipe = recipes[0];
  const urgentDispute = disputes.find((d) => d.status === "action_requise") || disputes[0];
  const nextProject = projects.find((p) => p.tasks.some((t) => !t.completed)) || projects[0];
  const nextProjectTask = nextProject?.tasks.find((t) => !t.completed);

  return (
    <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6 p-4">
      {/* MAIN CENTER DASHBOARD STAGE */}
      <div className="xl:col-span-8 space-y-6">
        <div className="pt-1 pb-1">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta">
            Bonjour, {user.name}
          </h2>
        </div>

        {/* ALFRED CENTRAL REQUEST BAR */}
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAlfred();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={alfredInput}
              onChange={(e) => setAlfredInput(e.target.value)}
              placeholder={
                DASHBOARD_MOODS.find((m) => m.id === user.moodToday)?.prompt ??
                "Demande-moi n'importe quoi..."
              }
              className="flex-1 px-4 py-3 rounded-[1.5rem] bg-white border border-slate-200/80 shadow-sm text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#121316]"
            />
            <button
              type="submit"
              disabled={alfredLoading || !alfredInput.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-[1.5rem] bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 shrink-0"
            >
              {alfredLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Envoyer</span>
            </button>
          </form>

          {alfredMessages.length > 0 && (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {alfredMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-slate-100 text-slate-800 ml-8"
                      : "bg-white border border-slate-200/80 shadow-sm text-slate-700 mr-4 space-y-2"
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.role === "assistant" && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {msg.targetModule && msg.targetModule !== "dashboard" && (
                        <button
                          type="button"
                          onClick={() => onNavigate(msg.targetModule!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-800"
                        >
                          <span>Ouvrir {msg.moduleLabel ?? msg.targetModule}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                      {msg.suggestedAction && onExecuteAssistantAction && (
                        <button
                          type="button"
                          disabled={msg.actionExecuted}
                          onClick={() => {
                            onExecuteAssistantAction(msg.suggestedAction!);
                            setAlfredMessages((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, actionExecuted: true } : m
                              )
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold disabled:opacity-60"
                        >
                          <Check className="h-3 w-3" />
                          <span>
                            {msg.actionExecuted
                              ? "Action effectuée"
                              : msg.suggestedAction.suggestion}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* DÉPENSES DU JOUR + EN COURS DE LECTURE */}
        {(voyageLoaded || readingBooks.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {voyageLoaded && (() => {
          const THB_RATE = 36.5;
          const XPF_RATE = 119.33174;
          const today = todayStr || todayDateString();
          const dailyTargetEur = voyageMonthlyBudget / 30;
          const dailyTargetThb = Math.round(dailyTargetEur * THB_RATE);

          const toEur = (amt: number, cur: string) =>
            cur === "EUR" ? amt : cur === "XPF" ? amt / XPF_RATE : amt / THB_RATE;

          const addDays = (ymd: string, delta: number) => {
            const [y, m, d] = ymd.split("-").map(Number);
            return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
          };

          const styleForCategory = (cat: string) => {
            switch (cat) {
              case "Hébergement":
                return { Icon: BedDouble, badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", bar: "bg-emerald-600" };
              case "Coffee Shop":
                return { Icon: Cigarette, badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", bar: "bg-emerald-600" };
              case "Vol / Avion":
                return { Icon: Plane, badge: "bg-sky-50 text-sky-700 ring-sky-200", bar: "bg-sky-500" };
              case "Train":
                return { Icon: TrainFront, badge: "bg-blue-50 text-blue-700 ring-blue-200", bar: "bg-blue-600" };
              case "Ferry / Bateau":
                return { Icon: Ship, badge: "bg-blue-50 text-blue-700 ring-blue-200", bar: "bg-blue-500" };
              case "Bus / Minivan":
              case "Laverie":
                return { Icon: Bus, badge: "bg-cyan-50 text-cyan-700 ring-cyan-200", bar: "bg-cyan-500" };
              case "Taxi / Grab / Bolt":
                return { Icon: Car, badge: "bg-teal-50 text-teal-700 ring-teal-200", bar: "bg-teal-500" };
              case "Restos & Courses":
                return { Icon: Utensils, badge: "bg-amber-50 text-amber-700 ring-amber-200", bar: "bg-amber-500" };
              case "Massage":
              case "Massage & bien-être":
                return { Icon: Sparkles, badge: "bg-purple-50 text-purple-700 ring-purple-200", bar: "bg-purple-500" };
              case "Vêtements":
                return { Icon: Shirt, badge: "bg-rose-50 text-rose-700 ring-rose-200", bar: "bg-rose-500" };
              case "Activités":
                return { Icon: Compass, badge: "bg-rose-50 text-rose-700 ring-rose-200", bar: "bg-rose-500" };
              case "Assurance / Visa":
                return { Icon: ShieldCheck, badge: "bg-indigo-50 text-indigo-700 ring-indigo-200", bar: "bg-indigo-500" };
              case "eSIM / Téléphone":
                return { Icon: Smartphone, badge: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200", bar: "bg-fuchsia-500" };
              default:
                return { Icon: Utensils, badge: "bg-amber-50 text-amber-700 ring-amber-200", bar: "bg-amber-500" };
            }
          };

          const todaySegs: {
            item: VoyageExpenseItem;
            label: string;
            color: string;
            badge: string;
            Icon: React.ComponentType<{ className?: string }>;
            eur: number;
          }[] = [];
          let todaySpentEur = 0;
          let prevSpentEur = 0;

          for (const item of voyageExpenses) {
            if (!item.includeInMonthly) continue;
            const days = Math.max(1, item.days || 1);
            const perDayEur = toEur(item.amount, item.currency) / days;
            const start = item.startDate || "2026-12-09";
            const end = addDays(start, days - 1);

            if (today >= start && today <= end) {
              todaySpentEur += perDayEur;
              const st = styleForCategory(item.category);
              todaySegs.push({
                item,
                label: item.label,
                color: st.bar,
                badge: st.badge,
                Icon: st.Icon,
                eur: perDayEur,
              });
            }
            if (today > "2026-12-09") {
              const prevLimit = addDays(today, -1);
              if (start <= prevLimit && end >= "2026-12-09") {
                const a = start < "2026-12-09" ? "2026-12-09" : start;
                const b = end > prevLimit ? prevLimit : end;
                const overlap = Math.floor((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
                if (overlap > 0) prevSpentEur += perDayEur * overlap;
              }
            }
          }

          const remEur = dailyTargetEur - todaySpentEur;
          const remThb = Math.round(remEur * THB_RATE);
          const over = todaySpentEur > dailyTargetEur;
          const nbPrevDays =
            today > "2026-12-09"
              ? Math.floor((Date.parse(today) - Date.parse("2026-12-09")) / 864e5)
              : 0;
          const surplusThb = nbPrevDays > 0 ? Math.round((nbPrevDays * dailyTargetEur - prevSpentEur) * THB_RATE) : 0;
          const fmtThb = (n: number) => {
            const r = Math.round(n);
            return `${r < 0 ? "-" : ""}${Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
          };

          return (
            <div className={`p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-3 ${readingBooks.length > 0 ? "lg:col-span-8" : "lg:col-span-12"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Wallet className="h-4 w-4 text-[#0F4C45] shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 font-jakarta truncate">
                    Dépenses du jour
                  </h3>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      surplusThb >= 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                    title="Surplus / déficit cumulé des jours précédents"
                  >
                    {surplusThb >= 0 ? "+" : ""}
                    {fmtThb(surplusThb)} ฿
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setVDate(today);
                      setShowVoyageAdd((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0F4C45] hover:bg-[#0B3833] text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Ajouter une dépense</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("voyage")}
                    title="Ouvrir Voyage"
                    aria-label="Ouvrir Voyage"
                    className="h-8 w-8 rounded-full bg-slate-100 hover:bg-[#121316] text-slate-900 hover:text-white flex items-center justify-center transition-colors shrink-0"
                  >
                    <ArrowRight className="h-4 w-4 stroke-[2.75]" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-baseline gap-1.5 text-xs">
                <span className={`text-lg font-extrabold ${over ? "text-rose-700" : "text-[#0F4C45]"}`}>
                  {over ? `Dépassé de ${fmtThb(Math.abs(remThb))} ฿` : `Reste ${fmtThb(remThb)} ฿`}
                </span>
                <span className="text-slate-600 font-medium">/ {fmtThb(dailyTargetThb)} ฿</span>
                <span className="text-slate-400">
                  ({Math.abs(remEur).toFixed(2).replace(".", ",")} €)
                </span>
              </div>

              <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
                {todaySegs.map((seg, i) => (
                  <div
                    key={i}
                    className={`h-full transition-all duration-300 ${seg.color}`}
                    style={{ width: `${Math.min(100, (seg.eur / Math.max(0.01, dailyTargetEur)) * 100)}%` }}
                    title={`${seg.label}: ${Math.round(seg.eur * THB_RATE)} ฿`}
                  />
                ))}
              </div>

              {todaySegs.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {todaySegs.map((seg, i) => {
                    const SegIcon = seg.Icon;
                    const item = seg.item;
                    if (vEditingId === item.id) {
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#0F4C45] bg-white p-2.5 text-xs space-y-2 shadow-sm"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={vEditLabel}
                              onChange={(e) => setVEditLabel(e.target.value)}
                              className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                            />
                            <select
                              value={vEditCat}
                              onChange={(e) => setVEditCat(e.target.value)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                            >
                              <option>Restos & Courses</option>
                              <option>Coffee Shop</option>
                              <option>Massage & bien-être</option>
                              <option>Vêtements</option>
                              <option>Laverie</option>
                              <option>Hébergement</option>
                              <option>Vol / Avion</option>
                              <option>Train</option>
                              <option>Bus / Minivan</option>
                              <option>Taxi / Grab / Bolt</option>
                              <option>Ferry / Bateau</option>
                              <option>Assurance / Visa</option>
                              <option>eSIM / Téléphone</option>
                              <option>Activités</option>
                            </select>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={vEditAmount}
                                onChange={(e) => setVEditAmount(e.target.value)}
                                className="flex-1 min-w-0 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                              />
                              <div
                                className="inline-grid grid-cols-3 shrink-0 rounded-full p-0.5"
                                style={{ backgroundColor: "rgba(118,118,128,0.12)" }}
                              >
                                {(
                                  [
                                    ["THB", "฿"],
                                    ["EUR", "€"],
                                    ["XPF", "F"],
                                  ] as const
                                ).map(([code, sym]) => (
                                  <button
                                    key={code}
                                    type="button"
                                    onClick={() => setVEditCurrency(code)}
                                    className={`rounded-full px-2 py-0.5 text-[11px] transition ${
                                      vEditCurrency === code
                                        ? "bg-white font-semibold text-slate-900 shadow-sm"
                                        : "font-medium text-slate-700"
                                    }`}
                                  >
                                    {sym}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input
                              type="date"
                              value={vEditDate}
                              onChange={(e) => setVEditDate(e.target.value)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="1"
                                max="180"
                                value={vEditDays}
                                onChange={(e) => setVEditDays(e.target.value)}
                                className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                              />
                              <span className="text-[11px] text-slate-500">j</span>
                              <div className="ml-auto flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSaveVoyageEdit(item.id)}
                                  className="rounded-lg bg-[#0F4C45] px-2.5 py-1 text-white hover:bg-[#0B3833]"
                                  title="Enregistrer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVEditingId(null)}
                                  className="rounded-lg bg-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-300"
                                  title="Annuler"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const isMenuOpen = vOpenMenuId === item.id;
                    const isSwipeOpen = vSwipeOpenId === item.id;
                    const dragX = vSwipeDrag?.id === item.id ? vSwipeDrag.x : null;
                    const tx = dragX !== null ? dragX : isSwipeOpen ? -88 : 0;

                    return (
                      <div
                        key={`${item.id}-${i}`}
                        className="relative rounded-xl"
                        style={{
                          overflow: isMenuOpen ? "visible" : "hidden",
                          zIndex: isMenuOpen ? 50 : 1,
                        }}
                      >
                        {!isMenuOpen && (dragX !== null || isSwipeOpen) && (
                          <div
                            className="absolute right-0 top-0 bottom-0 flex items-stretch"
                            style={{ width: "88px" }}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditVoyageExpense(item);
                              }}
                              className="flex-1 flex items-center justify-center bg-[#0F4C45] text-white"
                              title="Modifier"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteVoyageExpense(item.id);
                              }}
                              className="flex-1 flex items-center justify-center bg-rose-600 text-white"
                              title="Supprimer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                        <div
                          onTouchStart={(e) => {
                            const t = e.touches[0];
                            vTouchRef.current = {
                              id: item.id,
                              x: t.clientX,
                              y: t.clientY,
                              base: isSwipeOpen ? -88 : 0,
                              lock: null,
                            };
                          }}
                          onTouchMove={(e) => {
                            const ref = vTouchRef.current;
                            if (!ref || ref.id !== item.id) return;
                            const t = e.touches[0];
                            const ax = t.clientX - ref.x;
                            const ay = t.clientY - ref.y;
                            if (ref.lock === null && (Math.abs(ax) > 6 || Math.abs(ay) > 6)) {
                              ref.lock = Math.abs(ax) > Math.abs(ay) ? "h" : "v";
                            }
                            if (ref.lock === "h") {
                              setVSwipeDrag({
                                id: item.id,
                                x: Math.max(-88, Math.min(0, ref.base + ax)),
                              });
                            }
                          }}
                          onTouchEnd={() => {
                            const ref = vTouchRef.current;
                            if (ref && ref.id === item.id && ref.lock === "h" && vSwipeDrag?.id === item.id) {
                              setVSwipeOpenId(vSwipeDrag.x < -36 ? item.id : null);
                            }
                            vTouchRef.current = null;
                            setVSwipeDrag(null);
                          }}
                          onClick={() => {
                            if (isSwipeOpen) setVSwipeOpenId(null);
                          }}
                          style={{
                            position: "relative",
                            transform: `translateX(${tx}px)`,
                            transition: dragX !== null ? "none" : "transform 180ms ease-out",
                            touchAction: "pan-y",
                          }}
                          className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 text-xs shadow-sm"
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ring-1 ${seg.badge}`}
                            >
                              <SegIcon className="h-3 w-3" />
                            </span>
                            <span className="truncate font-medium text-stone-800">{seg.label}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            <span className="font-semibold text-stone-900">
                              {fmtThb(seg.eur * THB_RATE)} ฿{" "}
                              <span className="font-normal text-[10px] text-stone-400">
                                ({seg.eur.toFixed(2).replace(".", ",")} €)
                              </span>
                            </span>
                            <div
                              className="relative hidden shrink-0 sm:block"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => setVOpenMenuId(isMenuOpen ? null : item.id)}
                                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                                title="Actions"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </button>
                              {isMenuOpen && (
                                <div
                                  className="rounded-xl border border-stone-200 bg-white p-1 shadow-md"
                                  style={{
                                    position: "absolute",
                                    right: 0,
                                    top: "100%",
                                    marginTop: "4px",
                                    width: "8.5rem",
                                    zIndex: 60,
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => startEditVoyageExpense(item)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-100"
                                  >
                                    <Edit3 className="h-3.5 w-3.5 text-[#0F4C45]" />
                                    <span>Modifier</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVoyageExpense(item.id)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Supprimer</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {showVoyageAdd && (
                <form
                  onSubmit={handleAddVoyageExpense}
                  className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={vLabel}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVLabel(val);
                      if (!vCatManual) setVCat(detectVoyageCategory(val));
                    }}
                    placeholder="Dépense (ex: Pad Thai, Massage, Grab...)"
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F4C45] focus:outline-none"
                  />
                  <select
                    value={vCat}
                    onChange={(e) => {
                      setVCat(e.target.value);
                      setVCatManual(true);
                    }}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F4C45] focus:outline-none"
                  >
                    <option>Restos & Courses</option>
                    <option>Coffee Shop</option>
                    <option>Massage & bien-être</option>
                    <option>Vêtements</option>
                    <option>Laverie</option>
                    <option>Hébergement</option>
                    <option>Vol / Avion</option>
                    <option>Train</option>
                    <option>Bus / Minivan</option>
                    <option>Taxi / Grab / Bolt</option>
                    <option>Ferry / Bateau</option>
                    <option>Assurance / Visa</option>
                    <option>eSIM / Téléphone</option>
                    <option>Activités</option>
                  </select>
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={vAmount}
                      onChange={(e) => setVAmount(e.target.value)}
                      placeholder="Montant"
                      className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F4C45] focus:outline-none"
                    />
                    <div
                      className="inline-grid grid-cols-3 shrink-0 rounded-full p-0.5"
                      style={{ backgroundColor: "rgba(118,118,128,0.12)" }}
                    >
                      {(
                        [
                          ["THB", "฿"],
                          ["EUR", "€"],
                          ["XPF", "F"],
                        ] as const
                      ).map(([code, sym]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setVCurrency(code)}
                          className={`rounded-full px-3 py-1 text-xs transition ${
                            vCurrency === code
                              ? "bg-white font-semibold text-slate-900 shadow-sm"
                              : "font-medium text-slate-700 hover:text-slate-900"
                          }`}
                        >
                          {sym}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="date"
                    value={vDate}
                    onChange={(e) => setVDate(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F4C45] focus:outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={vDays}
                    onChange={(e) => setVDays(e.target.value)}
                    placeholder="Nb jours"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F4C45] focus:outline-none"
                  />
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowVoyageAdd(false)}
                      className="rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={vSaving}
                      className="rounded-xl bg-[#0F4C45] hover:bg-[#0B3833] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {vSaving ? "Enregistrement..." : "+ Ajouter la dépense"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })()}

        {/* EN COURS DE LECTURE */}
        {readingBooks.length > 0 && (
          <div className={`p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col gap-3 ${voyageLoaded ? "lg:col-span-4" : "lg:col-span-12"}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Library className="h-4 w-4 text-indigo-600 shrink-0" />
                    <h3 className="text-sm font-bold text-slate-900 font-jakarta truncate">
                      En cours de lecture
                    </h3>
                    <span className="text-[11px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded-full shrink-0">
                      {readingBooks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("culture")}
                    title="Ouvrir Culture"
                    aria-label="Ouvrir Culture"
                    className="h-8 w-8 rounded-full bg-slate-100 hover:bg-[#121316] text-slate-900 hover:text-white flex items-center justify-center transition-colors shrink-0"
                  >
                    <ArrowRight className="h-4 w-4 stroke-[2.75]" />
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2.5">
                  {readingBooks.map((book) => (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onNavigate("culture")}
                      title={book.title}
                      aria-label={book.title}
                      className="aspect-[2/3] rounded-lg overflow-hidden bg-white ring-1 ring-black/10 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                    >
                      {book.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-indigo-50 flex items-center justify-center">
                          <Library className="h-5 w-5 text-indigo-500" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
        )}
          </div>
        )}

        {/* ROUTINE PBA RAPIDE SUR LE DASHBOARD */}
        <div className="p-4 sm:p-5 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Hand className="h-4 w-4 text-rose-500" />
              <span>★ Routine PBA</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("sante")}
              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
            >
              Tous les circuits →
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {routinePbaCircuits.map((c) => {
              const active = c.number === activePbaNumber;
              return (
                <button
                  key={c.number}
                  type="button"
                  onClick={() => selectDashPba(active ? null : c.number)}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold border shrink-0 transition-all flex items-center gap-1.5 ${
                    active
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span className="font-mono opacity-80">#{c.number}</span>
                  <span>{c.title.split("—")[0].split("-")[0].trim()}</span>
                </button>
              );
            })}
          </div>

          {selectedDashPba && (
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-900">
                  Circuit {selectedDashPba.number} · {selectedDashPba.title}
                </p>
                <button
                  type="button"
                  onClick={() => selectDashPba(null)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 shrink-0"
                >
                  Fermer
                </button>
              </div>

              {/* Jauge de progression 1 -> 5 + compteur Passage 1/3 */}
              <div className="space-y-1.5 px-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-indigo-700 font-mono">Passage {dashPbaRound} / 3</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((r) => (
                      <span
                        key={r}
                        className={`h-2 w-5 rounded-full transition-all ${
                          r < dashPbaRound
                            ? "bg-emerald-500"
                            : r === dashPbaRound
                              ? "bg-indigo-600"
                              : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedDashPba.points.map((pt, idx) => (
                    <button
                      key={pt.step}
                      type="button"
                      onClick={() => scrollToDashCard(idx)}
                      aria-label={`Aller au point ${pt.step}`}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        dashPbaStepIdx >= selectedDashPba.points.length || idx < dashPbaStepIdx
                          ? "bg-emerald-500"
                          : idx === dashPbaStepIdx
                            ? "bg-indigo-600"
                            : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div
                ref={dashCarouselRef}
                onScroll={() => {
                  const el = dashCarouselRef.current;
                  if (!el) return;
                  const center = el.scrollLeft + el.clientWidth / 2;
                  let closest = 0;
                  let bestDist = Infinity;
                  Array.from(el.children).forEach((child, idx) => {
                    const htmlChild = child as HTMLElement;
                    const childCenter = htmlChild.offsetLeft + htmlChild.offsetWidth / 2;
                    const dist = Math.abs(childCenter - center);
                    if (dist < bestDist) {
                      bestDist = dist;
                      closest = idx;
                    }
                  });
                  if (closest !== dashPbaStepIdx) setDashPbaStepIdx(closest);
                }}
                className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth py-3 px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {selectedDashPba.points.map((pt, idx) => (
                  <div
                    key={pt.step}
                    onTouchStart={(e) => {
                      if (idx !== 0) return;
                      const t = e.touches[0];
                      dashEdgeTouchXRef.current = t ? t.clientX : null;
                    }}
                    onTouchEnd={(e) => {
                      if (idx !== 0 || !prevDashPba) return;
                      const startX = dashEdgeTouchXRef.current;
                      dashEdgeTouchXRef.current = null;
                      const t = e.changedTouches[0];
                      if (startX !== null && t && t.clientX - startX > 40) {
                        if (dashPbaRound > 1) {
                          setDashPbaRound((r) => (r - 1) as 1 | 2 | 3);
                          scrollToDashCard(0);
                        } else {
                          selectDashPba(prevDashPba.number);
                        }
                      }
                    }}
                    className="w-[82%] sm:w-[220px] shrink-0 snap-center p-4 rounded-3xl bg-slate-50 border border-slate-200/90 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.12)] flex flex-col items-center text-center gap-2.5 select-none"
                  >
                    <PbaPointDiagram
                      title={pt.title}
                      side={pt.side}
                      detail={pt.detail}
                      size="card"
                    />
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-mono font-extrabold text-indigo-600 block">
                        Point {pt.step} / 5 {pt.side ? `· ${pt.side}` : ""}
                      </span>
                      <p className="text-xs font-extrabold text-slate-900 leading-tight">{pt.title}</p>
                      {pt.detail && (
                        <p className="text-[11px] text-slate-600 leading-snug">{pt.detail}</p>
                      )}
                    </div>
                  </div>
                ))}

                {/* 6e carte : Fin de passage (1/3, 2/3) ou Fin de circuit (3/3) */}
                <div
                  onTouchStart={(e) => {
                    const t = e.touches[0];
                    dashEdgeTouchXRef.current = t ? t.clientX : null;
                  }}
                  onTouchMove={(e) => {
                    const startX = dashEdgeTouchXRef.current;
                    const t = e.touches[0];
                    if (startX === null || !t) return;
                    if (t.clientX - startX < -35) {
                      dashEdgeTouchXRef.current = null;
                      if (dashPbaRound < 3) {
                        setDashPbaRound((r) => (r + 1) as 1 | 2 | 3);
                        if (dashCarouselRef.current) {
                          dashCarouselRef.current.scrollTo({ left: 0, behavior: "auto" });
                        }
                        setDashPbaStepIdx(0);
                      } else if (nextDashPba) {
                        selectDashPba(nextDashPba.number);
                      }
                    }
                  }}
                  onTouchEnd={() => {
                    dashEdgeTouchXRef.current = null;
                  }}
                  className="w-[82%] sm:w-[220px] shrink-0 snap-center p-5 rounded-3xl bg-emerald-50 border border-emerald-200 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.18)] flex flex-col items-center justify-center text-center gap-3 select-none"
                >
                  <Sparkles className="h-7 w-7 text-emerald-600" />
                  {dashPbaRound < 3 ? (
                    <>
                      <div className="space-y-1">
                        <h5 className="text-sm font-extrabold text-emerald-950">
                          Passage {dashPbaRound} / 3 terminé !
                        </h5>
                        <p className="text-xs text-emerald-800">
                          Chaque circuit se fait 3 fois de suite.
                        </p>
                      </div>
                      <p className="text-[11px] font-bold text-emerald-700 pt-1">
                        ← Glissez à gauche pour le passage {dashPbaRound + 1} / 3
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <h5 className="text-sm font-extrabold text-emerald-950">
                          Circuit {selectedDashPba.number} terminé (3/3) !
                        </h5>
                        <p className="text-xs text-emerald-800">
                          Prenez une grande respiration
                          {selectedDashPba.ecranNeutre ? " en visualisant l'écran neutre." : "."}
                        </p>
                      </div>
                      {nextDashPba && (
                        <p className="text-[11px] font-bold text-emerald-700 pt-1">
                          ← Glissez à gauche pour le circuit {nextDashPba.number}
                        </p>
                      )}
                    </>
                  )}
                </div>
                <div className="w-10 shrink-0" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>

        {/* 3 CARTES GRAPHIQUES WITHINGS : SOMMEIL, PAS DU JOUR, ACTIVITÉS */}
        {(() => {
          const wd = health.withingsDetails;
          const sleepWholeHours = Math.floor(health.sleepHours);
          const sleepRemMin = Math.round((health.sleepHours - sleepWholeHours) * 60);
          const sleepLabel = `${sleepWholeHours}h ${String(sleepRemMin).padStart(2, "0")}`;

          const deep = wd?.deepSleepMin ?? 0;
          const rem = wd?.remSleepMin ?? 0;
          const light = wd?.lightSleepMin ?? 0;
          const awake = wd?.awakeSleepMin ?? 0;
          const totalPhases = deep + rem + light + awake;

          const sleepScoreColor =
            health.sleepScore >= 80
              ? "text-emerald-600 border-emerald-500 bg-emerald-50"
              : health.sleepScore >= 60
                ? "text-amber-600 border-amber-400 bg-amber-50"
                : "text-rose-600 border-rose-400 bg-rose-50";

          const stepsGoal = 10000;
          const stepsPct = Math.min(100, Math.round((health.steps / stepsGoal) * 100));
          const radius = 38;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - stepsPct / 100);
          const arcColor = stepsPct >= 100 ? "#10b981" : "#818cf8";

          const now = new Date();
          const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
          const todaysWorkouts = (wd?.workouts ?? []).filter((w) => w.date === todayYmd);

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Sommeil (sans 2e graphique) */}
              <div
                onClick={() => onNavigate("sante")}
                className="p-4 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm space-y-3 cursor-pointer hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <Moon className="h-4 w-4 text-indigo-500" />
                    <span>Sommeil</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono">{sleepLabel}</p>
                    <p className="text-[11px] text-slate-500">
                      {wd?.sleepEfficiency ? `Efficacité ${wd.sleepEfficiency}%` : "Dernière nuit"}
                    </p>
                  </div>
                  <div
                    className={`h-14 w-14 rounded-full border-4 flex flex-col items-center justify-center shrink-0 ${sleepScoreColor}`}
                  >
                    <span className="text-base font-extrabold font-mono leading-none">
                      {health.sleepScore}
                    </span>
                    <span className="text-[8px] font-bold uppercase opacity-80">/100</span>
                  </div>
                </div>

                {totalPhases > 0 && (
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-100">
                      {deep > 0 && (
                        <div style={{ width: `${(deep / totalPhases) * 100}%` }} className="bg-indigo-700" />
                      )}
                      {rem > 0 && (
                        <div style={{ width: `${(rem / totalPhases) * 100}%` }} className="bg-sky-500" />
                      )}
                      {light > 0 && (
                        <div style={{ width: `${(light / totalPhases) * 100}%` }} className="bg-indigo-300" />
                      )}
                      {awake > 0 && (
                        <div style={{ width: `${(awake / totalPhases) * 100}%` }} className="bg-amber-400" />
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-[10px] font-semibold text-slate-700 pt-0.5">
                      <span className="inline-flex items-center justify-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-indigo-700 shrink-0" />
                        <span>Prof. {Math.floor(deep / 60)}h{String(deep % 60).padStart(2, "0")}</span>
                      </span>
                      <span className="inline-flex items-center justify-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-sky-500 shrink-0" />
                        <span>REM {Math.floor(rem / 60)}h{String(rem % 60).padStart(2, "0")}</span>
                      </span>
                      <span className="inline-flex items-center justify-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-indigo-300 shrink-0" />
                        <span>Lég. {Math.floor(light / 60)}h{String(light % 60).padStart(2, "0")}</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Pas du jour (jauge circulaire uniquement) */}
              <div
                onClick={() => onNavigate("sante")}
                className="p-4 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 cursor-pointer hover:shadow-md transition-shadow"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <Footprints className="h-4 w-4 text-indigo-500" />
                    <span>Pas du jour</span>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 font-mono pt-1">
                    {health.steps.toLocaleString("fr-FR")}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {wd?.distanceKm !== undefined ? `${wd.distanceKm} km` : "pas aujourd'hui"}
                    {wd?.calories !== undefined ? ` · ${wd.calories} kcal` : ""}
                  </p>
                </div>

                <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx={50} cy={50} r={radius} fill="none" stroke="#e2e8f0" strokeWidth="2" />
                    {stepsPct > 0 && (
                      <circle
                        cx={50}
                        cy={50}
                        r={radius}
                        fill="none"
                        stroke={arcColor}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-base font-extrabold text-slate-900 font-mono leading-none">
                      {stepsPct}%
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 font-mono mt-0.5">
                      10 000
                    </span>
                  </div>
                </div>
              </div>

              {/* Activités du jour (ou proposition de marcher) */}
              <div
                onClick={() => onNavigate("sante")}
                className="p-4 rounded-[2rem] bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between gap-3 cursor-pointer hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <SportShoe className="h-4 w-4 text-emerald-600" />
                    <span>Activité du jour</span>
                  </div>
                </div>

                {todaysWorkouts.length > 0 ? (
                  <div className="space-y-1.5">
                    {todaysWorkouts.slice(0, 2).map((w) => (
                      <div
                        key={w.id}
                        className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{w.categoryLabel}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{w.startTime}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-emerald-700 block">
                            {w.durationMin} min
                          </span>
                          {w.calories !== undefined && (
                            <span className="text-[10px] text-slate-500 font-mono">
                              {w.calories} kcal
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 space-y-1">
                    <p className="text-xs font-bold text-emerald-950">
                      Aucune activité aujourd&apos;hui
                    </p>
                    <p className="text-[11px] text-emerald-800 leading-snug">
                      Et si tu allais marcher 15–20 min pour prendre l&apos;air ? 🚶‍♂️
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 4 COMPACT WHITE MICRO-ACTION CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Card 1: Priorité */}
          <div
            onClick={() => onNavigate(urgentDispute ? "litiges" : "projets")}
            className="bg-white border border-slate-200/80 rounded-[2rem] p-4 text-slate-900 flex flex-col justify-between min-h-[120px] shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Scale className="h-4 w-4 text-amber-500" />
                <span>Priorité</span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                {urgentDisputesCount > 0 ? `${urgentDisputesCount} litige${urgentDisputesCount > 1 ? "s" : ""}` : `${openRemindersToday} rappel${openRemindersToday > 1 ? "s" : ""}`}
              </span>
            </div>
            <p className="text-sm font-bold text-slate-900 font-jakarta line-clamp-2 mt-2 leading-snug">
              {nextProjectTask
                ? nextProjectTask.title
                : urgentDispute
                  ? urgentDispute.actionRequired
                  : "Tout est à jour"}
            </p>
          </div>

          {/* Card 2: Sport */}
          <div
            onClick={() => onNavigate("sport")}
            className="bg-white border border-slate-200/80 rounded-[2rem] p-4 text-slate-900 flex flex-col justify-between min-h-[120px] shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Dumbbell className="h-4 w-4 text-emerald-600" />
              <span>Sport</span>
            </div>
            <div className="mt-2 space-y-1.5">
              <p className="text-sm font-bold text-slate-900 font-jakarta leading-tight">
                {user.energyToday === "low"
                  ? "Mobilité douce 8 min"
                  : user.energyToday === "medium"
                    ? "Circuit dopamine 15 min"
                    : "Session puissance 20 min"}
              </p>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#121316] text-white text-[11px] font-bold font-jakarta">
                ▶ Démarrer
              </span>
            </div>
          </div>

          {/* Card 3: Food */}
          <div
            onClick={() => onNavigate("courses")}
            className="bg-white border border-slate-200/80 rounded-[2rem] p-4 text-slate-900 flex flex-col justify-between min-h-[120px] shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Utensils className="h-4 w-4 text-sky-600" />
                <span>Food</span>
              </div>
              <span className="text-[11px] font-bold text-slate-500 font-mono">
                {avgYuka}/100
              </span>
            </div>
            <p className="text-sm font-bold text-slate-900 font-jakarta line-clamp-2 mt-2 leading-snug">
              {mainRecipe ? mainRecipe.title : `${pantry.length} produits en stock`}
            </p>
          </div>

          {/* Card 4: Dressing */}
          <div
            onClick={() => onNavigate("dressing")}
            className="bg-white border border-slate-200/80 rounded-[2rem] p-4 text-slate-900 flex flex-col justify-between min-h-[120px] shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Shirt className="h-4 w-4 text-rose-500" />
              <span>Dressing</span>
            </div>
            <p className="text-sm font-bold text-slate-900 font-jakarta line-clamp-2 mt-2 leading-snug">
              {outfit ? outfit.title : "Tenues & Valise météo"}
            </p>
          </div>
        </div>

        {/* RAPPEL BIBLIOTHÈQUE LYON */}
        {libraryBooks.length > 0 && (() => {
          const urgentCount = libraryBooks.filter((b) => {
            const due = b.dueDate ?? b.notes?.match(/(\d{4}-\d{2}-\d{2})/)?.[1];
            if (!due) return false;
            const days = Math.ceil((new Date(`${due}T23:59:59`).getTime() - Date.now()) / 86_400_000);
            return !Number.isNaN(days) && days <= 7;
          }).length;

          return (
            <div className="bg-amber-50/70 rounded-2xl border border-amber-200/80 p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Library className="h-4 w-4 text-amber-700" />
                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                    Livres à rendre — Bibliothèque Lyon
                  </h3>
                  <span className="text-[11px] font-bold bg-amber-600 text-white px-2 py-0.5 rounded-full">
                    {libraryBooks.length}
                  </span>
                  {urgentCount > 0 && (
                    <span className="text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
                      {urgentCount} urgent{urgentCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("culture")}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 hover:underline"
                >
                  <span>Gérer dans Culture</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
                {libraryBooks.map((book) => {
                  const due = book.dueDate ?? book.notes?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
                  const days = due
                    ? Math.ceil((new Date(`${due}T23:59:59`).getTime() - Date.now()) / 86_400_000)
                    : null;
                  const overdue = days !== null && days < 0;
                  const soon = days !== null && days >= 0 && days <= 7;
                  const formattedDue = due
                    ? new Date(`${due}T12:00:00`).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "short",
                      })
                    : null;

                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onNavigate("culture")}
                      title={`${book.title}${formattedDue ? ` — À rendre le ${formattedDue}` : ""}`}
                      aria-label={book.title}
                      className={`group relative aspect-[2/3] rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all ${
                        overdue
                          ? "ring-2 ring-rose-500"
                          : soon
                            ? "ring-2 ring-amber-500"
                            : "ring-1 ring-black/10"
                      }`}
                    >
                      {book.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-amber-100 flex items-center justify-center">
                          <Library className="h-5 w-5 text-amber-700" />
                        </div>
                      )}
                      {formattedDue && (
                        <span
                          className={`absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold text-white shadow ${
                            overdue
                              ? "bg-rose-600/90"
                              : soon
                                ? "bg-amber-600/90"
                                : "bg-slate-900/75"
                          }`}
                        >
                          {formattedDue}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* COLIS EN COURS */}
        {parcels.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Truck className="h-4 w-4 text-violet-600" />
                Colis en cours
              </h3>
              <span className="text-[11px] font-bold bg-violet-600 text-white px-2.5 py-0.5 rounded-full">
                {parcels.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {parcels.map((parcel) => {
                const open = openParcel === parcel.uid;
                const number = parcel.numbers[0] ?? "";
                const delivered = Boolean(
                  parcel.status &&
                    /livr/i.test(parcel.status) &&
                    !/en cours|retard|[ée]chec|sera\s+livr|pr[ée]vue|attente/i.test(parcel.status)
                );
                const deliveryValue = delivered
                  ? formatDay(parcel.shippedAt)
                  : parcel.estimatedDelivery || null;
                return (
                  <div
                    key={parcel.uid}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        {parcel.images && parcel.images.length > 0 && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {parcel.images.slice(0, 2).map((imgUrl, idx) => (
                              <img
                                key={`${parcel.uid}-thumb-${idx}`}
                                src={imgUrl}
                                alt={parcel.store}
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                                className="h-12 w-12 rounded-xl object-cover border border-slate-200/80 bg-slate-50"
                              />
                            ))}
                            {parcel.images.length > 2 && (
                              <span className="h-12 w-7 rounded-xl bg-slate-100 border border-slate-200/80 text-[10px] font-bold text-slate-600 flex items-center justify-center">
                                +{parcel.images.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 truncate">
                            {parcel.store}
                          </p>
                          {parcel.productTitle && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingParcelUid(parcel.uid);
                                setEditParcelNumber(parcel.numbers[0] ?? "");
                                setEditParcelCarrier(parcel.carrier ?? "");
                                setEditParcelTitle(parcel.productTitle ?? "");
                                setEditParcelCity(parcel.deliveryCity ?? "");
                                setEditParcelStore(parcel.store ?? "");
                              }}
                              title="Modifier l'intitulé du produit"
                              className="text-left text-[11px] font-semibold text-slate-700 hover:text-violet-700 truncate block max-w-full"
                            >
                              {parcel.productTitle}
                            </button>
                          )}
                          {(parcel.deliveryCity || parcel.carrier) && (
                            <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                              {parcel.deliveryCity && (
                                <span className="inline-flex items-center gap-0.5 text-slate-600 font-semibold">
                                  <MapPin className="h-2.5 w-2.5 text-violet-600 shrink-0" />
                                  <span>{parcel.deliveryCity}</span>
                                </span>
                              )}
                              {parcel.carrier && <span>({parcel.carrier})</span>}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                          delivered
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-violet-50 text-violet-700 border-violet-200"
                        }`}
                      >
                        {parcel.status ?? "En cours"}
                      </span>
                    </div>

                    <div
                      className={`grid gap-2 text-[11px] ${
                        deliveryValue ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">
                          N° de suivi
                        </p>
                        <p className="font-mono text-slate-800 break-all select-all">
                          {number || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">
                          Commandé le
                        </p>
                        <p className="font-semibold text-slate-800">
                          {formatDay(parcel.orderedAt ?? parcel.shippedAt)}
                        </p>
                      </div>
                      {deliveryValue && (() => {
                        const formatted = delivered
                          ? { headline: deliveryValue, detail: null }
                          : formatDeliveryDisplay(deliveryValue, parcel.history);
                        return (
                          <div>
                            <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">
                              {delivered ? "Livré le" : "Livraison prévue"}
                            </p>
                            <p className="font-semibold text-violet-700 leading-tight">
                              {formatted.headline}
                            </p>
                            {formatted.detail && (
                              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                                {formatted.detail}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {parcel.url && (
                        <a
                          href={parcel.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 text-white text-[11px] font-bold hover:bg-violet-700 transition-all"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Suivre</span>
                        </a>
                      )}
                      <button
                        onClick={() => setOpenParcel(open ? null : parcel.uid)}
                        aria-expanded={open}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition-all"
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                        />
                        <span>Historique</span>
                      </button>
                      {number && (
                        <button
                          onClick={() => void handleRefreshParcelHistory(parcel)}
                          disabled={refreshingParcelUid === parcel.uid}
                          title="Actualiser l'historique en direct (Ship24)"
                          className="h-8 w-8 flex items-center justify-center rounded-xl text-slate-500 hover:text-violet-700 hover:bg-violet-50 disabled:opacity-40 transition-all"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              refreshingParcelUid === parcel.uid ? "animate-spin" : ""
                            }`}
                          />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (editingParcelUid === parcel.uid) {
                            setEditingParcelUid(null);
                          } else {
                            setEditingParcelUid(parcel.uid);
                            setEditParcelNumber(parcel.numbers[0] ?? "");
                            setEditParcelCarrier(parcel.carrier ?? "");
                            setEditParcelTitle(parcel.productTitle ?? "");
                            setEditParcelCity(parcel.deliveryCity ?? "");
                            setEditParcelStore(parcel.store ?? "");
                          }
                        }}
                        title="Modifier le colis"
                        className="h-8 w-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition-all"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setParcels(removeParcel(parcel.uid))}
                        aria-label="Retirer ce colis"
                        className="ml-auto h-8 w-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {editingParcelUid === parcel.uid && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const num = editParcelNumber.trim().toUpperCase();
                          const car = editParcelCarrier.trim();
                          const title = editParcelTitle.trim();
                          const city = editParcelCity.trim();
                          const store = editParcelStore.trim();
                          const isColissimo =
                            /colissimo|la poste/i.test(car) ||
                            /^[689][A-Z][0-9A-Z]{11,13}$/.test(num) ||
                            /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(num);
                          const nextUrl =
                            num && isColissimo
                              ? `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(num)}`
                              : parcel.url;
                          if (title && parcel.productTitle) {
                            learnLabelEdit({
                              field: "productTitle",
                              autoValue: parcel.productTitle,
                              userValue: title,
                            });
                          }
                          if (city && parcel.deliveryCity) {
                            learnLabelEdit({
                              field: "deliveryCity",
                              autoValue: parcel.deliveryCity,
                              userValue: city,
                            });
                          }
                          const next = updateParcel(parcel.uid, {
                            store: store || parcel.store,
                            numbers: num ? [num] : parcel.numbers,
                            carrier: car || (isColissimo ? "Colissimo" : parcel.carrier),
                            productTitle: title || null,
                            deliveryCity: city || null,
                            url: nextUrl,
                          });
                          setParcels(next);
                          setEditingParcelUid(null);
                        }}
                        className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]"
                      >
                        <input
                          type="text"
                          value={editParcelStore}
                          onChange={(e) => setEditParcelStore(e.target.value)}
                          placeholder="Expéditeur (ex: Kapten & Son)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold"
                        />
                        <input
                          type="text"
                          value={editParcelTitle}
                          onChange={(e) => setEditParcelTitle(e.target.value)}
                          placeholder="Intitulé du produit"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold"
                        />
                        <input
                          type="text"
                          value={editParcelCity}
                          onChange={(e) => setEditParcelCity(e.target.value)}
                          placeholder="Ville (ex: Francheville)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold"
                        />
                        <input
                          type="text"
                          value={editParcelNumber}
                          onChange={(e) => setEditParcelNumber(e.target.value)}
                          placeholder="N° Colissimo (ex: 6A...)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                        />
                        <input
                          type="text"
                          value={editParcelCarrier}
                          onChange={(e) => setEditParcelCarrier(e.target.value)}
                          placeholder="Transporteur"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-violet-600 text-white font-bold hover:bg-violet-700"
                        >
                          Enregistrer
                        </button>
                      </form>
                    )}

                    {open && (
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        {parcelErrors[parcel.uid] && (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                            {parcelErrors[parcel.uid]}
                          </p>
                        )}
                        {parcel.history.length > 0 ? (
                          <ol className="space-y-1.5 text-[11px] text-slate-600">
                            {parcel.history.map((event, index) => (
                              <li key={`${parcel.uid}-${index}`} className="flex gap-2">
                                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-violet-400 shrink-0" />
                                <span>{event}</span>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            Aucun détail de suivi dans l'email : ouvrez le lien du transporteur pour
                            l'historique complet.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* RIGHT SIDE PANEL: Calendrier réel & Rappels */}
      <div className="xl:col-span-4 xl:self-start bg-white/85 backdrop-blur-md rounded-[2.2rem] p-6 border border-slate-200/80 space-y-5 shadow-sm">
        <div>
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
              }
              aria-label="Mois précédent"
              className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDate(todayDateString());
              }}
              className="px-3.5 py-1 rounded-full ios26-glass-subtle font-extrabold text-xs capitalize hover:opacity-90"
              title="Revenir à aujourd'hui"
            >
              {monthLabel}
            </button>
            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
              }
              aria-label="Mois suivant"
              className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500 mb-2">
            <span>LU</span>
            <span>MA</span>
            <span>ME</span>
            <span>JE</span>
            <span>VE</span>
            <span>SA</span>
            <span>DI</span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-700">
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayStr;
              const hasReminders = reminderDatesSet.has(cell.iso);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`relative h-7 w-7 rounded-full flex items-center justify-center mx-auto transition-all ${
                    isSelected
                      ? "bg-sky-500 text-white font-extrabold shadow-md shadow-sky-500/30"
                      : isToday
                        ? "bg-slate-900 text-white font-bold"
                        : cell.currentMonth
                          ? "hover:bg-white/60 text-slate-700"
                          : "text-slate-400 opacity-50 hover:bg-white/40"
                  }`}
                >
                  <span>{cell.day}</span>
                  {hasReminders && (
                    <span
                      className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                        isToday && !isSelected ? "bg-[#f7da64]" : "bg-teal-600"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReminderForm((v) => !v)}
            className="flex-1 py-2.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/20"
          >
            {showReminderForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showReminderForm ? "Fermer" : "Ajouter un rappel"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              refreshParcels();
              onRefreshLivePreview();
            }}
            title="Rafraîchir colis et emails"
            className="h-9 w-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${gmailLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {showReminderForm && (
          <form
            onSubmit={handleCreateReminder}
            className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
          >
            <div className="flex gap-2">
              <input
                type="time"
                value={newRemTime}
                onChange={(e) => setNewRemTime(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-mono"
              />
              <input
                type="text"
                value={newRemTitle}
                onChange={(e) => setNewRemTitle(e.target.value)}
                placeholder="Titre du rappel..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs"
                autoFocus
              />
            </div>
            <input
              type="text"
              value={newRemNote}
              onChange={(e) => setNewRemNote(e.target.value)}
              placeholder="Note optionnelle..."
              className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs"
            />
            <button
              type="submit"
              disabled={!newRemTitle.trim()}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold text-xs disabled:opacity-40"
            >
              Enregistrer pour le {selectedDayLabel}
            </button>
          </form>
        )}

        {/* Day Timeline */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-slate-900 tracking-tight capitalize">
              {selectedDayLabel}
            </h4>
            <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
              {dayReminders.length} rappel(s)
            </span>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {dayReminders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Aucun rappel pour cette journée.
              </p>
            ) : (
              dayReminders.map((rem) => (
                <div key={rem.id} className="flex items-start gap-2.5 text-xs">
                  <span className="text-[11px] font-mono text-slate-400 w-10 pt-2 shrink-0">
                    {rem.time}
                  </span>
                  <div
                    className={`flex-1 p-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                      rem.completed
                        ? "bg-slate-50 border-slate-200/60 opacity-60"
                        : "bg-[#fef7db]/70 border-[#f7da64]/60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleReminder(rem.id)}
                      className="flex items-center gap-2 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`h-4 w-4 rounded-md flex items-center justify-center shrink-0 border ${
                          rem.completed
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-white border-slate-300"
                        }`}
                      >
                        {rem.completed && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`font-bold text-slate-900 truncate ${
                            rem.completed ? "line-through" : ""
                          }`}
                        >
                          {rem.title}
                        </p>
                        {rem.note && (
                          <p className="text-[10px] text-slate-600 truncate">{rem.note}</p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      aria-label="Supprimer ce rappel"
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
