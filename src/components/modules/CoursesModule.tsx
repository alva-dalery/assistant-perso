import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ShoppingBag,
  Sparkles,
  Search,
  Plus,
  Coins,
  Camera,
  Check,
  Trash2,
  Loader2,
  AlertCircle,
  ChefHat,
  Wand2,
  X,
  Clock,
  Brain,
  Leaf,
  ShoppingCart,
  Refrigerator,
  PackageCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { aiPost } from "@/lib/aiClient";
import type { EnergyLevel, PantryItem, RecipeItem, ShoppingItem } from "@/types";
import type { ScannedFoodProduct } from "@/app/api/food/scan/route";

interface CoursesModuleProps {
  energyLevel: EnergyLevel;
  pantry: PantryItem[];
  recipes: RecipeItem[];
  shoppingList: ShoppingItem[];
  onAddPantryItem: (item: Omit<PantryItem, "id">) => void;
  onAddMultiplePantryItems: (items: Array<Omit<PantryItem, "id">>) => void;
  onUpdatePantryStatus: (id: string, status: PantryItem["status"]) => void;
  onUpdatePantryQuantity?: (id: string, quantity: string) => void;
  onDeletePantryItem: (id: string) => void;
  onSetRecipes: (recipes: RecipeItem[]) => void;
  onAddShoppingItem: (item: Omit<ShoppingItem, "id" | "checked">) => void;
  onToggleShoppingItem: (id: string) => void;
  onDeleteShoppingItem: (id: string) => void;
  onClearCheckedShopping: () => void;
}

const CATEGORY_META: Record<
  PantryItem["category"],
  { label: string; pillClass: string; accentBorder: string }
> = {
  frais: {
    label: "Frais",
    pillClass: "bg-emerald-100/80 text-emerald-800 border-emerald-200",
    accentBorder: "border-l-emerald-500",
  },
  epicerie: {
    label: "Épicerie",
    pillClass: "bg-amber-100/80 text-amber-800 border-amber-200",
    accentBorder: "border-l-amber-500",
  },
  boissons: {
    label: "Boissons",
    pillClass: "bg-sky-100/80 text-sky-800 border-sky-200",
    accentBorder: "border-l-sky-500",
  },
  surgeles: {
    label: "Surgelés",
    pillClass: "bg-indigo-100/80 text-indigo-800 border-indigo-200",
    accentBorder: "border-l-indigo-500",
  },
};

const NUTRISCORE_COLORS: Record<string, string> = {
  A: "bg-[#038141] text-white",
  B: "bg-[#85BB2F] text-white",
  C: "bg-[#FECB02] text-slate-900",
  D: "bg-[#EE8100] text-white",
  E: "bg-[#E63E11] text-white",
};

const QUICK_SCAN_SUGGESTIONS = [
  "Flocons d'avoine",
  "Chocolat noir 85%",
  "Skyr nature",
  "3017620422003",
];

function getLocalCutoutPhoto(name: string): string | null {
  const n = name.toLowerCase();
  if (/oeuf|œuf/.test(n)) return "/food/oeufs-bio.jpg";
  if (/avocat/.test(n)) return "/food/avocats.jpg";
  if (/pain|levain/.test(n)) return "/food/pain-levain.jpg";
  if (/saumon/.test(n)) return "/food/saumon.jpg";
  if (/graine|cajou|courge/.test(n)) return "/food/graines-cajou.jpg";
  if (/huile.*olive|olive/.test(n)) return "/food/huile-olive.jpg";
  if (/pâte|pate|spaghetti|penne|fusilli|macaroni/.test(n)) return "/food/pates.jpg";
  if (/courgette/.test(n)) return "/food/courgette.jpg";
  if (/salade/.test(n)) return "/food/salade-verte.jpg";
  if (/orange/.test(n)) return "/food/orange.jpg";
  if (/poivre/.test(n)) return "/food/poivre.jpg";
  return null;
}

const QUANTITY_UNITS = [
  { value: "", label: "Nombre" },
  { value: "g", label: "g" },
  { value: "kg", label: "kg" },
  { value: "cl", label: "cl" },
  { value: "ml", label: "ml" },
  { value: "L", label: "L" },
  { value: "pièces", label: "pièces" },
  { value: "pots", label: "pots" },
  { value: "portions", label: "portions" },
  { value: "sachets", label: "sachets" },
  { value: "boîtes", label: "boîtes" },
];

function stepQuantity(current: string, delta: 1 | -1): string | null {
  const match = current.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!match) return null;
  const num = Number(match[1].replace(",", "."));
  if (!Number.isFinite(num)) return null;
  const unit = match[2].trim();
  const uLower = unit.toLowerCase();

  let step = 1;
  if (uLower === "g" || uLower === "ml") {
    step = num > 100 || (delta === 1 && num >= 100) ? 50 : 25;
  } else if (uLower === "cl") {
    step = num > 30 || (delta === 1 && num >= 30) ? 10 : 5;
  } else if (uLower === "kg" || uLower === "l") {
    step = 0.25;
  }

  const next = Math.max(0, Math.round((num + delta * step) * 100) / 100);
  return unit ? `${next} ${unit}` : `${next}`;
}

function getScoreTheme(score: number) {
  if (score >= 75) {
    return {
      ring: "#10b981",
      track: "#d1fae5",
      text: "text-emerald-700",
      badge: "bg-emerald-100 text-emerald-800 border-emerald-300",
      bar: "bg-emerald-500",
    };
  }
  if (score >= 55) {
    return {
      ring: "#f59e0b",
      track: "#fef3c7",
      text: "text-amber-700",
      badge: "bg-amber-100 text-amber-800 border-amber-300",
      bar: "bg-amber-500",
    };
  }
  return {
    ring: "#f43f5e",
    track: "#ffe4e6",
    text: "text-rose-700",
    badge: "bg-rose-100 text-rose-800 border-rose-300",
    bar: "bg-rose-500",
  };
}

const ScoreRing: React.FC<{ score: number; size?: number }> = ({ score, size = 48 }) => {
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const theme = getScoreTheme(clamped);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={theme.track}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={theme.ring}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className={`absolute text-xs font-extrabold font-mono ${theme.text}`}>
        {clamped}
      </span>
    </div>
  );
};

export const CoursesModule: React.FC<CoursesModuleProps> = ({
  energyLevel,
  pantry,
  recipes,
  shoppingList,
  onAddPantryItem,
  onAddMultiplePantryItems,
  onUpdatePantryStatus,
  onUpdatePantryQuantity,
  onDeletePantryItem,
  onSetRecipes,
  onAddShoppingItem,
  onToggleShoppingItem,
  onDeleteShoppingItem,
  onClearCheckedShopping,
}) => {
  // Scanner Open Food Facts
  const [searchQuery, setSearchQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scannedProducts, setScannedProducts] = useState<ScannedFoodProduct[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // Filtres visuels du frigo
  const [categoryFilter, setCategoryFilter] = useState<"all" | PantryItem["category"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PantryItem["status"]>("all");

  // Ajout manuel frigo & Saisie IA rapide
  const [showManualPantry, setShowManualPantry] = useState(false);
  const [pantryName, setPantryName] = useState("");
  const [pantryCat, setPantryCat] = useState<PantryItem["category"]>("frais");
  const [pantryQty, setPantryQty] = useState("1");
  const [pantryQtyUnit, setPantryQtyUnit] = useState("");
  const [editingQtyId, setEditingQtyId] = useState<string | null>(null);
  const [editingQtyValue, setEditingQtyValue] = useState("");

  const [showAiPantry, setShowAiPantry] = useState(false);
  const [photoNotice, setPhotoNotice] = useState(false);
  const [aiPantryText, setAiPantryText] = useState("");
  const [aiPantryLoading, setAiPantryLoading] = useState(false);
  const [aiPantryError, setAiPantryError] = useState<string | null>(null);
  const aiPantryRef = useRef<HTMLTextAreaElement | null>(null);

  // Recettes IA
  const [selectedRecipeIdx, setSelectedRecipeIdx] = useState(0);
  const [craving, setCraving] = useState("");
  const [recipesLoading, setRecipesLoading] = useState(false);
  const [recipesError, setRecipesError] = useState<string | null>(null);

  // Ajout liste de courses
  const [shopName, setShopName] = useState("");
  const [shopCategory, setShopCategory] = useState("Frais & Légumes");
  const [shopPrice, setShopPrice] = useState("3.00");

  // Photos produits générées automatiquement pour les aliments sans imageUrl
  const [resolvedPhotos, setResolvedPhotos] = useState<Record<string, string | null>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = window.localStorage.getItem("food_pantry_photos_v5");
      return saved ? (JSON.parse(saved) as Record<string, string | null>) : {};
    } catch {
      return {};
    }
  });
  const fetchingPhotosRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const missing = pantry.filter(
      (item) =>
        !getLocalCutoutPhoto(item.name) &&
        !item.imageUrl &&
        !(item.id in resolvedPhotos) &&
        !fetchingPhotosRef.current.has(item.id)
    );
    if (missing.length === 0) return;

    let cancelled = false;

    const generateAll = async () => {
      const updates: Record<string, string | null> = {};
      await Promise.all(
        missing.map(async (item) => {
          fetchingPhotosRef.current.add(item.id);
          try {
            const res = await fetch("/api/food/generate-photo", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ name: item.name }),
            });
            if (res.ok) {
              const data = (await res.json()) as { imageUrl?: string };
              if (data.imageUrl) {
                updates[item.id] = data.imageUrl;
                return;
              }
            }
            updates[item.id] = null;
          } catch {
            updates[item.id] = null;
          }
        })
      );
      if (cancelled || Object.keys(updates).length === 0) return;
      setResolvedPhotos((prev) => {
        const next = { ...prev, ...updates };
        try {
          window.localStorage.setItem("food_pantry_photos_v5", JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    };

    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [pantry, resolvedPhotos]);

  const handleSearchOpenFoodFacts = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q || scanning) return;
    if (overrideQuery) setSearchQuery(overrideQuery);
    setScanning(true);
    setScanError(null);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/food/scan?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { products?: ScannedFoodProduct[]; error?: string };
      if (!res.ok) {
        setScanError(data.error || "Erreur lors de la recherche Open Food Facts.");
        setScannedProducts([]);
      } else {
        setScannedProducts(data.products ?? []);
      }
    } catch {
      setScanError("Impossible de contacter le scanner Open Food Facts.");
      setScannedProducts([]);
    } finally {
      setScanning(false);
    }
  };

  const handleAddManualPantry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pantryName.trim()) return;
    const rawQty = pantryQty.trim() || "1";
    const formattedQty = pantryQtyUnit ? `${rawQty} ${pantryQtyUnit}` : rawQty;
    onAddPantryItem({
      name: pantryName.trim(),
      category: pantryCat,
      quantity: formattedQty,
      status: "disponible",
    });
    setPantryName("");
    setPantryQty("1");
    setPantryQtyUnit("");
    setShowManualPantry(false);
  };

  const handleParsePantryAi = async () => {
    if (!aiPantryText.trim() || aiPantryLoading) return;
    setAiPantryLoading(true);
    setAiPantryError(null);

    try {
      const data = await aiPost<{
        items: Array<{
          name: string;
          category: PantryItem["category"];
          quantity: string;
          yukaScore: number;
          yukaVerdict: PantryItem["yukaVerdict"];
        }>;
      }>("/api/ai/food", {
        action: "parse_pantry",
        text: aiPantryText.trim(),
      });
      if (data.items.length === 0) {
        setAiPantryError("Aucun aliment détecté dans le texte.");
      } else {
        onAddMultiplePantryItems(
          data.items.map((item) => ({
            ...item,
            status: "disponible",
          }))
        );
        setAiPantryText("");
        setShowAiPantry(false);
        setPhotoNotice(false);
      }
    } catch (err) {
      setAiPantryError(err instanceof Error ? err.message : "Erreur d'analyse IA.");
    } finally {
      setAiPantryLoading(false);
    }
  };

  const handleGenerateRecipes = async () => {
    if (recipesLoading) return;
    setRecipesLoading(true);
    setRecipesError(null);

    try {
      const res = await aiPost<{
        recipes: Array<Omit<RecipeItem, "id">>;
      }>("/api/ai/food", {
        action: "generate_recipes",
        pantry: pantry.filter((p) => p.status !== "a_racheter"),
        energyLevel,
        craving: craving.trim() || undefined,
      });
      if (res.recipes.length > 0) {
        const stamped: RecipeItem[] = res.recipes.map((r, i) => ({
          id: `rec-ai-${Date.now()}-${i}`,
          ...r,
        }));
        onSetRecipes(stamped);
        setSelectedRecipeIdx(0);
      }
    } catch (err) {
      setRecipesError(err instanceof Error ? err.message : "Erreur génération recettes.");
    } finally {
      setRecipesLoading(false);
    }
  };

  const handleAddMissingToShopping = (recipe: RecipeItem) => {
    const existingNames = new Set(shoppingList.map((s) => s.name.toLowerCase()));
    const missing = recipe.ingredients.filter(
      (ing) => !ing.inStock && !existingNames.has(ing.name.toLowerCase())
    );
    for (const ing of missing) {
      onAddShoppingItem({
        name: ing.name,
        category: "Recette du jour",
        priceEst: 2.5,
      });
    }
  };

  const handleAddShopping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    onAddShoppingItem({
      name: shopName.trim(),
      category: shopCategory,
      priceEst: Math.max(0, Number(shopPrice) || 0),
    });
    setShopName("");
  };

  // Visual Stats
  const pantryStats = useMemo(() => {
    const available = pantry.filter((p) => p.status === "disponible").length;
    const low = pantry.filter((p) => p.status === "bientot_fini").length;
    const out = pantry.filter((p) => p.status === "a_racheter").length;
    return { available, low, out };
  }, [pantry]);

  const filteredPantry = useMemo(() => {
    return pantry.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      return true;
    });
  }, [pantry, categoryFilter, statusFilter]);

  const activeRecipe = recipes[selectedRecipeIdx] || recipes[0];
  const recipeInStockCount = activeRecipe
    ? activeRecipe.ingredients.filter((i) => i.inStock).length
    : 0;
  const recipeMatchPct =
    activeRecipe && activeRecipe.ingredients.length > 0
      ? Math.round((recipeInStockCount / activeRecipe.ingredients.length) * 100)
      : 0;

  const totalCost = shoppingList.reduce((acc, curr) => acc + curr.priceEst, 0);
  const checkedCost = shoppingList
    .filter((s) => s.checked)
    .reduce((acc, curr) => acc + curr.priceEst, 0);
  const checkedCount = shoppingList.filter((s) => s.checked).length;
  const shoppingProgressPct =
    shoppingList.length > 0 ? Math.round((checkedCount / shoppingList.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner + Visual KPI Strip */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/70 border border-emerald-200/70 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 backdrop-blur-sm border border-emerald-200 text-emerald-800 text-[11px] font-bold shadow-xs">
              <Leaf className="h-3.5 w-3.5 text-emerald-600" />
              <span>Nutrition &amp; Cuisine · Open Food Facts en direct</span>
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5 tracking-tight">
              <span className="h-9 w-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <span>Food</span>
            </h3>
            <p className="text-xs text-slate-600 max-w-xl">
              Visualisez l&apos;état de ton frigo, scannez tes produits en direct et générez des recettes adaptées à ton énergie.
            </p>
          </div>

          {/* 2 Visual KPI Cards */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            {/* KPI 1: État du Stock */}
            <div className="p-3.5 rounded-2xl bg-white/90 backdrop-blur-sm border border-white shadow-sm flex flex-col justify-between min-w-[130px]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Stock
                </span>
                <span className="text-xs font-extrabold text-slate-900 font-mono">
                  {pantry.length}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex my-1.5">
                {pantry.length > 0 && (
                  <>
                    <div
                      className="bg-emerald-500 h-full transition-all"
                      style={{ width: `${(pantryStats.available / pantry.length) * 100}%` }}
                      title={`${pantryStats.available} en stock`}
                    />
                    <div
                      className="bg-amber-400 h-full transition-all"
                      style={{ width: `${(pantryStats.low / pantry.length) * 100}%` }}
                      title={`${pantryStats.low} bientôt fini`}
                    />
                    <div
                      className="bg-rose-500 h-full transition-all"
                      style={{ width: `${(pantryStats.out / pantry.length) * 100}%` }}
                      title={`${pantryStats.out} à racheter`}
                    />
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                <span className="text-emerald-700">{pantryStats.available} ok</span>
                {pantryStats.low > 0 && <span className="text-amber-700">{pantryStats.low} bas</span>}
                {pantryStats.out > 0 && <span className="text-rose-700">{pantryStats.out} vide</span>}
              </div>
            </div>

            {/* KPI 3: Budget Courses */}
            <div className="p-3.5 rounded-2xl bg-white/90 backdrop-blur-sm border border-white shadow-sm flex flex-col justify-between min-w-[130px]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Courses
                </span>
                <ShoppingCart className="h-3.5 w-3.5 text-amber-500" />
              </div>
              <p className="text-base font-extrabold text-slate-900 font-mono leading-tight">
                {totalCost.toFixed(2)} €
              </p>
              <p className="text-[10px] text-slate-500 font-medium">
                {checkedCount}/{shoppingList.length} cochés
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Scanner Open Food Facts */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>Scanner ou Vérifier un produit (Open Food Facts)</span>
          </h4>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-slate-400 font-medium">Exemples :</span>
            {QUICK_SCAN_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void handleSearchOpenFoodFacts(s)}
                className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleSearchOpenFoodFacts()}
              placeholder="Code-barre (ex: 3017620422003) ou produit (ex: flocons avoine, chocolat noir 85%)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 shadow-inner"
            />
          </div>
          <button
            onClick={() => void handleSearchOpenFoodFacts()}
            disabled={scanning || !searchQuery.trim()}
            className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-sm disabled:opacity-40 flex items-center gap-2"
          >
            {scanning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Analyser</span>
          </button>
        </div>

        {scanError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{scanError}</span>
          </div>
        )}

        {hasSearched && !scanning && !scanError && scannedProducts.length === 0 && (
          <p className="text-xs text-slate-500 pt-1">
            Aucun produit trouvé sur Open Food Facts pour « {searchQuery} ».
          </p>
        )}

        {scannedProducts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            {scannedProducts.map((prod) => {
              const theme = getScoreTheme(prod.score);
              const catMeta = CATEGORY_META[prod.suggestedCategory];
              return (
                <div
                  key={prod.code}
                  className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200/90 hover:border-emerald-300 shadow-xs transition-all flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {prod.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="h-16 w-16 object-contain mix-blend-multiply shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-1.5">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 truncate">{prod.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{prod.brand}</p>
                      </div>

                      {/* Visual Badges: Nutri-Score, NOVA, Bio, Additives */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {prod.nutriscore && (
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                              NUTRISCORE_COLORS[prod.nutriscore] ?? "bg-slate-200 text-slate-700"
                            }`}
                          >
                            Nutri {prod.nutriscore}
                          </span>
                        )}
                        {prod.novaGroup && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700">
                            NOVA {prod.novaGroup}
                          </span>
                        )}
                        {prod.isBio && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 inline-flex items-center gap-0.5">
                            <Leaf className="h-2.5 w-2.5" />
                            Bio
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500">
                          {prod.additivesCount === 0
                            ? "0 additif"
                            : `${prod.additivesCount} additif${prod.additivesCount > 1 ? "s" : ""}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onAddPantryItem({
                              name: prod.name,
                              category: prod.suggestedCategory,
                              quantity: "1",
                              status: "disponible",
                              yukaScore: prod.score,
                              yukaVerdict: prod.verdict,
                              imageUrl: prod.imageUrl ?? undefined,
                            })
                          }
                          className="text-[10px] font-bold px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs"
                        >
                          + Frigo
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAddShoppingItem({
                              name: prod.name,
                              category: catMeta.label,
                              priceEst: 3.0,
                            })
                          }
                          className="text-[10px] font-bold px-3 py-1 rounded-full bg-white border border-slate-200 hover:border-slate-400 text-slate-700 transition-colors"
                        >
                          + Courses
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <ScoreRing score={prod.score} size={46} />
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${theme.badge}`}
                    >
                      {prod.verdict}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grid: Fridge Inventory & Recipe Ideas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Fridge & Pantry */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2 px-1">
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Refrigerator className="h-4 w-4 text-emerald-600" />
              <span>Dans mon frigo &amp; placards ({pantry.length})</span>
            </h4>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowManualPantry((v) => !v)}
                className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ajouter</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAiPantry((v) => !v);
                  setPhotoNotice(false);
                }}
                className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 shadow-xs"
              >
                <Wand2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>Saisie IA</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhotoNotice(true);
                  setShowAiPantry(true);
                  setTimeout(() => aiPantryRef.current?.focus(), 50);
                }}
                className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                title="Note sur la reconnaissance photo"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Photo</span>
              </button>
            </div>
          </div>

          {/* Visual Category & Status Filter Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border ${
                  categoryFilter === "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                Tout ({pantry.length})
              </button>
              {(Object.keys(CATEGORY_META) as PantryItem["category"][]).map((cat) => {
                const count = pantry.filter((p) => p.category === cat).length;
                const meta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border flex items-center gap-1 ${
                      categoryFilter === cat
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{meta.label}</span>
                    <span className="opacity-65">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { id: "all", label: "Tous" },
                  { id: "disponible", label: "En stock" },
                  { id: "bientot_fini", label: "Bientôt fini" },
                  { id: "a_racheter", label: "À racheter" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    statusFilter === st.id
                      ? "bg-emerald-100 text-emerald-900"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {showManualPantry && (
            <form
              onSubmit={handleAddManualPantry}
              className="p-4 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs shadow-sm"
            >
              <input
                type="text"
                value={pantryName}
                onChange={(e) => setPantryName(e.target.value)}
                placeholder="Aliment (ex: Skyr nature)"
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                required
              />
              <select
                value={pantryCat}
                onChange={(e) => setPantryCat(e.target.value as PantryItem["category"])}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              >
                <option value="frais">Frais</option>
                <option value="epicerie">Épicerie</option>
                <option value="boissons">Boissons</option>
                <option value="surgeles">Surgelés</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={pantryQty}
                  onChange={(e) => setPantryQty(e.target.value)}
                  placeholder="Qté (ex: 250, 50, 4)"
                  className="w-24 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                />
                <select
                  value={pantryQtyUnit}
                  onChange={(e) => setPantryQtyUnit(e.target.value)}
                  aria-label="Unité de quantité"
                  className="flex-1 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200"
                >
                  {QUANTITY_UNITS.map((u) => (
                    <option key={u.value || "num"} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
              >
                Enregistrer
              </button>
            </form>
          )}

          {showAiPantry && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-950">
                  Remplissage rapide du frigo par DeepSeek
                </span>
                <button
                  type="button"
                  onClick={() => setShowAiPantry(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {photoNotice && (
                <p className="text-[11px] text-emerald-900 bg-white/80 p-2.5 rounded-xl border border-emerald-200">
                  L&apos;API DeepSeek utilisée ici étant un modèle texte (sans vision photo directe), dictez ou listez simplement ce que vous voyez dans ton frigo ci-dessous : l&apos;IA trie et estime tout en 1 clic.
                </p>
              )}
              <textarea
                ref={aiPantryRef}
                rows={2}
                value={aiPantryText}
                onChange={(e) => setAiPantryText(e.target.value)}
                placeholder="Ex: 6 oeufs bio, 2 courgettes, 1 pot de pesto, lait d'avoine entamé, pavés de truite..."
                className="w-full p-3 rounded-xl bg-white border border-emerald-200 text-xs focus:outline-none"
              />
              {aiPantryError && (
                <p className="text-[11px] text-rose-700 font-semibold">{aiPantryError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleParsePantryAi()}
                  disabled={aiPantryLoading || !aiPantryText.trim()}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold disabled:opacity-40 flex items-center gap-1.5"
                >
                  {aiPantryLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Structurer et ajouter au frigo</span>
                </button>
              </div>
            </div>
          )}

          {filteredPantry.length === 0 ? (
            <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-700">
                Aucun aliment dans cette sélection
              </p>
              <p className="text-[11px] text-slate-500">
                Changez de filtre ou ajoutez un produit depuis le scanner ci-dessus.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredPantry.map((item) => {
                const catMeta = CATEGORY_META[item.category];
                const localPhoto = getLocalCutoutPhoto(item.name);
                const photoUrl = localPhoto || item.imageUrl || resolvedPhotos[item.id] || null;
                const isPhotoLoading = !localPhoto && !item.imageUrl && !(item.id in resolvedPhotos);

                return (
                  <div
                    key={item.id}
                    className={`group p-4 rounded-3xl bg-white border border-slate-200/80 border-l-4 ${catMeta.accentBorder} shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={photoUrl}
                              alt={item.name}
                              onError={() =>
                                setResolvedPhotos((prev) => ({ ...prev, [item.id]: null }))
                              }
                              className="h-20 w-20 object-contain mix-blend-multiply shrink-0"
                            />
                          ) : isPhotoLoading ? (
                            <div className="h-20 w-20 rounded-2xl bg-slate-100 animate-pulse shrink-0" />
                          ) : null}
                          <div className="min-w-0 space-y-1.5">
                            <span className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-snug block">
                              {item.name}
                            </span>
                            {editingQtyId === item.id ? (
                              <input
                                type="text"
                                autoFocus
                                value={editingQtyValue}
                                onChange={(e) => setEditingQtyValue(e.target.value)}
                                onBlur={() => {
                                  const next = editingQtyValue.trim();
                                  if (next && onUpdatePantryQuantity) {
                                    onUpdatePantryQuantity(item.id, next);
                                  }
                                  setEditingQtyId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    const next = editingQtyValue.trim();
                                    if (next && onUpdatePantryQuantity) {
                                      onUpdatePantryQuantity(item.id, next);
                                    }
                                    setEditingQtyId(null);
                                  } else if (e.key === "Escape") {
                                    setEditingQtyId(null);
                                  }
                                }}
                                placeholder="ex: 250 g, 50 cl, 4"
                                className="w-28 px-2 py-0.5 rounded-lg bg-slate-100 border border-emerald-400 text-sm font-extrabold text-slate-900 focus:outline-none"
                              />
                            ) : (
                              <div className="flex items-center gap-1.5">
                                {onUpdatePantryQuantity && stepQuantity(item.quantity, -1) !== null && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = stepQuantity(item.quantity, -1);
                                      if (next) onUpdatePantryQuantity(item.id, next);
                                    }}
                                    aria-label="Diminuer la quantité"
                                    className="h-6 w-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 transition-colors"
                                  >
                                    −
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!onUpdatePantryQuantity) return;
                                    setEditingQtyId(item.id);
                                    setEditingQtyValue(item.quantity);
                                  }}
                                  title="Cliquer pour modifier (nombre, g, cl, kg, L...)"
                                  className="text-base font-extrabold text-slate-900 leading-tight text-left hover:text-emerald-700 transition-colors"
                                >
                                  {item.quantity}
                                </button>
                                {onUpdatePantryQuantity && stepQuantity(item.quantity, 1) !== null && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = stepQuantity(item.quantity, 1);
                                      if (next) onUpdatePantryQuantity(item.id, next);
                                    }}
                                    aria-label="Augmenter la quantité"
                                    className="h-6 w-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 transition-colors"
                                  >
                                    +
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeletePantryItem(item.id)}
                          aria-label="Supprimer l'aliment"
                          className="text-slate-300 hover:text-rose-600 shrink-0 opacity-60 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[10px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold border ${catMeta.pillClass}`}
                        >
                          {catMeta.label}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus: PantryItem["status"] =
                          item.status === "disponible"
                            ? "bientot_fini"
                            : item.status === "bientot_fini"
                              ? "a_racheter"
                              : "disponible";
                        onUpdatePantryStatus(item.id, nextStatus);
                      }}
                      className={`w-full flex items-center justify-between text-[10px] font-bold px-3 py-1.5 rounded-xl transition-colors ${
                        item.status === "disponible"
                          ? "bg-teal-50 text-teal-800 hover:bg-teal-100"
                          : item.status === "bientot_fini"
                            ? "bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {item.status === "disponible" ? (
                          <PackageCheck className="h-3 w-3" />
                        ) : item.status === "bientot_fini" ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                        {item.status === "disponible"
                          ? "En stock"
                          : item.status === "bientot_fini"
                            ? "Bientôt fini"
                            : "À racheter"}
                      </span>
                      <span className="opacity-50 text-[9px]">Changer</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: AI Recipes */}
        <div className="lg:col-span-5 bg-white border border-slate-200/70 rounded-3xl overflow-hidden shadow-sm">
          {/* Top Recipe Generator Header */}
          <div className="p-5 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <ChefHat className="h-4 w-4" />
                Idées Recettes (DeepSeek)
              </span>
              {activeRecipe && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-200 text-[11px] font-mono font-bold flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {activeRecipe.timeMinutes} min
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={craving}
                onChange={(e) => setCraving(e.target.value)}
                placeholder="Envie du moment ? (ex: chaud, rapide, protéiné)"
                className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-300/70 focus:outline-none focus:bg-white/15"
              />
              <button
                type="button"
                onClick={() => void handleGenerateRecipes()}
                disabled={recipesLoading}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-40 shrink-0 transition-colors"
              >
                {recipesLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Générer</span>
              </button>
            </div>

            {recipesError && (
              <p className="text-xs text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-xl p-2.5">
                {recipesError}
              </p>
            )}

            {recipes.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto pt-1">
                {recipes.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRecipeIdx(i)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border transition-colors ${
                      i === selectedRecipeIdx
                        ? "bg-emerald-400 text-slate-950 border-emerald-400"
                        : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/20"
                    }`}
                  >
                    Recette {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeRecipe && (
            <div className="p-6 space-y-5">
              {/* Recipe Title + Brain Benefit + Cost/Match Visual */}
              <div className="space-y-3">
                <h4 className="text-lg font-extrabold text-slate-900 leading-snug">
                  {activeRecipe.title}
                </h4>

                <div className="p-3 rounded-2xl bg-teal-50/80 border border-teal-200/70 flex items-start gap-2.5">
                  <Brain className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-teal-900 font-semibold leading-relaxed">
                    {activeRecipe.brainBenefit}
                  </p>
                </div>

                {/* Match & Cost Visual Strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-500">Compatibilité frigo</span>
                      <span className="font-extrabold text-emerald-700 font-mono">
                        {recipeMatchPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${recipeMatchPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Coût portion</span>
                    <span className="text-sm text-slate-900 font-extrabold font-mono">
                      ~{activeRecipe.costEstimatedEur.toFixed(2)} €
                    </span>
                  </div>
                </div>
              </div>

              {/* Ingredients */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Ingrédients ({recipeInStockCount}/{activeRecipe.ingredients.length} en stock)
                </span>
                <div className="space-y-1.5">
                  {activeRecipe.ingredients.map((ing, i) => (
                    <div
                      key={i}
                      className={`flex items-center justify-between text-xs py-2 px-3 rounded-xl border ${
                        ing.inStock
                          ? "bg-emerald-50/40 border-emerald-200/60"
                          : "bg-amber-50/50 border-amber-200/70"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            ing.inStock ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                        <span className="text-slate-800 font-medium truncate">{ing.name}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          ing.inStock
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ing.inStock ? "En stock ✓" : "À acheter"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preparation Timeline */}
              {activeRecipe.instructions.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Préparation :
                  </span>
                  <div className="space-y-2.5">
                    {activeRecipe.instructions.map((step, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <span className="h-5 w-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeRecipe.ingredients.some((i) => !i.inStock) && (
                <button
                  type="button"
                  onClick={() => handleAddMissingToShopping(activeRecipe)}
                  className="w-full py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>Ajouter les ingrédients manquants aux courses</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Shopping List CRUD */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>Liste de courses &amp; Budget prévisionnel</span>
            </h4>
            <p className="text-xs text-slate-500">
              {shoppingList.length} article(s) · {checkedCount} coché(s) ({shoppingProgressPct}%)
            </p>
          </div>

          <div className="flex items-center gap-4">
            {checkedCount > 0 && (
              <button
                type="button"
                onClick={onClearCheckedShopping}
                className="text-xs font-bold text-slate-600 hover:text-rose-700 underline"
              >
                Vider les cochés
              </button>
            )}
            <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200/80 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                Total estimé
              </span>
              <span className="text-base font-extrabold text-slate-900 font-mono">
                {totalCost.toFixed(2)} €
              </span>
              {checkedCost > 0 && (
                <span className="text-[10px] text-emerald-700 font-semibold block">
                  {checkedCost.toFixed(2)} € dans le panier
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Visual Shopping Progress Bar */}
        {shoppingList.length > 0 && (
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${shoppingProgressPct}%` }}
            />
          </div>
        )}

        <form
          onSubmit={handleAddShopping}
          className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs"
        >
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Ajouter un article (ex: Citrons bio)..."
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
            required
          />
          <input
            type="text"
            value={shopCategory}
            onChange={(e) => setShopCategory(e.target.value)}
            placeholder="Rayon"
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            value={shopPrice}
            onChange={(e) => setShopPrice(e.target.value)}
            placeholder="Prix €"
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 text-xs">
          {shoppingList.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                item.checked
                  ? "bg-slate-50 border-slate-200/60 opacity-60"
                  : "bg-white border-slate-200/80 hover:border-emerald-300 shadow-sm"
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleShoppingItem(item.id)}
                className="flex items-center gap-3 text-left flex-1 min-w-0"
              >
                <div
                  className={`h-5 w-5 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                    item.checked
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
                <div className="min-w-0">
                  <span
                    className={`font-bold text-slate-800 block truncate ${
                      item.checked ? "line-through" : ""
                    }`}
                  >
                    {item.name}
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {item.category}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-slate-700 font-bold bg-slate-100 px-2 py-0.5 rounded-lg">
                  {item.priceEst.toFixed(2)} €
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteShoppingItem(item.id)}
                  aria-label="Supprimer de la liste"
                  className="text-slate-300 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
