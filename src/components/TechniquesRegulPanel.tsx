import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Hand,
  RotateCcw,
  Search,
  Sparkles,
  BookOpen,
} from "lucide-react";
import {
  EFT_POINTS,
  PBA_CIRCUITS,
  PBA_GOLDEN_RULES,
  PBA_OPTIONAL_NUMBERS,
  PBA_ROUTINE_NUMBERS,
  type PbaCategory,
  type PbaCircuit,
} from "@/lib/techniquesData";
import { PbaPointDiagram } from "@/components/PbaPointDiagram";

type PbaFilter = "routine" | PbaCategory | "all";

const FILTER_TABS: Array<{ id: PbaFilter; label: string }> = [
  { id: "routine", label: `★ Routine (${PBA_ROUTINE_NUMBERS.length})` },
  { id: "emotionnel", label: "Émotionnel" },
  { id: "mental", label: "Mental & Focus" },
  { id: "energie", label: "Énergétique" },
  { id: "corps", label: "Corps" },
  { id: "all", label: "Tous (22)" },
];

const SIDE_BADGE: Record<"DROITE" | "GAUCHE" | "CENTRE", string> = {
  DROITE: "bg-sky-100 text-sky-800 border-sky-200",
  GAUCHE: "bg-rose-100 text-rose-800 border-rose-200",
  CENTRE: "bg-amber-100 text-amber-800 border-amber-200",
};

export const TechniquesRegulPanel: React.FC = () => {
  const [activeTech, setActiveTech] = useState<"pba" | "eft">("pba");

  // PBA state
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<PbaFilter>("routine");
  const [selectedNumber, setSelectedNumber] = useState<number>(10); // Circuit 10 en premier par défaut
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [showRules, setShowRules] = useState(false);
  // Mode guidé mobile (carrousel de cartes natif snap-x, 3 passages par circuit)
  const [mobileStepIdx, setMobileStepIdx] = useState(0);
  const [mobileRound, setMobileRound] = useState<1 | 2 | 3>(1);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const edgeCardTouchXRef = useRef<number | null>(null);

  const scrollToMobileCard = (idx: number) => {
    setMobileStepIdx(idx);
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  };

  // EFT state
  const [eftIssue, setEftIssue] = useState("");
  const [sudsBefore, setSudsBefore] = useState(6);
  const [sudsAfter, setSudsAfter] = useState(3);
  const [eftStepIdx, setEftStepIdx] = useState(0);

  const filteredCircuits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PBA_CIRCUITS.filter((c) => {
      if (category === "routine" && !PBA_ROUTINE_NUMBERS.includes(c.number)) return false;
      if (category !== "all" && category !== "routine" && c.category !== category) return false;
      if (!q) return true;
      const hay = `${c.number} ${c.title} ${c.subtitle ?? ""} ${c.points
        .map((p) => `${p.title} ${p.detail ?? ""}`)
        .join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [category, search]);

  const selectedCircuit: PbaCircuit =
    PBA_CIRCUITS.find((c) => c.number === selectedNumber) ?? PBA_CIRCUITS[0];

  const handleSelectCircuit = (num: number) => {
    setSelectedNumber(num);
    setCheckedSteps([]);
    setMobileStepIdx(0);
    setMobileRound(1);
    setMobileDrawerOpen(false);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  };

  const { prevCircuit, nextCircuit } = (() => {
    const list = filteredCircuits.length > 0 ? filteredCircuits : PBA_CIRCUITS;
    const idx = list.findIndex((c) => c.number === selectedCircuit.number);
    return {
      prevCircuit: list[(idx - 1 + list.length) % list.length],
      nextCircuit: list[(idx + 1) % list.length],
    };
  })();

  const toggleStep = (step: number) => {
    setCheckedSteps((prev) =>
      prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step]
    );
  };

  const activeEftPoint = EFT_POINTS[eftStepIdx] ?? EFT_POINTS[0];
  const setupPhrase = eftIssue.trim()
    ? `Même si ${eftIssue.trim()}, je m'accepte profondément et complètement.`
    : "Même si je ressens cette tension en ce moment, je m'accepte profondément et complètement.";

  return (
    <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-5">
      {/* Header + onglets PBA / EFT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <Hand className="h-4 w-4 text-indigo-600" />
            <span>Techniques de Régulation (PBA & EFT)</span>
          </h4>
          <p className="text-xs text-slate-500 mt-1">
            Livret complet des 22 circuits de Psycho-Bio-Acupressure et ronde EFT pas-à-pas.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-bold self-start">
          <button
            type="button"
            onClick={() => setActiveTech("pba")}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTech === "pba"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            PBA · 22 circuits
          </button>
          <button
            type="button"
            onClick={() => setActiveTech("eft")}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeTech === "eft"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            EFT · Tapping
          </button>
        </div>
      </div>

      {/* ONGLET PBA */}
      {activeTech === "pba" && (
        <div className="space-y-4">
          {/* Barre de recherche + 5 règles d'or */}
          <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un circuit (ex: stress, concentrer, colère, thyroïde, lâcher-prise)..."
                className="w-full pl-9 pr-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-400"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowRules((v) => !v)}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100/70 text-amber-900 text-xs font-bold shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{showRules ? "Masquer les 5 règles d'or" : "Les 5 règles d'or PBA"}</span>
            </button>
          </div>

          {showRules && (
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
              <p className="text-[11px] font-extrabold uppercase text-amber-900 tracking-wide">
                Les 5 règles d&apos;or du Dr Delatte (PBA)
              </p>
              <div className="flex flex-wrap gap-2">
                {PBA_GOLDEN_RULES.map((rule, idx) => (
                  <span
                    key={rule}
                    className="px-3 py-1 rounded-xl bg-white border border-amber-200 text-xs font-semibold text-slate-800"
                  >
                    {idx + 1}. {rule}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Filtres catégories */}
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  category === tab.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* VUE MOBILE GUIDÉE 1 MAIN (Proposition A) */}
          <div className="md:hidden space-y-3">
            {/* Sélecteur compact + tiroir dépliable */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((v) => !v)}
              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                    Circuit {selectedCircuit.number}
                  </span>
                  {PBA_ROUTINE_NUMBERS.includes(selectedCircuit.number) && (
                    <span className="text-[10px] font-bold text-rose-700">★ Routine</span>
                  )}
                </div>
                <p className="text-xs font-extrabold text-slate-900 truncate mt-1">
                  {selectedCircuit.title}
                </p>
              </div>
              <span className="text-[11px] font-bold text-indigo-600 px-3 py-1.5 rounded-xl bg-indigo-50 shrink-0">
                {mobileDrawerOpen ? "Fermer ▴" : "Changer ▾"}
              </span>
            </button>

            {mobileDrawerOpen && (
              <div className="space-y-1.5 max-h-64 overflow-y-auto p-2 rounded-2xl bg-slate-50 border border-slate-200">
                {filteredCircuits.map((c) => {
                  const active = c.number === selectedCircuit.number;
                  return (
                    <button
                      key={c.number}
                      type="button"
                      onClick={() => handleSelectCircuit(c.number)}
                      className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-2.5 ${
                        active
                          ? "bg-indigo-50 border-indigo-300"
                          : "bg-white border-slate-200/80"
                      }`}
                    >
                      <span
                        className={`h-6 w-6 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
                          active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {c.number}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{c.title}</p>
                        {c.subtitle && (
                          <p className="text-[10px] text-slate-500 truncate">{c.subtitle}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Barre de progression 1 -> 5 + compteur Passage 1/3 */}
            <div className="space-y-1.5 px-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-indigo-700 font-mono">Passage {mobileRound} / 3</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((r) => (
                    <span
                      key={r}
                      className={`h-2 w-5 rounded-full transition-all ${
                        r < mobileRound
                          ? "bg-emerald-500"
                          : r === mobileRound
                            ? "bg-indigo-600"
                            : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {selectedCircuit.points.map((pt, idx) => (
                  <button
                    key={pt.step}
                    type="button"
                    onClick={() => scrollToMobileCard(idx)}
                    aria-label={`Aller au point ${pt.step}`}
                    className={`h-2 flex-1 rounded-full transition-all ${
                      mobileStepIdx >= selectedCircuit.points.length || idx < mobileStepIdx
                        ? "bg-emerald-500"
                        : idx === mobileStepIdx
                          ? "bg-indigo-600"
                          : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Carrousel horizontal de vraies cartes (snap-x) */}
            <div
              ref={carouselRef}
              onScroll={() => {
                const el = carouselRef.current;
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
                if (closest !== mobileStepIdx) setMobileStepIdx(closest);
              }}
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth py-3 px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {selectedCircuit.points.map((pt, idx) => (
                <div
                  key={pt.step}
                  onTouchStart={(e) => {
                    if (idx !== 0) return;
                    const t = e.touches[0];
                    edgeCardTouchXRef.current = t ? t.clientX : null;
                  }}
                  onTouchEnd={(e) => {
                    if (idx !== 0) return;
                    const startX = edgeCardTouchXRef.current;
                    edgeCardTouchXRef.current = null;
                    const t = e.changedTouches[0];
                    if (startX !== null && t && t.clientX - startX > 40) {
                      if (mobileRound > 1) {
                        setMobileRound((r) => (r - 1) as 1 | 2 | 3);
                        scrollToMobileCard(0);
                      } else {
                        handleSelectCircuit(prevCircuit.number);
                      }
                    }
                  }}
                  className="w-[86%] shrink-0 snap-center p-4 rounded-3xl bg-slate-50 border border-slate-200/90 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.12)] flex flex-col items-center text-center gap-3 select-none"
                >
                  <PbaPointDiagram
                    title={pt.title}
                    side={pt.side}
                    detail={pt.detail}
                    size="lg"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-extrabold text-indigo-600">
                        Point {pt.step} / 5
                      </span>
                      {pt.side && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                            SIDE_BADGE[pt.side]
                          }`}
                        >
                          {pt.side}
                        </span>
                      )}
                    </div>
                    <h5 className="text-sm font-extrabold text-slate-900">{pt.title}</h5>
                    {pt.detail && (
                      <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                        {pt.detail}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {/* 6e carte : Fin de passage (1/3, 2/3) ou Fin de circuit (3/3) */}
              <div
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  edgeCardTouchXRef.current = t ? t.clientX : null;
                }}
                onTouchMove={(e) => {
                  const startX = edgeCardTouchXRef.current;
                  const t = e.touches[0];
                  if (startX === null || !t) return;
                  if (t.clientX - startX < -35) {
                    edgeCardTouchXRef.current = null;
                    if (mobileRound < 3) {
                      setMobileRound((r) => (r + 1) as 1 | 2 | 3);
                      if (carouselRef.current) {
                        carouselRef.current.scrollTo({ left: 0, behavior: "auto" });
                      }
                      setMobileStepIdx(0);
                    } else {
                      handleSelectCircuit(nextCircuit.number);
                    }
                  }
                }}
                onTouchEnd={() => {
                  edgeCardTouchXRef.current = null;
                }}
                className="w-[86%] shrink-0 snap-center p-5 rounded-3xl bg-emerald-50 border border-emerald-200 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.18)] flex flex-col items-center justify-center text-center gap-3 select-none"
              >
                <Sparkles className="h-8 w-8 text-emerald-600" />
                {mobileRound < 3 ? (
                  <>
                    <div className="space-y-1">
                      <h5 className="text-sm font-extrabold text-emerald-950">
                        Passage {mobileRound} / 3 terminé !
                      </h5>
                      <p className="text-xs text-emerald-800 max-w-xs">
                        Chaque circuit se fait 3 fois de suite.
                      </p>
                    </div>
                    <p className="text-[11px] font-bold text-emerald-700 pt-1">
                      ← Glissez à gauche pour le passage {mobileRound + 1} / 3
                    </p>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <h5 className="text-sm font-extrabold text-emerald-950">
                        Circuit {selectedCircuit.number} terminé (3/3) !
                      </h5>
                      <p className="text-xs text-emerald-800 max-w-xs">
                        Prenez une grande respiration
                        {selectedCircuit.ecranNeutre ? " en visualisant l'écran neutre." : "."}
                      </p>
                    </div>
                    <p className="text-[11px] font-bold text-emerald-700 pt-1">
                      ← Glissez à gauche pour le circuit {nextCircuit.number}
                    </p>
                  </>
                )}
              </div>
              <div className="w-10 shrink-0" aria-hidden="true" />
            </div>
          </div>

          {/* VUE DESKTOP : Grille liste des circuits + fiche détaillée */}
          <div className="hidden md:grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Liste des circuits */}
            <div className="lg:col-span-4 space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredCircuits.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  Aucun circuit ne correspond à « {search} ».
                </p>
              ) : (
                filteredCircuits.map((c) => {
                  const active = c.number === selectedCircuit.number;
                  return (
                    <button
                      key={c.number}
                      type="button"
                      onClick={() => handleSelectCircuit(c.number)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                        active
                          ? "bg-indigo-50 border-indigo-300 shadow-sm"
                          : "bg-slate-50/70 border-slate-200/70 hover:bg-slate-100/80"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`h-6 w-6 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "bg-white border border-slate-200 text-slate-700"
                          }`}
                        >
                          {c.number}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{c.title}</p>
                          {c.subtitle && (
                            <p className="text-[10px] text-slate-500 truncate">{c.subtitle}</p>
                          )}
                        </div>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-indigo-600" : "text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Fiche des 5 points du circuit sélectionné */}
            <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                      Circuit {selectedCircuit.number}
                    </span>
                    {PBA_ROUTINE_NUMBERS.includes(selectedCircuit.number) && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                        ★ Routine
                      </span>
                    )}
                    {PBA_OPTIONAL_NUMBERS.includes(selectedCircuit.number) && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        (Ponctuel)
                      </span>
                    )}
                    {selectedCircuit.ecranNeutre && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Écran neutre
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-extrabold text-slate-900 mt-1.5">
                    {selectedCircuit.title}
                  </h5>
                  {selectedCircuit.subtitle && (
                    <p className="text-xs text-slate-500">{selectedCircuit.subtitle}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCheckedSteps([])}
                  title="Réinitialiser les points"
                  className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {selectedCircuit.points.map((pt) => {
                  const done = checkedSteps.includes(pt.step);
                  return (
                    <div
                      key={pt.step}
                      onClick={() => toggleStep(pt.step)}
                      className={`p-3 rounded-2xl border cursor-pointer select-none transition-all flex flex-col gap-2.5 ${
                        done
                          ? "bg-emerald-50/70 border-emerald-200 shadow-sm"
                          : "bg-white border-slate-200/80 hover:border-indigo-300 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.1)]"
                      }`}
                    >
                      <div className="w-full relative">
                        <PbaPointDiagram
                          title={pt.title}
                          side={pt.side}
                          detail={pt.detail}
                          size="card"
                        />
                        <span
                          className={`absolute top-2 left-2 h-6 w-6 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center border shadow-xs ${
                            done
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : "bg-white/95 border-slate-200 text-slate-900"
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : pt.step}
                        </span>
                      </div>

                      <div className="space-y-1 px-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-xs font-bold ${
                              done ? "line-through text-slate-500" : "text-slate-900"
                            }`}
                          >
                            {pt.title}
                          </span>
                          {pt.side && (
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md border ${
                                SIDE_BADGE[pt.side]
                              }`}
                            >
                              {pt.side}
                            </span>
                          )}
                        </div>
                        {pt.detail && (
                          <p className="text-[11px] text-slate-600 leading-snug">{pt.detail}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {checkedSteps.length === 5 && (
                <div className="p-3 rounded-xl bg-emerald-100/70 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    Circuit {selectedCircuit.number} terminé ! Prenez une grande respiration
                    {selectedCircuit.ecranNeutre ? " en visualisant l'écran neutre." : "."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET EFT */}
      {activeTech === "eft" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-700 uppercase block">
                  Ce que je veux libérer (émotion, blocage, tension)
                </span>
                <input
                  type="text"
                  value={eftIssue}
                  onChange={(e) => setEftIssue(e.target.value)}
                  placeholder="ex: cette boule au ventre avant mon appel..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                />
              </label>

              <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200/80 text-xs space-y-1">
                <span className="text-[10px] font-bold uppercase text-indigo-700 block">
                  Phrase de préparation (×3 sur le Point Karaté)
                </span>
                <p className="font-semibold text-indigo-950 italic">« {setupPhrase} »</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 flex justify-between">
                    <span>Intensité avant</span>
                    <span className="font-mono text-rose-700">{sudsBefore}/10</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={sudsBefore}
                    onChange={(e) => setSudsBefore(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 flex justify-between">
                    <span>Intensité après</span>
                    <span className="font-mono text-emerald-700">{sudsAfter}/10</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={sudsAfter}
                    onChange={(e) => setSudsAfter(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </label>
              </div>
            </div>

            {/* Guide pas-à-pas du point actif */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                    Étape {activeEftPoint.step} / {EFT_POINTS.length} · {activeEftPoint.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEftStepIdx(0)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Recommencer</span>
                  </button>
                </div>
                <h5 className="text-sm font-extrabold text-slate-900">{activeEftPoint.name}</h5>
                <p className="text-xs text-slate-700 leading-relaxed">{activeEftPoint.location}</p>
                <p className="text-[11px] text-indigo-700 font-semibold">
                  {activeEftPoint.phraseHint}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={eftStepIdx === 0}
                  onClick={() => setEftStepIdx((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 disabled:opacity-40"
                >
                  Précédent
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEftStepIdx((i) => (i + 1 < EFT_POINTS.length ? i + 1 : 0))
                  }
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  {eftStepIdx + 1 < EFT_POINTS.length
                    ? "Point suivant →"
                    : "Terminer / Nouvelle ronde"}
                </button>
              </div>
            </div>
          </div>

          {/* Tous les points EFT cliquables */}
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
            {EFT_POINTS.map((pt, idx) => {
              const isCurrent = idx === eftStepIdx;
              const isPast = idx < eftStepIdx;
              return (
                <button
                  key={pt.code}
                  type="button"
                  onClick={() => setEftStepIdx(idx)}
                  className={`p-2 rounded-xl border text-center transition-all ${
                    isCurrent
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                      : isPast
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-[10px] font-mono font-extrabold block">{pt.code}</span>
                  <span className="text-[9px] font-semibold block truncate">{pt.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
