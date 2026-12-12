"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Bell,
  BookOpen,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Command,
  Dumbbell,
  FolderGit2,
  Footprints,
  History,
  LayoutDashboard,
  Mail,
  Monitor,
  Moon,
  Plane,
  Plus,
  PlusCircle,
  Scale,
  Search,
  Send,
  Settings,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  User,
  Wallet,
} from "lucide-react";

type VariantId = "light" | "dark" | "adaptive";
type PreviewPageId = "dashboard" | "voyage";

interface VariantMeta {
  id: VariantId;
  title: string;
  subtitle: string;
  badge: string;
}

const VARIANTS: VariantMeta[] = [
  {
    id: "light",
    title: "1. iOS 26 Liquid Glass Clair",
    subtitle: "Fond nacré lumineux, verre blanc translucide & reflets spéculaires Apple",
    badge: "Clair",
  },
  {
    id: "dark",
    title: "2. iOS 26 Liquid Glass Sombre",
    subtitle: "Fond nuit profond, verre fumé translucide & lueurs pastel douces",
    badge: "Sombre",
  },
  {
    id: "adaptive",
    title: "3. iOS 26 Adaptatif (Clair ↔ Sombre)",
    subtitle: "Bascule instantanée jour/nuit + mode Verre Teinté pour le TDAH",
    badge: "Clair + Sombre",
  },
];

function Ios26PreviewContent() {
  const searchParams = useSearchParams();
  const urlVariant = searchParams.get("variant") as VariantId | null;
  const urlPage = searchParams.get("page") as PreviewPageId | null;

  const [variant, setVariant] = useState<VariantId>(
    urlVariant && ["light", "dark", "adaptive"].includes(urlVariant) ? urlVariant : "light"
  );
  const [previewPage, setPreviewPage] = useState<PreviewPageId>(
    urlPage === "voyage" ? "voyage" : "dashboard"
  );
  const [adaptiveMode, setAdaptiveMode] = useState<"light" | "dark">("light");
  const [deviceMode, setDeviceMode] = useState<"desktop" | "iphone">("desktop");
  const [selectedMood, setSelectedMood] = useState("Joyeuse");
  const [selectedDay, setSelectedDay] = useState(12);
  const [voyageBudgetTab, setVoyageBudgetTab] = useState<"daily" | "upcoming" | "entries">("daily");

  useEffect(() => {
    if (urlVariant && ["light", "dark", "adaptive"].includes(urlVariant)) {
      setVariant(urlVariant);
    }
    if (urlPage === "voyage" || urlPage === "dashboard") {
      setPreviewPage(urlPage);
    }
  }, [urlVariant, urlPage]);

  const isDark = variant === "dark" || (variant === "adaptive" && adaptiveMode === "dark");

  // Liquid Glass style tokens
  const glassPanel = isDark
    ? {
        background: "rgba(26, 29, 38, 0.58)",
        backdropFilter: "blur(28px) saturate(180%)",
        WebkitBackdropFilter: "blur(28px) saturate(180%)",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        boxShadow:
          "inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 16px 40px rgba(0, 0, 0, 0.35)",
      }
    : {
        background: "rgba(255, 255, 255, 0.62)",
        backdropFilter: "blur(28px) saturate(190%)",
        WebkitBackdropFilter: "blur(28px) saturate(190%)",
        border: "1px solid rgba(255, 255, 255, 0.82)",
        boxShadow:
          "inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 12px 32px rgba(15, 23, 42, 0.06)",
      };

  const glassSubtle = isDark
    ? {
        background: "rgba(255, 255, 255, 0.06)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
      }
    : {
        background: "rgba(255, 255, 255, 0.55)",
        border: "1px solid rgba(255, 255, 255, 0.75)",
      };

  const canvasBackground = isDark
    ? "radial-gradient(circle at 12% 18%, rgba(99, 102, 241, 0.28), transparent 42%), radial-gradient(circle at 86% 14%, rgba(244, 114, 182, 0.22), transparent 38%), radial-gradient(circle at 70% 85%, rgba(45, 212, 191, 0.16), transparent 40%), #0A0C12"
    : "radial-gradient(circle at 10% 15%, rgba(191, 219, 254, 0.75), transparent 42%), radial-gradient(circle at 88% 18%, rgba(251, 207, 232, 0.65), transparent 40%), radial-gradient(circle at 75% 85%, rgba(167, 243, 208, 0.55), transparent 42%), #EEF2F8";

  const currentMeta = VARIANTS.find((v) => v.id === variant) ?? VARIANTS[0];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col">
      {/* Switcher Header */}
      <header className="sticky top-0 z-50 bg-[#0B0C10]/95 backdrop-blur-md border-b border-white/10 px-4 md:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Retour à l&apos;app</span>
              </Link>
              <div>
                <h1 className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-300" />
                  Kit UI iOS &amp; iPadOS 26 — Liquid Glass (3 Propositions)
                </h1>
                <p className="text-[11px] text-slate-400">{currentMeta.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {VARIANTS.map((v) => {
                const active = variant === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariant(v.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      active
                        ? "bg-sky-300 text-slate-950 shadow-lg"
                        : "bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {v.title}
                  </button>
                );
              })}

              {/* Page switcher: Dashboard / Voyage */}
              <div className="flex items-center bg-white/5 border border-white/10 rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewPage("dashboard")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    previewPage === "dashboard" ? "bg-[#f7b5d5] text-slate-950" : "text-slate-300"
                  }`}
                >
                  <LayoutDashboard className="h-3 w-3" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPage("voyage")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    previewPage === "voyage" ? "bg-[#f7da64] text-slate-950" : "text-slate-300"
                  }`}
                >
                  <Plane className="h-3 w-3" />
                  <span>Voyage</span>
                </button>
              </div>

              {/* Desktop / iPhone view toggle */}
              <div className="flex items-center bg-white/5 border border-white/10 rounded-full p-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => setDeviceMode("desktop")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    deviceMode === "desktop" ? "bg-white text-slate-950" : "text-slate-300"
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  <span>iPad / Mac</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceMode("iphone")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    deviceMode === "iphone" ? "bg-white text-slate-950" : "text-slate-300"
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  <span>iPhone 26</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Preview Stage */}
      <div className="flex-1 p-3 md:p-6 flex items-center justify-center">
        {deviceMode === "desktop" ? (
          <div
            className="w-full max-w-[1380px] rounded-[2.4rem] p-4 md:p-5 border transition-all duration-300 flex flex-col md:flex-row gap-5 min-h-[760px]"
            style={{
              background: canvasBackground,
              borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.9)",
              color: isDark ? "#F8FAFC" : "#0F172A",
            }}
          >
            {/* iPadOS 26 Floating Liquid Glass Sidebar */}
            <aside
              className="w-full md:w-60 rounded-[1.9rem] p-4 flex flex-col justify-between shrink-0"
              style={glassPanel}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1.5">
                  <div className="flex items-end gap-1.5">
                    <span className="font-logo text-2xl font-bold leading-none">Alfred</span>
                    <span className="h-2 w-2 rounded-full bg-sky-400 mb-1" />
                  </div>
                  <div className="flex items-center gap-1">
                    {[Bell, History, Settings].map((Icon, i) => (
                      <span
                        key={i}
                        className="h-7 w-7 rounded-full flex items-center justify-center relative"
                        style={glassSubtle}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {i === 0 && (
                          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Glass Search Capsule */}
                <div
                  className="rounded-full px-3 py-2 flex items-center justify-between text-xs"
                  style={glassSubtle}
                >
                  <span className="flex items-center gap-2 opacity-65">
                    <Search className="h-3.5 w-3.5" />
                    Rechercher…
                  </span>
                  <span className="text-[10px] font-mono opacity-50 flex items-center">
                    <Command className="h-2.5 w-2.5 mr-0.5" />F
                  </span>
                </div>

                {/* Nav Pills */}
                <nav className="space-y-1 text-xs">
                  {[
                    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
                    { id: "emails", label: "Secrétariat", icon: Mail, badge: "3" },
                    { id: "litiges", label: "Litiges", icon: Scale, badge: "2" },
                    { id: "projets", label: "Projets", icon: FolderGit2 },
                    { id: "voyage", label: "Voyage", icon: Plane },
                    { id: "sante", label: "Santé & TDAH", icon: Brain },
                    { id: "courses", label: "Food", icon: ShoppingBag },
                    { id: "dressing", label: "Dressing", icon: Shirt },
                    { id: "sport", label: "Sport", icon: Dumbbell },
                    { id: "culture", label: "Culture", icon: BookOpen },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      (previewPage === "dashboard" && item.id === "dashboard") ||
                      (previewPage === "voyage" && item.id === "voyage");
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          if (item.id === "dashboard" || item.id === "voyage") {
                            setPreviewPage(item.id);
                          }
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-full transition-all text-left"
                        style={
                          isActive
                            ? {
                                background: isDark
                                  ? "rgba(255,255,255,0.18)"
                                  : "rgba(255,255,255,0.92)",
                                boxShadow: "0 4px 14px rgba(15,23,42,0.08)",
                                fontWeight: 700,
                              }
                            : { opacity: 0.8 }
                        }
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-3.5 w-3.5" />
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-600 dark:text-sky-300">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Bottom Segmented Control / Adaptive Switch */}
              <div className="space-y-2.5 pt-3">
                {variant === "adaptive" && (
                  <div
                    className="p-1 rounded-full grid grid-cols-2 gap-1 text-[11px] font-bold"
                    style={glassSubtle}
                  >
                    <button
                      type="button"
                      onClick={() => setAdaptiveMode("light")}
                      className={`py-1.5 rounded-full flex items-center justify-center gap-1 transition-all ${
                        adaptiveMode === "light" ? "bg-white text-slate-900 shadow-xs" : "opacity-65"
                      }`}
                    >
                      <Sun className="h-3 w-3" /> Clair
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdaptiveMode("dark")}
                      className={`py-1.5 rounded-full flex items-center justify-center gap-1 transition-all ${
                        adaptiveMode === "dark" ? "bg-slate-900 text-white shadow-xs" : "opacity-65"
                      }`}
                    >
                      <Moon className="h-3 w-3" /> Sombre
                    </button>
                  </div>
                )}

                <div className="p-3 rounded-2xl space-y-1.5" style={glassSubtle}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="opacity-70">Énergie TDAH</span>
                    <span className="font-bold text-amber-500">Modérée</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
                    <span className="py-1 rounded-full text-center opacity-60">Basse</span>
                    <span className="py-1 rounded-full text-center bg-emerald-400/30">Mod.</span>
                    <span className="py-1 rounded-full text-center opacity-60">Haute</span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main iPadOS 26 Glass Canvas */}
            {previewPage === "voyage" ? (
              <main className="flex-1 space-y-5">
                {/* Liquid Glass Hero */}
                <div className="relative h-44 rounded-[2rem] overflow-hidden shadow-lg">
                  <img
                    src="/voyage-thailande/images/thailand-hero.jpg"
                    alt="Thaïlande 2026"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 text-[11px] font-bold mb-1.5">
                        <Plane className="h-3 w-3" /> Etihad EY036 / EY404 · PNR X4V6BS
                      </span>
                      <h2 className="text-3xl font-extrabold tracking-tight">Thaïlande</h2>
                    </div>
                    <div
                      className="px-4 py-2 rounded-2xl text-right"
                      style={{
                        background: "rgba(255,255,255,0.2)",
                        backdropFilter: "blur(20px)",
                        border: "1px solid rgba(255,255,255,0.35)",
                      }}
                    >
                      <p className="text-[10px] uppercase tracking-wider text-white/80 font-bold">
                        Séjour en cours
                      </p>
                      <p className="text-sm font-extrabold">Bangkok · Chiang Mai · Îles</p>
                    </div>
                  </div>
                </div>

                {/* iOS 26 Segmented Glass Tabs */}
                <div
                  className="p-1.5 rounded-full flex items-center gap-1 overflow-x-auto"
                  style={glassPanel}
                >
                  {[
                    { label: "Budget", active: true },
                    { label: "Entrée & Documents" },
                    { label: "Vols Etihad" },
                    { label: "Hébergement" },
                    { label: "Visa & Extension" },
                    { label: "Valise" },
                    { label: "Chronologie" },
                  ].map((tab) => (
                    <span
                      key={tab.label}
                      className="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition-all"
                      style={
                        tab.active
                          ? {
                              background: isDark ? "rgba(255,255,255,0.2)" : "#FFFFFF",
                              boxShadow: "0 2px 10px rgba(15,23,42,0.08)",
                            }
                          : { opacity: 0.7 }
                      }
                    >
                      {tab.label}
                    </span>
                  ))}
                </div>

                {/* Budget Header Card (Liquid Glass) */}
                <div className="rounded-[1.9rem] p-5 space-y-4" style={glassPanel}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-8 w-8 rounded-full bg-sky-500/20 text-sky-600 flex items-center justify-center">
                        <Wallet className="h-4 w-4" />
                      </span>
                      <h3 className="text-base font-extrabold">Calculateur de budget quotidien</h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="opacity-70">Objectif / mois :</span>
                      <span className="px-3 py-1 rounded-full font-extrabold" style={glassSubtle}>
                        1 000 € (37 500 ฿)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl p-3.5" style={glassSubtle}>
                      <p className="text-[10px] font-bold uppercase opacity-60">Cible / jour</p>
                      <p className="text-xl font-extrabold text-sky-600 mt-0.5">1 250 ฿</p>
                      <p className="text-[11px] opacity-65">≈ 33,33 €</p>
                    </div>
                    <div className="rounded-2xl p-3.5" style={glassSubtle}>
                      <p className="text-[10px] font-bold uppercase opacity-60">Dépensé sur place</p>
                      <p className="text-xl font-extrabold mt-0.5">4 820 ฿</p>
                      <p className="text-[11px] opacity-65">128,53 € · Moy. 1 205 ฿/j</p>
                    </div>
                    <div className="rounded-2xl p-3.5" style={glassSubtle}>
                      <p className="text-[10px] font-bold uppercase opacity-60">Reste sur le mois</p>
                      <p className="text-xl font-extrabold text-emerald-600 mt-0.5">32 680 ฿</p>
                      <p className="text-[11px] opacity-65">≈ 871,47 €</p>
                    </div>
                  </div>
                </div>

                {/* Split: Add Expense Form + Frameless Scrollable Expenses */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-5 rounded-[1.9rem] p-5 space-y-3" style={glassPanel}>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider opacity-70">
                      Ajouter une dépense
                    </h4>
                    <div className="space-y-2.5 text-xs">
                      <div className="rounded-2xl px-3.5 py-2.5 opacity-70" style={glassSubtle}>
                        Dépense (ex: Pad Thai, Massage, Grab…)
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-2xl px-3.5 py-2.5 font-semibold" style={glassSubtle}>
                          180 THB
                        </div>
                        <div className="rounded-2xl px-3.5 py-2.5 font-semibold" style={glassSubtle}>
                          12 déc. 2026
                        </div>
                      </div>
                      <button
                        type="button"
                        className="w-full py-2.5 rounded-full bg-sky-500 text-white font-bold shadow-md shadow-sky-500/20"
                      >
                        + Ajouter la dépense
                      </button>
                    </div>
                  </div>

                  {/* Frameless Glass Expense Cards */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        { id: "daily", label: "Vue par jour" },
                        { id: "upcoming", label: "À venir" },
                        { id: "entries", label: "Liste des dépenses" },
                      ].map((t) => {
                        const active = voyageBudgetTab === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setVoyageBudgetTab(t.id as typeof voyageBudgetTab)}
                            className="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all"
                            style={
                              active
                                ? {
                                    background: "rgba(56, 189, 248, 0.9)",
                                    color: "#FFFFFF",
                                    boxShadow: "0 4px 12px rgba(56, 189, 248, 0.3)",
                                  }
                                : glassPanel
                            }
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5">
                      {[
                        {
                          date: "sam. 12 déc.",
                          rest: "Reste 720 ฿",
                          items: ["Pad Thai & Mango Sticky Rice · 180 ฿", "Grab Hua Lamphong · 120 ฿", "Happy Station 3/4 · 230 ฿"],
                        },
                        {
                          date: "ven. 11 déc.",
                          rest: "Reste 410 ฿",
                          items: ["Massage thaï 1h · 350 ฿", "Café quartier Ari · 110 ฿", "Happy Station 2/4 · 230 ฿"],
                        },
                      ].map((day) => (
                        <div key={day.date} className="rounded-[1.5rem] p-4 space-y-2" style={glassPanel}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold">{day.date}</span>
                            <span className="font-bold text-emerald-600">{day.rest} / 1 250 ฿</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200/60 overflow-hidden flex">
                            <div className="h-full w-1/3 bg-amber-400" />
                            <div className="h-full w-1/5 bg-sky-400" />
                            <div className="h-full w-1/6 bg-emerald-400" />
                          </div>
                          <div className="space-y-1 text-[11px] opacity-80 pt-1">
                            {day.items.map((it) => (
                              <p key={it}>{it}</p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </main>
            ) : (
            <main className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 space-y-5">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-xs font-semibold opacity-65">Samedi 12 Décembre · Lyon</p>
                    <h2 className="text-3xl font-extrabold tracking-tight">Bonjour, Alva</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    {variant === "adaptive" && (
                      <button
                        type="button"
                        onClick={() =>
                          setAdaptiveMode((m) => (m === "light" ? "dark" : "light"))
                        }
                        className="px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                        style={glassPanel}
                      >
                        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                        <span>{isDark ? "Mode Clair" : "Mode Sombre"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="px-4 py-2 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-sky-500/25"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Brain Dump</span>
                    </button>
                  </div>
                </div>

                {/* Glass Alfred Prompt Capsule */}
                <div
                  className="rounded-full p-2 pl-4 flex items-center justify-between gap-3"
                  style={glassPanel}
                >
                  <span className="text-xs opacity-70 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-sky-400" />
                    Demande à Alfred (trier, rédiger, planifier)…
                  </span>
                  <span className="px-4 py-2 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5">
                    <Send className="h-3.5 w-3.5" />
                    Envoyer
                  </span>
                </div>

                {/* Glass Mood Selector */}
                <div className="rounded-[1.9rem] p-5 space-y-3" style={glassPanel}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold">Comment tu te sens là maintenant ?</p>
                    <span className="text-[11px] font-semibold opacity-60">iOS 26 Glass</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {[
                      { label: "Enthousiaste", emoji: "🌸" },
                      { label: "Joyeuse", emoji: "☀️" },
                      { label: "Apaisée", emoji: "🌿" },
                      { label: "Énergique", emoji: "⚡" },
                      { label: "Anxieuse", emoji: "🌊" },
                      { label: "Bloquée", emoji: "🌀" },
                    ].map((m) => {
                      const active = selectedMood === m.label;
                      return (
                        <button
                          key={m.label}
                          type="button"
                          onClick={() => setSelectedMood(m.label)}
                          className="p-2.5 rounded-2xl flex flex-col items-center gap-1.5 transition-all"
                          style={
                            active
                              ? {
                                  background: "rgba(56, 189, 248, 0.25)",
                                  border: "1px solid rgba(56, 189, 248, 0.55)",
                                }
                              : glassSubtle
                          }
                        >
                          <span className="text-lg">{m.emoji}</span>
                          <span className="text-[11px] font-bold">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Health Rings in Liquid Glass */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { icon: Moon, title: "SOMMEIL", val: "7h 48", sub: "Score 86/100", pct: 86, color: "#34D399" },
                    { icon: Footprints, title: "PAS DU JOUR", val: "6 420", sub: "64 % objectif", pct: 64, color: "#38BDF8" },
                    { icon: Activity, title: "ACTIVITÉ", val: "20 min", sub: "Marche douce", pct: 50, color: "#F472B6" },
                  ].map((s) => {
                    const Icon = s.icon;
                    return (
                      <div
                        key={s.title}
                        className="rounded-[1.75rem] p-4 flex items-center justify-between gap-3"
                        style={glassPanel}
                      >
                        <div>
                          <span className="text-[10px] font-extrabold tracking-wider opacity-60 flex items-center gap-1">
                            <Icon className="h-3 w-3" /> {s.title}
                          </span>
                          <p className="text-2xl font-extrabold mt-1">{s.val}</p>
                          <p className="text-[11px] opacity-65">{s.sub}</p>
                        </div>
                        <svg className="h-12 w-12 -rotate-90 shrink-0" viewBox="0 0 48 48">
                          <circle
                            cx="24"
                            cy="24"
                            r="18"
                            fill="none"
                            stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)"}
                            strokeWidth="5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r="18"
                            fill="none"
                            stroke={s.color}
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={`${(s.pct / 100) * 113.1} 113.1`}
                          />
                        </svg>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Domain Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[1.75rem] p-5 space-y-2" style={glassPanel}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold opacity-70">LITIGES PRIORITAIRES</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400/25 text-amber-500 font-bold text-[10px]">
                        2 dossiers
                      </span>
                    </div>
                    <p className="text-sm font-extrabold">Allianz · Désignation expert Lyon</p>
                    <p className="text-xs opacity-65">Échéance : 16 Décembre 2026</p>
                  </div>

                  <div className="rounded-[1.75rem] p-5 space-y-2" style={glassPanel}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold opacity-70">SECRÉTARIAT</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-400/25 text-sky-500 font-bold text-[10px]">
                        3 à traiter
                      </span>
                    </div>
                    <p className="text-sm font-extrabold">Brouillons IA prêts à relire</p>
                    <p className="text-xs opacity-65">Boîte Gmail synchronisée</p>
                  </div>
                </div>
              </div>

              {/* Right: Liquid Glass Calendar */}
              <div className="xl:col-span-4 rounded-[1.9rem] p-5 space-y-4" style={glassPanel}>
                <div className="flex items-center justify-between">
                  <span
                    className="h-8 w-8 rounded-full flex items-center justify-center"
                    style={glassSubtle}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                  <span className="px-3.5 py-1 rounded-full text-xs font-extrabold" style={glassSubtle}>
                    Décembre 2026
                  </span>
                  <span
                    className="h-8 w-8 rounded-full flex items-center justify-center"
                    style={glassSubtle}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold opacity-55">
                  {["LU", "MA", "ME", "JE", "VE", "SA", "DI"].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-xs">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((d) => {
                    const active = selectedDay === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDay(d)}
                        className="h-8 w-8 rounded-full mx-auto flex items-center justify-center font-bold transition-all"
                        style={
                          active
                            ? {
                                background: "rgba(56, 189, 248, 0.9)",
                                color: "#FFFFFF",
                                boxShadow: "0 4px 12px rgba(56, 189, 248, 0.35)",
                              }
                            : undefined
                        }
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="w-full py-2.5 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter un rappel
                </button>

                <div className="space-y-2 pt-1">
                  <div className="p-3 rounded-2xl flex items-center justify-between text-xs" style={glassSubtle}>
                    <div>
                      <p className="font-bold">Tyrosine &amp; Magnésium</p>
                      <p className="text-[10px] opacity-65">09:00 · Santé</p>
                    </div>
                    <span className="h-5 w-5 rounded-full bg-emerald-400/30 flex items-center justify-center">
                      <Check className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </div>
            </main>
            )}
          </div>
        ) : (
          /* iPhone 26 Liquid Glass Preview */
          <div
            className="w-[390px] h-[780px] rounded-[3.2rem] p-3 border-[3px] border-slate-700 shadow-2xl flex flex-col overflow-hidden"
            style={{ background: canvasBackground, color: isDark ? "#F8FAFC" : "#0F172A" }}
          >
            {/* Dynamic Island */}
            <div className="h-10 flex items-center justify-between px-5 shrink-0">
              <span className="text-xs font-bold">9:41</span>
              <div className="w-24 h-6 bg-black rounded-full" />
              <span className="text-[10px] font-bold">5G</span>
            </div>

            {/* iOS 26 Floating Glass Header */}
            <div className="px-3 pb-2 shrink-0">
              <div
                className="rounded-full px-3.5 py-2 flex items-center justify-between"
                style={glassPanel}
              >
                <span className="font-logo text-xl font-bold">Alfred</span>
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-full bg-sky-500 text-white flex items-center justify-center">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold" style={glassSubtle}>
                    Menu
                  </span>
                </div>
              </div>
            </div>

            {/* Scrollable Mobile Content */}
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
              <div className="rounded-3xl p-4 space-y-2" style={glassPanel}>
                <p className="text-[11px] opacity-65">Bonjour, Alva</p>
                <p className="text-sm font-extrabold">Comment tu te sens ?</p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {["☀️ Joyeuse", "🌿 Apaisée", "⚡ Énergique", "🌀 Bloquée"].map((m) => (
                    <span
                      key={m}
                      className="px-3 py-1.5 rounded-full text-xs font-bold shrink-0"
                      style={glassSubtle}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-3xl p-4 space-y-1" style={glassPanel}>
                  <span className="text-[10px] font-bold opacity-60">SOMMEIL</span>
                  <p className="text-xl font-extrabold">7h 48</p>
                  <p className="text-[11px] opacity-65">86 / 100</p>
                </div>
                <div className="rounded-3xl p-4 space-y-1" style={glassPanel}>
                  <span className="text-[10px] font-bold opacity-60">PAS</span>
                  <p className="text-xl font-extrabold">6 420</p>
                  <p className="text-[11px] opacity-65">64 %</p>
                </div>
              </div>

              <div className="rounded-3xl p-4 space-y-2" style={glassPanel}>
                <span className="text-[10px] font-bold opacity-60">PRIORITÉ LITIGES</span>
                <p className="text-xs font-extrabold">Allianz · Désignation expert Lyon</p>
                <p className="text-[11px] opacity-65">Avant le 16 déc. 2026</p>
              </div>
            </div>

            {/* iOS 26 Floating Glass Tab Bar */}
            <div className="px-3 pt-2 pb-1 shrink-0">
              <div
                className="rounded-full px-4 py-2.5 flex items-center justify-around"
                style={glassPanel}
              >
                {[LayoutDashboard, Mail, Scale, Brain, User].map((Icon, i) => (
                  <span
                    key={i}
                    className={`h-8 w-8 rounded-full flex items-center justify-center ${
                      i === 0 ? "bg-sky-500 text-white" : "opacity-70"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Ios26PreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0C10] text-white flex items-center justify-center text-xs">
          Chargement de l&apos;aperçu iOS 26…
        </div>
      }
    >
      <Ios26PreviewContent />
    </Suspense>
  );
}
