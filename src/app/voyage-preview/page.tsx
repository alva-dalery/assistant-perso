"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  CreditCard,
  FileText,
  Luggage,
  MapPin,
  Palette,
  Plane,
  QrCode,
  Sparkles,
  Sun,
  Train,
  Utensils,
} from "lucide-react";

type VoyageConceptId = "magazine" | "wallet-pass" | "split-map" | "alfred-bento";

interface VoyageConceptMeta {
  id: VoyageConceptId;
  badge: string;
  name: string;
  subtitle: string;
  uxHighlights: string[];
}

const VOYAGE_CONCEPTS: VoyageConceptMeta[] = [
  {
    id: "magazine",
    badge: "01",
    name: "Carnet Magazine",
    subtitle: "Grande photo immersive, frise d'étapes & timeline jour par jour",
    uxHighlights: [
      "Lecture fluide type carnet de voyage Kinfolk",
      "Pochette PDF (billets & reçus) toujours visible",
      "Convertisseur EUR ↔ THB intégré",
    ],
  },
  {
    id: "wallet-pass",
    badge: "02",
    name: "Pass & Aéroport (iPhone-first)",
    subtitle: "Carte d'embarquement active en haut + onglets rapides en 1 tap",
    uxHighlights: [
      "Pensé pour l'usage en déplacement / aéroport",
      "Infos critiques (vol, hôtel, adresse Grab) en 1 seconde",
      "Zéro surcharge : 1 onglet = 1 besoin",
    ],
  },
  {
    id: "split-map",
    badge: "03",
    name: "Carte & Étapes (Split View)",
    subtitle: "Parcours visuel à gauche + fiche détaillée de l'étape à droite",
    uxHighlights: [
      "Vue globale du trajet Bangkok → Chiang Mai → Îles",
      "Détails filtrés par étape (hôtel, restos, transport)",
      "Bouton « Copier l'adresse » pour taxi / Grab",
    ],
  },
  {
    id: "alfred-bento",
    badge: "04",
    name: "Bento Alfred Unifié",
    subtitle: "Intégration native dans l'univers Alfred (exit l'iframe séparé)",
    uxHighlights: [
      "100 % cohérent avec le reste de l'application",
      "4 cartes pastel (Vol, Hôtels, Valise, PDF)",
      "Checklist pré-départ anti-oubli TDAH",
    ],
  },
];

const STOPS = [
  {
    id: "bkk",
    city: "Bangkok",
    dates: "Jour 1 – 4",
    nights: "3 nuits",
    weather: "32°C · Ensoleillé",
    hotel: "Ari Boutique Hotel",
    address: "Soi Ari 4, Phaya Thai, Bangkok",
    transport: "Vol aller · Arrivée Suvarnabhumi (BKK)",
    highlights: ["Wat Arun au coucher du soleil", "Quartier Ari & cafés", "Marché de Chatuchak"],
  },
  {
    id: "cnx",
    city: "Chiang Mai",
    dates: "Jour 5 – 9",
    nights: "5 nuits",
    weather: "28°C · Doux",
    hotel: "Nimman Wooden House",
    address: "Nimmanhaemin Rd Soi 9, Chiang Mai",
    transport: "Vol interne BKK → CNX (1h15)",
    highlights: ["Vieille ville & temples", "Cours de cuisine thaïe", "Doi Suthep le matin"],
  },
  {
    id: "south",
    city: "Îles du Sud",
    dates: "Jour 10 – 15",
    nights: "5 nuits",
    weather: "31°C · Plage",
    hotel: "Bungalow Bamboo Bay",
    address: "Ao Nang / Railay, Krabi",
    transport: "Vol CNX → KBV + bateau longue queue",
    highlights: ["Snorkeling eaux turquoise", "Plage de Railay", "Coucher de soleil kayak"],
  },
];

const DOCS = [
  { title: "Itinéraire électronique (EN)", type: "PDF · Billets" },
  { title: "Itinéraire électronique (FR/EN)", type: "PDF · Vol" },
  { title: "Reçu électronique", type: "PDF · Paiement" },
];

export default function VoyagePreviewPage() {
  const [active, setActive] = useState<VoyageConceptId>("magazine");
  const current = VOYAGE_CONCEPTS.find((c) => c.id === active) ?? VOYAGE_CONCEPTS[0];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col">
      {/* Top Switcher */}
      <header className="sticky top-0 z-50 bg-[#0B0C10]/95 backdrop-blur-md border-b border-white/10 px-4 md:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Retour à l&apos;app</span>
              </Link>
              <Link
                href="/design-preview"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 transition-colors shrink-0"
              >
                <Palette className="h-3.5 w-3.5 text-[#f7b5d5]" />
                <span>Aperçu Dashboard</span>
              </Link>
              <div>
                <h1 className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                  <Plane className="h-4 w-4 text-[#f7da64]" />
                  4 Propositions UX &amp; UI — Page Voyage (Thaïlande 2026)
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {VOYAGE_CONCEPTS.map((c) => {
                const isActive = c.id === active;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActive(c.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? "bg-[#f7da64] text-[#121316] shadow-lg"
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

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
            <p className="text-slate-200 font-semibold">{current.subtitle}</p>
            <div className="flex flex-wrap gap-2">
              {current.uxHighlights.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-300"
                >
                  <Check className="h-3 w-3 text-[#f7b5d5]" />
                  {h}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Canvas */}
      <div className="flex-1 p-3 md:p-6 flex items-stretch justify-center">
        <div className="w-full max-w-[1320px]">
          {active === "magazine" && <MagazineVoyage />}
          {active === "wallet-pass" && <WalletPassVoyage />}
          {active === "split-map" && <SplitMapVoyage />}
          {active === "alfred-bento" && <AlfredBentoVoyage />}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   01. CARNET MAGAZINE
   ============================================================================ */
function MagazineVoyage() {
  const [eur, setEur] = useState("50");
  const thb = Math.round((Number(eur) || 0) * 37.5);

  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-[#FAF7F2] text-stone-900 border border-stone-200 shadow-2xl">
      {/* Hero Banner */}
      <div className="relative h-64 md:h-72 w-full overflow-hidden">
        <img
          src="/voyage-thailande/images/thailand-hero.jpg"
          alt="Thaïlande 2026"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-col md:flex-row md:items-end justify-between gap-4 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold mb-2">
              <Compass className="h-3.5 w-3.5" /> Carnet de voyage · 15 jours
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Thaïlande 2026
            </h2>
            <p className="text-xs text-white/85 mt-1">
              Bangkok · Chiang Mai · Îles du Sud — Tout est prêt pour partir sereine.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-4 py-2 rounded-full bg-[#f7da64] text-[#121316] text-xs font-extrabold">
              J-18 avant départ
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Timeline */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold">L&apos;itinéraire étape par étape</h3>
            <span className="text-xs text-stone-500">3 étapes · 13 nuits</span>
          </div>

          <div className="space-y-4">
            {STOPS.map((stop, idx) => (
              <div
                key={stop.id}
                className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-xs flex flex-col sm:flex-row gap-4"
              >
                <div className="sm:w-32 shrink-0">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                    Étape 0{idx + 1}
                  </span>
                  <p className="text-sm font-extrabold mt-1.5">{stop.dates}</p>
                  <p className="text-xs text-stone-500">{stop.nights}</p>
                </div>

                <div className="flex-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="text-lg font-extrabold">{stop.city}</h4>
                    <span className="text-xs font-semibold text-stone-600 flex items-center gap-1">
                      <Sun className="h-3.5 w-3.5 text-amber-500" /> {stop.weather}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 flex items-center gap-1.5">
                    <Plane className="h-3.5 w-3.5 text-stone-400" /> {stop.transport}
                  </p>
                  <p className="text-xs text-stone-600 flex items-center gap-1.5">
                    <BedDouble className="h-3.5 w-3.5 text-stone-400" /> {stop.hotel}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {stop.highlights.map((h) => (
                      <span
                        key={h}
                        className="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-stone-200 text-[11px] font-medium text-stone-700"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Pochette Documents + THB */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-3xl border border-stone-200/90 p-5 space-y-3 shadow-xs">
            <h4 className="text-sm font-extrabold flex items-center gap-2">
              <FileText className="h-4 w-4 text-rose-500" /> Pochette Documents
            </h4>
            <div className="space-y-2">
              {DOCS.map((d) => (
                <div
                  key={d.title}
                  className="p-3 rounded-2xl bg-[#FAF7F2] border border-stone-200/80 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{d.title}</p>
                    <p className="text-[10px] text-stone-500">{d.type}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-stone-900 text-white text-[10px] font-bold shrink-0">
                    Ouvrir
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#121316] text-white rounded-3xl p-5 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#f7da64]">
              Convertisseur rapide EUR → THB
            </h4>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={eur}
                onChange={(e) => setEur(e.target.value)}
                className="w-24 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-sm font-bold text-white focus:outline-none"
              />
              <span className="text-xs text-slate-400">€ ≈</span>
              <span className="text-xl font-extrabold text-[#f7da64]">
                {thb.toLocaleString("fr-FR")} ฿
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   02. PASS & AÉROPORT (Apple Wallet / Mobile-first)
   ============================================================================ */
function WalletPassVoyage() {
  const [tab, setTab] = useState<"pass" | "itineraire" | "docs" | "valise">("pass");
  const [copied, setCopied] = useState(false);

  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-[#F2F4F8] text-slate-900 border border-slate-200 shadow-2xl p-5 md:p-8 space-y-6">
      {/* Top Wallet Hero Boarding Pass */}
      <div className="bg-[#121316] text-white rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#f7da64] text-[#121316] text-[10px] font-extrabold uppercase">
                Prochain vol · À l&apos;heure
              </span>
              <span className="text-xs text-slate-400">Réf. THA-2026-ALVA</span>
            </div>

            <div className="flex items-center gap-5">
              <div>
                <p className="text-3xl font-extrabold tracking-tight">LYS</p>
                <p className="text-[11px] text-slate-400">Lyon · Terminal 1</p>
              </div>
              <div className="flex items-center gap-2 text-[#f7b5d5]">
                <span className="h-px w-10 bg-slate-700" />
                <Plane className="h-5 w-5" />
                <span className="h-px w-10 bg-slate-700" />
              </div>
              <div>
                <p className="text-3xl font-extrabold tracking-tight">BKK</p>
                <p className="text-[11px] text-slate-400">Bangkok · Suvarnabhumi</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4">
            <QrCode className="h-12 w-12 text-[#f7da64] shrink-0" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-white">Billet électronique prêt</p>
              <p className="text-slate-400">Passeport · Assurance · Reçu PDF</p>
              <button
                type="button"
                className="mt-1 px-3 py-1 rounded-full bg-white text-[#121316] text-[11px] font-extrabold"
              >
                Afficher le PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1-Tap Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: "pass", label: "À portée de main", icon: Sparkles },
          { id: "itineraire", label: "Itinéraire (3)", icon: Calendar },
          { id: "docs", label: "Billets & PDF (3)", icon: FileText },
          { id: "valise", label: "Valise (7/12)", icon: Luggage },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "pass" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 space-y-3">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
              Hôtel Jour 1 – 4
            </span>
            <p className="text-base font-extrabold">Ari Boutique Hotel</p>
            <p className="text-xs text-slate-500">Soi Ari 4, Phaya Thai, Bangkok</p>
            <button
              type="button"
              onClick={() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "Adresse copiée !" : "Copier l'adresse pour Grab"}</span>
            </button>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 space-y-3">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">
              Budget &amp; Paiement
            </span>
            <p className="text-base font-extrabold">100 € ≈ 3 750 THB</p>
            <p className="text-xs text-slate-500">Carte sans frais · Cash aéroport</p>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 pt-1">
              <CreditCard className="h-4 w-4 text-emerald-600" /> Revolut / Wise activée
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 space-y-3">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
              Papiers &amp; Urgence
            </span>
            <p className="text-base font-extrabold">TDAC / Assurance / Passeport</p>
            <p className="text-xs text-slate-500">Validité &gt; 6 mois vérifiée</p>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Dossier complet hors-ligne
            </span>
          </div>
        </div>
      )}

      {tab === "itineraire" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STOPS.map((s) => (
            <div key={s.id} className="bg-white rounded-3xl p-5 border border-slate-200 space-y-2">
              <span className="text-[11px] font-bold text-indigo-600">{s.dates}</span>
              <h4 className="text-lg font-extrabold">{s.city}</h4>
              <p className="text-xs text-slate-500">{s.hotel}</p>
              <p className="text-xs text-slate-600 pt-1">{s.transport}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "docs" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DOCS.map((d) => (
            <div key={d.title} className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
              <FileText className="h-6 w-6 text-rose-500" />
              <p className="text-sm font-extrabold">{d.title}</p>
              <p className="text-xs text-slate-500">{d.type}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "valise" && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 text-xs space-y-2">
          <p className="font-extrabold text-sm">Aperçu rapide valise (sync Dressing)</p>
          <p className="text-slate-600">• 3x T-shirts lin respirants • Chapeau + crème SPF50 • Adaptateur universel</p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   03. CARTE & ÉTAPES (Split View)
   ============================================================================ */
function SplitMapVoyage() {
  const [selectedId, setSelectedId] = useState("bkk");
  const stop = STOPS.find((s) => s.id === selectedId) ?? STOPS[0];

  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-[#F5F3EC] text-slate-900 border border-[#E2DDD0] shadow-2xl grid grid-cols-1 lg:grid-cols-12 min-h-[700px]">
      {/* Left: Visual Route Map */}
      <div className="lg:col-span-5 bg-[#1B2A24] text-white p-6 md:p-8 flex flex-col justify-between">
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#a8bf6f]">
            Parcours Thaïlande · 15 jours
          </span>
          <h2 className="text-2xl font-extrabold">Choisis une étape</h2>
          <p className="text-xs text-slate-300">
            Clique sur une ville pour afficher son hôtel, ses adresses et ses activités.
          </p>
        </div>

        {/* Interactive Route Nodes */}
        <div className="my-8 space-y-4 relative pl-6 border-l-2 border-dashed border-white/20">
          {STOPS.map((s, idx) => {
            const isSel = s.id === selectedId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full text-left p-4 rounded-2xl transition-all relative ${
                  isSel
                    ? "bg-[#a8bf6f] text-[#121316] shadow-lg"
                    : "bg-white/5 hover:bg-white/10 text-white border border-white/10"
                }`}
              >
                <span
                  className={`absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-[#1B2A24] ${
                    isSel ? "bg-[#f7da64]" : "bg-slate-400"
                  }`}
                />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">
                    0{idx + 1}. {s.city}
                  </span>
                  <span className="text-[11px] font-bold opacity-80">{s.dates}</span>
                </div>
                <p className={`text-xs mt-1 ${isSel ? "text-[#121316]/80" : "text-slate-400"}`}>
                  {s.nights} · {s.hotel}
                </p>
              </button>
            );
          })}
        </div>

        <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs flex items-center justify-between">
          <span className="text-slate-300">Documents officiels</span>
          <span className="font-bold text-[#f7da64]">3 PDF prêts</span>
        </div>
      </div>

      {/* Right: Selected Stop Details */}
      <div className="lg:col-span-7 p-6 md:p-8 space-y-6">
        <div className="relative h-44 rounded-3xl overflow-hidden">
          <img
            src="/voyage-thailande/images/thailand-hero.jpg"
            alt={stop.city}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#f7da64]">
                {stop.dates} · {stop.nights}
              </span>
              <h3 className="text-2xl font-extrabold">{stop.city}</h3>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold">
              {stop.weather}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-[#E2DDD0] space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" /> Hébergement
            </span>
            <p className="text-sm font-extrabold">{stop.hotel}</p>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {stop.address}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E2DDD0] space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1">
              <Train className="h-3.5 w-3.5" /> Trajet d&apos;arrivée
            </span>
            <p className="text-sm font-extrabold">{stop.transport}</p>
            <p className="text-xs text-emerald-700 font-semibold">Confirmé</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2DDD0] space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Utensils className="h-3.5 w-3.5 text-amber-500" /> Envies &amp; Spots à {stop.city}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {stop.highlights.map((h) => (
              <div
                key={h}
                className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E2DDD0] text-xs font-bold text-slate-800"
              >
                {h}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   04. BENTO ALFRED UNIFIÉ (Exit l'iframe, 100% natif Alfred)
   ============================================================================ */
function AlfredBentoVoyage() {
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    "Passeport valide > 6 mois": true,
    "Billets d'avion téléchargés": true,
  });

  return (
    <div className="rounded-[2.2rem] overflow-hidden bg-[#FAF8F2] text-[#121316] border border-[#E7E2D4] shadow-2xl p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7b5d5] text-[#121316] text-[11px] font-extrabold">
            <Plane className="h-3.5 w-3.5" /> Voyage Thaïlande 2026
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-2">
            Carnet de voyage unifié
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-4 py-2 rounded-full bg-[#121316] text-white text-xs font-bold">
            15 jours · 3 étapes
          </span>
        </div>
      </div>

      {/* 4 Signature Pastel Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#f7da64] rounded-[1.75rem] p-5 space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider">PROCHAIN VOL</span>
          <p className="text-lg font-extrabold">Lyon → Bangkok</p>
          <p className="text-xs text-slate-800">Itinéraire PDF prêt</p>
        </div>
        <div className="bg-[#f7b5d5] rounded-[1.75rem] p-5 space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider">HÉBERGEMENTS</span>
          <p className="text-lg font-extrabold">3 hôtels réservés</p>
          <p className="text-xs text-slate-800">Bangkok · Chiang Mai · Krabi</p>
        </div>
        <div className="bg-[#a8bf6f] rounded-[1.75rem] p-5 space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider">VALISE</span>
          <p className="text-lg font-extrabold">7 / 12 prêts</p>
          <p className="text-xs text-slate-800">Synchronisée avec Dressing</p>
        </div>
        <div className="bg-[#99b7e3] rounded-[1.75rem] p-5 space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider">DOCUMENTS</span>
          <p className="text-lg font-extrabold">3 PDF hors-ligne</p>
          <p className="text-xs text-slate-800">Billets &amp; reçu électronique</p>
        </div>
      </div>

      {/* Bottom Split: Checklist + Étapes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-[1.75rem] border border-[#E7E2D4] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">Checklist avant départ (TDAH)</h3>
          <div className="space-y-2">
            {[
              "Passeport valide > 6 mois",
              "Billets d'avion téléchargés",
              "Carte bancaire sans frais activée",
              "Adaptateur prise + Powerbank",
            ].map((item) => {
              const done = Boolean(checklist[item]);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setChecklist((p) => ({ ...p, [item]: !p[item] }))}
                  className="w-full text-left p-3 rounded-2xl bg-[#FAF8F2] border border-[#E7E2D4] flex items-center gap-3 text-xs font-bold"
                >
                  <span
                    className={`h-5 w-5 rounded-full flex items-center justify-center border shrink-0 ${
                      done ? "bg-[#121316] border-[#121316] text-white" : "border-slate-300"
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>
                  <span className={done ? "line-through text-slate-400" : ""}>{item}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-[1.75rem] border border-[#E7E2D4] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">Étapes du séjour</h3>
          <div className="space-y-2.5">
            {STOPS.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-2xl bg-[#FAF8F2] border border-[#E7E2D4] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold">
                    {s.city} <span className="text-xs font-normal text-slate-500">· {s.nights}</span>
                  </p>
                  <p className="text-xs text-slate-600">{s.hotel}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-white border border-[#E7E2D4] text-xs font-bold">
                  {s.dates}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
