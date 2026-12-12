"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Command,
  Dumbbell,
  Flame,
  FolderGit2,
  Footprints,
  History,
  LayoutDashboard,
  Mail,
  Moon,
  Palette,
  Plane,
  Play,
  Plus,
  PlusCircle,
  Scale,
  Search,
  Send,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  Brain,
  Heart,
} from "lucide-react";

type ConceptId = "editorial" | "apple-glass" | "pastel-tactile" | "dark-focus";

interface ConceptMeta {
  id: ConceptId;
  badge: string;
  name: string;
  subtitle: string;
  uxHighlights: string[];
}

const CONCEPTS: ConceptMeta[] = [
  {
    id: "editorial",
    badge: "01",
    name: "Atelier Éditorial",
    subtitle: "Papier chaud, typographie soignée & « Un seul cap aujourd'hui »",
    uxHighlights: [
      "Menu lin clair intégré (zéro rupture visuelle)",
      "Bloc « Cap du jour » anti-dispersion en haut",
      "Timeline horaire claire à la place d'un gros calendrier",
    ],
  },
  {
    id: "apple-glass",
    badge: "02",
    name: "Apple Glass & Dock",
    subtitle: "Widgets translucides, anneaux de santé & dock flottant en bas",
    uxHighlights: [
      "100 % de largeur utile grâce au Dock flottant",
      "Anneaux SVG visuels (Sommeil, Pas, Compléments)",
      "Barre Spotlight ⌘K pour parler à Alfred partout",
    ],
  },
  {
    id: "pastel-tactile",
    badge: "03",
    name: "Pastel Pop Tactile",
    subtitle: "ADN Alfred sublimé : cartes colorées, menu regroupé & minuteur doux",
    uxHighlights: [
      "Menu gauche allégé (4 pôles clairs au lieu de 13 lignes)",
      "Couleur = catégorie (repérage instantané TDAH)",
      "Mini-sprint 15 min intégré dans le bloc Maintenant",
    ],
  },
  {
    id: "dark-focus",
    badge: "04",
    name: "Nuit Sereine",
    subtitle: "Dark glass reposant, zéro sidebar & vue « 3 blocs essentiels »",
    uxHighlights: [
      "Navigation haute épurée (zéro colonne latérale)",
      "Confort oculaire maximal le soir (contraste doux)",
      "To-do « Aujourd'hui » façon Things/Linear au centre",
    ],
  },
];

export default function DesignPreviewPage() {
  const [activeConcept, setActiveConcept] = useState<ConceptId>("editorial");
  const current = CONCEPTS.find((c) => c.id === activeConcept) ?? CONCEPTS[0];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col">
      {/* Top Switcher */}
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
              <Link
                href="/voyage-preview"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 transition-colors shrink-0"
              >
                <Plane className="h-3.5 w-3.5 text-[#f7da64]" />
                <span>Aperçu Voyage</span>
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#f7b5d5]" />
                  <h1 className="text-sm font-extrabold tracking-tight">
                    4 Directions UX &amp; UI pour Alfred
                  </h1>
                </div>
                <p className="text-[11px] text-slate-400">
                  Mises en page, navigations et ambiances visuelles réellement différentes (aperçu sans impact sur l&apos;app).
                </p>
              </div>
            </div>

            {/* Concept Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {CONCEPTS.map((c) => {
                const isActive = c.id === activeConcept;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConcept(c.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? "bg-[#f7b5d5] text-[#121316] shadow-lg shadow-[#f7b5d5]/20"
                        : "bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <span className="opacity-60 font-mono text-[10px]">{c.badge}</span>
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Concept UX Rationale */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
            <p className="text-slate-200 font-semibold">{current.subtitle}</p>
            <div className="flex flex-wrap gap-2">
              {current.uxHighlights.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-300"
                >
                  <Check className="h-3 w-3 text-[#f7da64]" />
                  {h}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Canvas */}
      <div className="flex-1 p-3 md:p-6 flex items-stretch justify-center">
        <div className="w-full max-w-[1380px]">
          {activeConcept === "editorial" && <EditorialConcept />}
          {activeConcept === "apple-glass" && <AppleGlassConcept />}
          {activeConcept === "pastel-tactile" && <PastelTactileConcept />}
          {activeConcept === "dark-focus" && <DarkFocusConcept />}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   01. ATELIER ÉDITORIAL (Papier chaud, typographie, Cap du jour, Timeline)
   ============================================================================ */
function EditorialConcept() {
  const [mood, setMood] = useState("Apaisée");
  return (
    <div className="rounded-[2rem] overflow-hidden bg-[#F7F5EF] text-[#1C1917] border border-[#E5E0D5] shadow-2xl flex flex-col md:flex-row min-h-[760px]">
      {/* Warm Linen Sidebar */}
      <aside className="w-full md:w-56 bg-[#EFECE3] border-b md:border-b-0 md:border-r border-[#E2DDD0] p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-logo text-3xl font-bold text-[#1C1917]">Alfred.</span>
            <div className="flex items-center gap-1.5">
              <span className="h-7 w-7 rounded-full bg-white border border-[#E2DDD0] flex items-center justify-center text-[#57534E] relative">
                <Bell className="h-3.5 w-3.5" />
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C86D51]" />
              </span>
              <span className="h-7 w-7 rounded-full bg-white border border-[#E2DDD0] flex items-center justify-center text-[#57534E]">
                <History className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          <div className="bg-white/80 border border-[#E2DDD0] rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-[#78716C]">
            <Search className="h-3.5 w-3.5" />
            <span>Rechercher…</span>
          </div>

          <nav className="space-y-1 text-xs">
            {[
              { label: "Aujourd'hui", icon: Sun, active: true },
              { label: "Secrétariat", icon: Mail, count: "3" },
              { label: "Litiges", icon: Scale, count: "2" },
              { label: "Projets", icon: FolderGit2 },
              { label: "Santé & TDAH", icon: Brain },
              { label: "Food & Courses", icon: ShoppingBag },
              { label: "Dressing", icon: Shirt },
              { label: "Culture", icon: BookOpen },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl transition-colors ${
                    item.active
                      ? "bg-white text-[#1C1917] font-bold shadow-xs border border-[#E2DDD0]"
                      : "text-[#57534E] hover:bg-white/50 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  {item.count && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F2E5DF] text-[#9A472F]">
                      {item.count}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E2DDD0] flex items-center justify-between text-xs text-[#57534E]">
          <span>Énergie du jour</span>
          <span className="px-2.5 py-1 rounded-full bg-[#DCE6DF] text-[#2F4F3E] font-bold text-[11px]">
            Modérée
          </span>
        </div>
      </aside>

      {/* Main Editorial Canvas */}
      <main className="flex-1 p-6 md:p-10 space-y-7">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E0D5]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-[#8C8478]">
              Samedi 12 Décembre · Lyon
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#1C1917] mt-1">
              Bonjour Alva, avançons en douceur.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="px-4 py-2 rounded-full bg-[#1C1917] text-[#F7F5EF] text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Brain Dump</span>
            </button>
          </div>
        </div>

        {/* Cap du jour + Alfred */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E0D5] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C86D51]">
                ★ Ton seul cap prioritaire
              </span>
              <span className="text-[11px] text-[#78716C]">Litige Allianz</span>
            </div>
            <h3 className="text-lg font-bold leading-snug">
              Envoyer le mail à Allianz pour demander un médecin expert sur Lyon (avant le 16 déc.)
            </h3>
            <div className="flex items-center gap-2 pt-1">
              <span className="px-3 py-1.5 rounded-lg bg-[#C86D51] text-white text-xs font-bold">
                Ouvrir le courrier prêt
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[#F7F5EF] border border-[#E5E0D5] text-xs font-semibold text-[#57534E]">
                Découper en 2 min
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#EFECE3]/70 rounded-2xl border border-[#E5E0D5] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#57534E]">Comment te sens-tu ?</p>
              <div className="flex flex-wrap gap-1.5">
                {["Joyeuse", "Apaisée", "Énergique", "Dispersée", "Anxieuse", "Bloquée"].map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                        mood === m
                          ? "bg-[#1C1917] text-white"
                          : "bg-white border border-[#E2DDD0] text-[#57534E]"
                      }`}
                    >
                      {m}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E2DDD0] px-3 py-2 flex items-center justify-between text-xs text-[#78716C]">
              <span>Demander quelque chose à Alfred…</span>
              <Send className="h-3.5 w-3.5 text-[#1C1917]" />
            </div>
          </div>
        </div>

        {/* Lower Split: Timeline + Minimal Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E0D5] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold">Fil de la journée</h4>
              <span className="text-xs text-[#78716C]">3 rendez-vous / rappels</span>
            </div>
            <div className="space-y-3">
              {[
                { time: "09:00", title: "Tyrosine & Magnésium", tag: "Santé", done: true },
                { time: "11:30", title: "Relire 2 emails urgents Secrétariat", tag: "Emails", done: false },
                { time: "16:00", title: "Marche douce 20 min au parc", tag: "Sport", done: false },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex items-center justify-between py-2.5 border-b border-[#F2EFE8] last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#8C8478] w-11">{row.time}</span>
                    <span
                      className={`text-xs font-bold ${
                        row.done ? "line-through text-[#A8A29E]" : "text-[#1C1917]"
                      }`}
                    >
                      {row.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F5EF] border border-[#E5E0D5] text-[#57534E]">
                    {row.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            {[
              { label: "Sommeil", val: "7h 48", sub: "Score 86/100" },
              { label: "Pas du jour", val: "6 420", sub: "64 % objectif" },
              { label: "Dressing", val: "Automne", sub: "Pull écru + chino" },
              { label: "Food", val: "88/100", sub: "Bowl Oméga-3" },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-2xl border border-[#E5E0D5] p-4 flex flex-col justify-between"
              >
                <span className="text-[10px] uppercase tracking-wider font-bold text-[#8C8478]">
                  {k.label}
                </span>
                <div className="mt-2">
                  <p className="text-xl font-extrabold text-[#1C1917]">{k.val}</p>
                  <p className="text-[11px] text-[#78716C]">{k.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

/* ============================================================================
   02. APPLE GLASS & DOCK (Widgets translucides, anneaux SVG, Dock en bas)
   ============================================================================ */
function AppleGlassConcept() {
  const [selectedDay, setSelectedDay] = useState(12);
  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-gradient-to-br from-[#EEF2FA] via-[#F7F4FA] to-[#F3F7F4] text-slate-900 border border-white/80 shadow-2xl p-5 md:p-8 flex flex-col justify-between min-h-[760px] relative">
      {/* Top Spotlight + Profile Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-rose-400 text-white font-logo text-2xl font-bold flex items-center justify-center shadow-md">
            A
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
              Bonjour, Alva
            </h2>
            <p className="text-xs text-slate-500">12 déc. · 3 emails en attente · Énergie haute</p>
          </div>
        </div>

        {/* Spotlight Search/Ask Pill */}
        <div className="flex-1 max-w-md bg-white/80 backdrop-blur-xl border border-white rounded-2xl px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <span>Demander à Alfred ou rechercher…</span>
          </div>
          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-mono font-bold text-slate-500">
            <Command className="h-2.5 w-2.5" />K
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-10 w-10 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-xs flex items-center justify-center text-slate-700 relative"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500" />
          </button>
          <button
            type="button"
            className="h-10 w-10 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-xs flex items-center justify-center text-slate-700"
          >
            <History className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="h-10 w-10 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-xs flex items-center justify-center text-slate-700"
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Apple Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1 items-start">
        {/* Left: Health Rings + Mood */}
        <div className="md:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { title: "Sommeil", val: "7h 48", pct: 86, color: "#10B981", sub: "Score 86/100" },
              { title: "Activité Pas", val: "6 420", pct: 64, color: "#6366F1", sub: "Objectif 10 000" },
              { title: "Compléments", val: "3 / 4", pct: 75, color: "#F43F5E", sub: "1 restant ce soir" },
            ].map((ring) => (
              <div
                key={ring.title}
                className="bg-white/75 backdrop-blur-xl rounded-[1.75rem] border border-white p-5 shadow-sm flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] font-bold text-slate-500">{ring.title}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{ring.val}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{ring.sub}</p>
                </div>
                <svg className="h-14 w-14 -rotate-90 shrink-0" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r="19"
                    fill="none"
                    stroke="rgba(148,163,184,0.2)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="19"
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={`${(ring.pct / 100) * 119.4} 119.4`}
                  />
                </svg>
              </div>
            ))}
          </div>

          {/* Mood + Actions */}
          <div className="bg-white/75 backdrop-blur-xl rounded-[1.75rem] border border-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Météo intérieure</h3>
              <span className="text-xs font-semibold text-indigo-600">Mode doux activé</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { label: "Joyeuse", emoji: "☀️", active: true },
                { label: "Apaisée", emoji: "🌿" },
                { label: "Énergique", emoji: "⚡" },
                { label: "Sensible", emoji: "💧" },
                { label: "Anxieuse", emoji: "🌊" },
                { label: "Bloquée", emoji: "🌀" },
              ].map((m) => (
                <div
                  key={m.label}
                  className={`px-4 py-2.5 rounded-2xl flex items-center gap-2 text-xs font-bold shrink-0 ${
                    m.active
                      ? "bg-slate-900 text-white shadow-md"
                      : "bg-white/80 text-slate-700 border border-slate-200/70"
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2x2 Bento Domain Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-rose-500 to-amber-400 text-white rounded-[1.75rem] p-5 shadow-md space-y-2">
              <div className="flex items-center justify-between text-xs font-bold opacity-90">
                <span className="flex items-center gap-1.5">
                  <Scale className="h-4 w-4" /> LITIGES URGENTS
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/20">2 dossiers</span>
              </div>
              <p className="text-base font-extrabold">Allianz · Désignation expert Lyon</p>
              <p className="text-xs opacity-90">Échéance convocation : 16 déc. 2026</p>
            </div>

            <div className="bg-white/75 backdrop-blur-xl rounded-[1.75rem] border border-white p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-indigo-500" /> SECRÉTARIAT
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  3 à répondre
                </span>
              </div>
              <p className="text-base font-extrabold text-slate-900">
                Boîte synchronisée en direct
              </p>
              <p className="text-xs text-slate-500">Brouillons IA prêts en 1 clic</p>
            </div>
          </div>
        </div>

        {/* Right: Frosted Calendar Widget */}
        <div className="md:col-span-4 bg-white/75 backdrop-blur-xl rounded-[1.75rem] border border-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold">Décembre 2026</span>
            <div className="flex items-center gap-1">
              <span className="h-7 w-7 rounded-full bg-white flex items-center justify-center shadow-xs">
                <ChevronLeft className="h-3.5 w-3.5" />
              </span>
              <span className="h-7 w-7 rounded-full bg-white flex items-center justify-center shadow-xs">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`h-8 w-8 rounded-full mx-auto flex items-center justify-center font-bold ${
                  selectedDay === d
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Rappels du {selectedDay} déc.</span>
              <button
                type="button"
                className="h-7 w-7 rounded-full bg-slate-900 text-white flex items-center justify-center"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-3 rounded-2xl bg-white/90 text-xs font-semibold flex items-center justify-between">
              <span>Relancer BNC / Allianz</span>
              <span className="text-[10px] text-slate-400">14:30</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Bottom Dock */}
      <div className="mt-6 mx-auto bg-white/85 backdrop-blur-2xl border border-white rounded-full px-3 py-2 shadow-xl flex items-center gap-1.5 overflow-x-auto max-w-full">
        {[
          { label: "Dashboard", icon: LayoutDashboard, active: true },
          { label: "Emails", icon: Mail },
          { label: "Litiges", icon: Scale },
          { label: "Projets", icon: FolderGit2 },
          { label: "Santé", icon: Heart },
          { label: "Food", icon: ShoppingBag },
          { label: "Dressing", icon: Shirt },
          { label: "Sport", icon: Dumbbell },
          { label: "Brain Dump", icon: PlusCircle, accent: true },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`px-3 py-2 rounded-full flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer transition-all ${
                item.active
                  ? "bg-slate-900 text-white"
                  : item.accent
                    ? "bg-amber-300 text-slate-900"
                    : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   03. PASTEL POP TACTILE (ADN Alfred sublimé, 4 pôles, mini-sprint intégré)
   ============================================================================ */
function PastelTactileConcept() {
  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-[#FAF7F0] text-[#141519] border border-[#E8E2D4] shadow-2xl flex flex-col md:flex-row min-h-[760px]">
      {/* Grouped Compact Dark Sidebar */}
      <aside className="w-full md:w-60 bg-[#141519] text-slate-200 m-0 md:m-3 rounded-none md:rounded-[2rem] p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <span className="font-logo text-2xl font-bold text-white">
              Alfred <span className="text-[#f7b5d5]">•</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="h-7 w-7 rounded-xl bg-white/10 flex items-center justify-center">
                <Bell className="h-3.5 w-3.5 text-[#f7b5d5]" />
              </span>
              <span className="h-7 w-7 rounded-xl bg-white/10 flex items-center justify-center">
                <History className="h-3.5 w-3.5 text-[#f7da64]" />
              </span>
            </div>
          </div>

          {/* 4 Clear Groups instead of 13 flat items */}
          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-2 mb-1">
                Quotidien
              </p>
              <div className="space-y-0.5">
                <div className="px-3 py-2 rounded-xl bg-[#f7b5d5] text-[#141519] font-extrabold flex items-center gap-2">
                  <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
                </div>
                <div className="px-3 py-1.5 rounded-xl text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5" /> Secrétariat
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">
                    3
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-xl text-slate-300 flex items-center gap-2">
                  <FolderGit2 className="h-3.5 w-3.5" /> Projets &amp; Voyage
                </div>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-2 mb-1">
                Bien-être
              </p>
              <div className="space-y-0.5 text-slate-300">
                <div className="px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <Brain className="h-3.5 w-3.5 text-[#a8bf6f]" /> Santé &amp; TDAH
                </div>
                <div className="px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <Dumbbell className="h-3.5 w-3.5 text-[#99b7e3]" /> Sport
                </div>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-2 mb-1">
                Vie pratique
              </p>
              <div className="space-y-0.5 text-slate-300">
                <div className="px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <Scale className="h-3.5 w-3.5 text-[#f7da64]" /> Litiges (2)
                </div>
                <div className="px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <ShoppingBag className="h-3.5 w-3.5" /> Food &amp; Dressing
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="w-full py-2.5 rounded-2xl bg-[#f7da64] text-[#141519] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Brain Dump rapide</span>
        </button>
      </aside>

      {/* Main Tactile Canvas */}
      <main className="flex-1 p-6 md:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Bonjour, Alva !</h2>
            <p className="text-xs text-slate-500">Une couleur par domaine pour tout repérer en un clin d&apos;œil.</p>
          </div>
          <div className="bg-white border border-[#E8E2D4] rounded-full px-4 py-2 flex items-center gap-2 text-xs text-slate-500 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#f7b5d5]" />
            <span>Parler à Alfred…</span>
          </div>
        </div>

        {/* Hero Row: "Maintenant" + Mini Pomodoro */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-[#f7da64] rounded-[2rem] p-6 text-[#141519] flex flex-col justify-between gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#141519] text-white text-[10px] font-extrabold uppercase tracking-wider">
                Maintenant · Sprint doux
              </span>
              <span className="font-mono font-extrabold text-sm">15:00</span>
            </div>
            <div>
              <h3 className="text-xl font-extrabold leading-snug">
                Envoyer le mail Allianz (désignation médecin expert à Lyon)
              </h3>
              <p className="text-xs text-slate-800 mt-1">
                Tout est déjà rédigé dans Litiges — juste relire l&apos;adresse et cliquer sur Envoyer.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> Démarrer 15 min
              </button>
              <span className="px-3 py-2 rounded-full bg-white/60 text-xs font-bold">
                Changer de tâche
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#f7b5d5] rounded-[2rem] p-6 text-[#141519] flex flex-col justify-between shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Humeur du moment
            </span>
            <div>
              <p className="text-2xl font-extrabold">☀️ Joyeuse</p>
              <p className="text-xs text-slate-800 mt-1">
                Parfait pour boucler 1 action importante sans pression.
              </p>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {["Apaisée", "Énergique", "Bloquée"].map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-1 rounded-full bg-white/60 text-[11px] font-bold"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Color-Coded Domain Bento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              bg: "#CFE3B4",
              tag: "SANTÉ & SOMMEIL",
              val: "7h 48 · 86/100",
              sub: "6 420 pas aujourd'hui",
            },
            {
              bg: "#C8DBF5",
              tag: "SPORT DOPAMINE",
              val: "Circuit 15 min",
              sub: "Adapté à ton énergie",
            },
            {
              bg: "#FFFFFF",
              tag: "FOOD & FRIGO",
              val: "Bowl Oméga-3",
              sub: "Score nutrition 88/100",
            },
            {
              bg: "#E6D9F7",
              tag: "AGENDA DU JOUR",
              val: "12 Décembre",
              sub: "2 rappels prévus",
            },
          ].map((c) => (
            <div
              key={c.tag}
              className="rounded-[1.75rem] p-5 border border-black/5 flex flex-col justify-between gap-4 shadow-xs"
              style={{ backgroundColor: c.bg }}
            >
              <span className="text-[10px] font-extrabold tracking-wider text-slate-700">
                {c.tag}
              </span>
              <div>
                <p className="text-base font-extrabold text-[#141519]">{c.val}</p>
                <p className="text-xs text-slate-700 mt-0.5">{c.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

/* ============================================================================
   04. NUIT SEREINE (Dark Glass, zéro sidebar, 3 blocs essentiels)
   ============================================================================ */
function DarkFocusConcept() {
  const [checked, setChecked] = useState<Record<string, boolean>>({
    "Tyrosine & Magnésium": true,
  });

  return (
    <div
      className="rounded-[2.2rem] overflow-hidden text-slate-100 border border-white/10 shadow-2xl p-6 md:p-8 space-y-6 min-h-[760px]"
      style={{
        background:
          "radial-gradient(circle at 15% 10%, rgba(247,181,213,0.12), transparent 40%), radial-gradient(circle at 85% 20%, rgba(153,183,227,0.12), transparent 40%), #0E1016",
      }}
    >
      {/* Minimal Top Navigation (No Sidebar) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-6">
          <span className="font-logo text-2xl font-bold text-white">
            Alfred <span className="text-[#f7b5d5]">•</span>
          </span>
          <nav className="flex items-center gap-1.5 flex-wrap text-xs">
            {["Aujourd'hui", "Secrétariat (3)", "Litiges (2)", "Projets", "Santé", "Food"].map(
              (tab, idx) => (
                <span
                  key={tab}
                  className={`px-3 py-1.5 rounded-full font-semibold cursor-pointer ${
                    idx === 0
                      ? "bg-[#f7b5d5] text-[#121316] font-bold"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab}
                </span>
              )
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-[#f7da64]" /> Historique
          </span>
          <span className="px-3 py-1.5 rounded-full bg-white/10 text-xs font-bold text-white flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Brain Dump
          </span>
        </div>
      </div>

      {/* Block 1: Greeting + Alfred Prompt + Mood */}
      <div className="bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-white">Bonsoir, Alva</h2>
          <p className="text-xs text-slate-400">
            Humeur : <span className="text-[#f7b5d5] font-bold">Apaisée</span> · Énergie{" "}
            <span className="text-[#f7da64] font-bold">Modérée</span>
          </p>
        </div>

        <div className="flex-1 max-w-xl bg-[#0B0D12] border border-white/10 rounded-full px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#f7b5d5]" />
            Demande à Alfred de trier, rédiger ou planifier…
          </span>
          <span className="px-3 py-1 rounded-full bg-[#f7b5d5] text-[#121316] text-xs font-extrabold">
            Envoyer
          </span>
        </div>
      </div>

      {/* Block 2 & 3: Focus List + Calm Side Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white/[0.04] border border-white/10 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#f7da64]" />
              Les 3 essentiels du jour
            </h3>
            <span className="text-xs text-slate-400">12 Décembre</span>
          </div>

          <div className="space-y-2.5">
            {[
              { title: "Tyrosine & Magnésium", meta: "09:00 · Santé" },
              { title: "Envoyer mail Allianz (expert Lyon)", meta: "Priorité · Litiges" },
              { title: "Répondre aux 2 emails importants", meta: "Secrétariat" },
            ].map((item) => {
              const isDone = Boolean(checked[item.title]);
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() =>
                    setChecked((prev) => ({ ...prev, [item.title]: !prev[item.title] }))
                  }
                  className="w-full text-left p-3.5 rounded-2xl bg-[#141720] border border-white/10 hover:border-[#f7b5d5]/50 flex items-center justify-between gap-3 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                        isDone
                          ? "bg-[#f7b5d5] border-[#f7b5d5] text-[#121316]"
                          : "border-slate-600"
                      }`}
                    >
                      {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          isDone ? "line-through text-slate-500" : "text-slate-100"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.meta}</p>
                    </div>
                  </div>
                  <Clock className="h-3.5 w-3.5 text-slate-600" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-4 space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                Sommeil
              </span>
              <p className="text-2xl font-extrabold text-emerald-300">7h 48</p>
              <p className="text-[11px] text-slate-500">Score 86/100</p>
            </div>
            <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-4 space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                Pas du jour
              </span>
              <p className="text-2xl font-extrabold text-[#99b7e3]">6 420</p>
              <p className="text-[11px] text-slate-500">64 % objectif</p>
            </div>
          </div>

          <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[#f7b5d5]" /> Prochaines échéances
              </span>
              <span className="text-slate-400">Décembre</span>
            </div>
            <div className="text-xs text-slate-300 space-y-1.5 pt-1">
              <p className="flex justify-between">
                <span>• Convocation Allianz</span>
                <span className="text-[#f7da64] font-mono">16/12</span>
              </p>
              <p className="flex justify-between">
                <span>• Réponse DSP2 BNC</span>
                <span className="text-[#f7b5d5] font-mono">17/12</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
