"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Footprints,
  Hand,
  Heart,
  Home,
  Moon,
  RefreshCw,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { PBA_CIRCUITS, PBA_ROUTINE_NUMBERS } from "@/lib/techniquesData";
import { PbaPointDiagram } from "@/components/PbaPointDiagram";

export default function MobilePreviewPage() {
  const [stepA, setStepA] = useState(0);
  const [checkedB, setCheckedB] = useState<number[]>([1]);
  const [circuitB, setCircuitB] = useState(10);
  const [cardC, setCardC] = useState<"sommeil" | "pas" | "activites">("sommeil");

  const routineCircuits = PBA_CIRCUITS.filter((c) => PBA_ROUTINE_NUMBERS.includes(c.number));
  const circuit10 = PBA_CIRCUITS.find((c) => c.number === 10) ?? PBA_CIRCUITS[0];
  const activeCircuitB = PBA_CIRCUITS.find((c) => c.number === circuitB) ?? circuit10;
  const activePtA = circuit10.points[stepA] ?? circuit10.points[0];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 py-8 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* En-tête */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
              <Smartphone className="h-4 w-4" />
              <span>Propositions d&apos;ergonomie mobile (iPhone · 390px)</span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              3 concepts interactifs pour utiliser l&apos;app à une main sur téléphone
            </h1>
            <p className="text-xs text-slate-500">
              Cliquez dans chaque iPhone ci-dessous pour tester la navigation, puis dites-moi celle que vous préférez (ou ce qu&apos;on combine).
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shrink-0 self-start"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour à l&apos;app</span>
          </Link>
        </div>

        {/* Grille des 3 maquettes iPhone */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start justify-items-center">
          {/* PROPOSITION A : Guidé 1 main + Barre Basse */}
          <div className="w-full max-w-[360px] space-y-3">
            <div className="px-2 space-y-1">
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                Proposition A · Recommandée
              </span>
              <h2 className="text-base font-extrabold text-slate-900">
                Mode Guidé 1 main + Barre Basse
              </h2>
              <p className="text-xs text-slate-600">
                Un point à la fois en plein écran avec gros bouton sous le pouce + menu fixe en bas (comme une vraie app iOS).
              </p>
            </div>

            <div className="rounded-[2.8rem] border-[10px] border-slate-900 bg-[#f7f7f9] shadow-2xl overflow-hidden flex flex-col h-[640px]">
              {/* Encoche iPhone */}
              <div className="bg-white pt-2 pb-2 px-5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-900">Santé · PBA</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                  ★ Routine
                </span>
              </div>

              {/* Sélecteur compact en haut */}
              <div className="p-3 bg-white border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold text-indigo-600">
                    Circuit 10
                  </span>
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {circuit10.title}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-indigo-600 px-2.5 py-1 rounded-xl bg-indigo-50 shrink-0">
                  Changer ▾
                </span>
              </div>

              {/* Carte point plein écran */}
              <div className="flex-1 p-4 flex flex-col justify-between">
                <div className="flex items-center gap-1.5">
                  {circuit10.points.map((p, i) => (
                    <div
                      key={p.step}
                      className={`h-1.5 flex-1 rounded-full ${
                        i < stepA
                          ? "bg-emerald-500"
                          : i === stepA
                            ? "bg-indigo-600"
                            : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>

                <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-center">
                  <div className="flex justify-center">
                    <PbaPointDiagram
                      title={activePtA.title}
                      side={activePtA.side}
                      detail={activePtA.detail}
                      size="lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-xs font-mono font-extrabold text-indigo-600">
                        Point {activePtA.step}/5
                      </span>
                      {activePtA.side && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-sky-100 text-sky-800">
                          {activePtA.side}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">{activePtA.title}</h3>
                    {activePtA.detail && (
                      <p className="text-[11px] text-slate-600">{activePtA.detail}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStepA((s) => (s + 1) % 5)}
                  className="w-full py-3.5 rounded-2xl bg-slate-900 text-white text-xs font-extrabold shadow-md active:scale-98 transition-transform"
                >
                  {stepA < 4 ? `Point suivant (${stepA + 2}/5) →` : "Terminer le circuit ✓"}
                </button>
              </div>

              {/* Bottom Tab Bar iOS */}
              <div className="bg-white border-t border-slate-200 px-3 py-2 grid grid-cols-4 text-[10px] font-bold text-slate-400">
                <div className="flex flex-col items-center gap-0.5">
                  <Home className="h-4 w-4" />
                  <span>Accueil</span>
                </div>
                <div className="flex flex-col items-center gap-0.5 text-rose-600">
                  <Heart className="h-4 w-4" />
                  <span>Santé</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Hand className="h-4 w-4" />
                  <span>PBA</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Sparkles className="h-4 w-4" />
                  <span>Coach</span>
                </div>
              </div>
            </div>
          </div>

          {/* PROPOSITION B : Pilules horizontales + Grille 2 colonnes */}
          <div className="w-full max-w-[360px] space-y-3">
            <div className="px-2 space-y-1">
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Proposition B · Vue Rapide
              </span>
              <h2 className="text-base font-extrabold text-slate-900">
                Pilules scrollables + Grille 2 colonnes
              </h2>
              <p className="text-xs text-slate-600">
                Supprime la longue liste verticale : les circuits se choisissent en 1 tap en haut, et on voit 4 points sur 5 sans scroller.
              </p>
            </div>

            <div className="rounded-[2.8rem] border-[10px] border-slate-900 bg-[#f7f7f9] shadow-2xl overflow-hidden flex flex-col h-[640px]">
              <div className="bg-white pt-3 pb-2.5 px-4 border-b border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">PBA · ★ Routine</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {checkedB.length}/5 faits
                  </span>
                </div>
                {/* Pilules horizontales */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {routineCircuits.map((c) => (
                    <button
                      key={c.number}
                      type="button"
                      onClick={() => {
                        setCircuitB(c.number);
                        setCheckedB([]);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border ${
                        circuitB === c.number
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      #{c.number} {c.title.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
                <p className="text-xs font-extrabold text-slate-900 px-1">
                  {activeCircuitB.number}. {activeCircuitB.title}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {activeCircuitB.points.map((pt) => {
                    const done = checkedB.includes(pt.step);
                    return (
                      <div
                        key={pt.step}
                        onClick={() =>
                          setCheckedB((prev) =>
                            prev.includes(pt.step)
                              ? prev.filter((x) => x !== pt.step)
                              : [...prev, pt.step]
                          )
                        }
                        className={`p-2 rounded-2xl border cursor-pointer space-y-1.5 ${
                          done
                            ? "bg-emerald-50 border-emerald-200"
                            : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="relative">
                          <PbaPointDiagram
                            title={pt.title}
                            side={pt.side}
                            detail={pt.detail}
                            size="card"
                          />
                          <span
                            className={`absolute top-1.5 left-1.5 h-5 w-5 rounded-md text-[10px] font-extrabold flex items-center justify-center ${
                              done
                                ? "bg-emerald-600 text-white"
                                : "bg-white/95 text-slate-900 border border-slate-200"
                            }`}
                          >
                            {done ? <Check className="h-3 w-3" /> : pt.step}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-900 leading-tight truncate">
                          {pt.title}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* PROPOSITION C : Dashboard Santé Mobile (Carousel + Action directe) */}
          <div className="w-full max-w-[360px] space-y-3">
            <div className="px-2 space-y-1">
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                Proposition C · Santé Express
              </span>
              <h2 className="text-base font-extrabold text-slate-900">
                Cartes Withings en onglets + Accès rapide
              </h2>
              <p className="text-xs text-slate-600">
                Sur mobile, au lieu d&apos;empiler 3 grandes cartes Withings, on bascule d&apos;un tap entre Sommeil, Pas et Activités.
              </p>
            </div>

            <div className="rounded-[2.8rem] border-[10px] border-slate-900 bg-[#f7f7f9] shadow-2xl overflow-hidden flex flex-col h-[640px]">
              <div className="bg-white p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-sm font-extrabold text-slate-900 block">Santé</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    Sync Withings il y a 4 min.
                  </span>
                </div>
                <button
                  type="button"
                  className="p-2.5 rounded-2xl bg-sky-600 text-white shadow-xs"
                  title="Synchroniser"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3.5 space-y-3 flex-1 overflow-y-auto">
                {/* Switcher 3 pilules */}
                <div className="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-2xl text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setCardC("sommeil")}
                    className={`py-2 rounded-xl flex items-center justify-center gap-1 ${
                      cardC === "sommeil" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Sommeil</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardC("pas")}
                    className={`py-2 rounded-xl flex items-center justify-center gap-1 ${
                      cardC === "pas" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5 text-sky-600" />
                    <span>Pas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardC("activites")}
                    className={`py-2 rounded-xl flex items-center justify-center gap-1 ${
                      cardC === "activites"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Activités</span>
                  </button>
                </div>

                {/* Carte active */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
                  {cardC === "sommeil" && (
                    <>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-3xl font-extrabold font-mono text-slate-900">7h 32</p>
                          <p className="text-xs text-slate-500">Efficacité 88%</p>
                        </div>
                        <div className="h-14 w-14 rounded-full border-4 border-emerald-500 bg-emerald-50 flex items-center justify-center font-mono font-extrabold text-emerald-700">
                          86
                        </div>
                      </div>
                      <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                        <div className="w-1/4 bg-indigo-700" />
                        <div className="w-1/4 bg-sky-500" />
                        <div className="w-2/5 bg-indigo-300" />
                        <div className="w-[10%] bg-amber-400" />
                      </div>
                    </>
                  )}
                  {cardC === "pas" && (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-3xl font-extrabold font-mono text-slate-900">6 420</p>
                        <p className="text-xs text-slate-500">4.6 km · 245 kcal</p>
                      </div>
                      <div className="h-16 w-16 rounded-full border-4 border-indigo-400 flex items-center justify-center font-mono font-extrabold text-sm">
                        64%
                      </div>
                    </div>
                  )}
                  {cardC === "activites" && (
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <p className="font-bold">Aucune activité aujourd&apos;hui</p>
                      <p className="text-[11px] mt-0.5">
                        Et si vous alliez marcher 15–20 min ? 🚶‍♂️
                      </p>
                    </div>
                  )}
                </div>

                {/* Accès rapide PBA / EFT */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-2">
                  <span className="text-[11px] font-extrabold text-slate-700 uppercase block">
                    Accès rapide PBA
                  </span>
                  {routineCircuits.slice(0, 3).map((c) => (
                    <div
                      key={c.number}
                      className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-slate-900 truncate">
                        #{c.number} {c.title}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
