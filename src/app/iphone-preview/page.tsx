"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  RotateCw,
  Smartphone,
  Wifi,
  BatteryFull,
  Signal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

const QUICK_PAGES = [
  { label: "Dashboard", path: "/" },
  { label: "Secrétariat", path: "/?module=emails" },
  { label: "Litiges", path: "/?module=litiges" },
  { label: "Voyage", path: "/?module=voyage" },
  { label: "Projets", path: "/?module=projets" },
  { label: "Santé", path: "/?module=sante" },
  { label: "TDAH & TAG", path: "/?module=tdah_tag" },
  { label: "Food", path: "/?module=courses" },
  { label: "Dressing", path: "/?module=dressing" },
  { label: "Historique", path: "/?module=historique" },
];

export default function IphonePreviewPage() {
  const [iframeSrc, setIframeSrc] = useState("/");
  const [reloadKey, setReloadKey] = useState(0);
  const [scale, setScale] = useState<0.85 | 1>(0.85);
  const [landscape, setLandscape] = useState(false);

  // iPhone 17 Pro CSS logical viewport: 402 x 874 px (6.3" Super Retina XDR)
  const screenWidth = landscape ? 874 : 402;
  const screenHeight = landscape ? 402 : 874;

  return (
    <div className="min-h-screen bg-[#0D0F14] text-white flex flex-col">
      {/* Top Controls Bar */}
      <header className="sticky top-0 z-50 bg-[#0D0F14]/95 backdrop-blur-md border-b border-white/10 px-4 md:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Retour à l&apos;app</span>
              </Link>
              <div>
                <h1 className="text-sm font-extrabold flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[#f7b5d5]" />
                  Aperçu iPhone 17 Pro ({screenWidth} × {screenHeight} px)
                </h1>
                <p className="text-[11px] text-slate-400">
                  Testez en direct le menu rétractable, le header fixe et le bouton Retour.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScale((s) => (s === 0.85 ? 1 : 0.85))}
                className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold flex items-center gap-1.5"
                title="Ajuster le zoom"
              >
                {scale === 1 ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" />
                    <span>85%</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>100%</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setLandscape((l) => !l)}
                className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold"
              >
                {landscape ? "Portrait" : "Paysage"}
              </button>

              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="px-3 py-1.5 rounded-full bg-[#0088ff] text-white text-xs font-semibold flex items-center gap-1.5 hover:opacity-90"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Recharger</span>
              </button>
            </div>
          </div>

          {/* Quick Module Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_PAGES.map((p) => {
              const active = iframeSrc === p.path;
              return (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => {
                    setIframeSrc(p.path);
                    setReloadKey((k) => k + 1);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-colors ${
                    active
                      ? "bg-[#0088ff] text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* iPhone 17 Pro Titanium Bezel */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8 overflow-auto">
        <div
          className="origin-top transition-transform duration-200"
          style={{ transform: `scale(${scale})` }}
        >
          <div
            className="relative rounded-[3.4rem] p-[12px] shadow-[0_30px_90px_rgba(0,0,0,0.75)] border-[3px] border-[#3a3d45]"
            style={{
              background:
                "linear-gradient(145deg, #2b2d33 0%, #17181c 45%, #2b2d33 100%)",
            }}
          >
            {/* Side Hardware Buttons */}
            <div className="hidden sm:block absolute -left-[6px] top-28 w-[3px] h-10 bg-[#484b54] rounded-l" />
            <div className="hidden sm:block absolute -left-[6px] top-44 w-[3px] h-14 bg-[#484b54] rounded-l" />
            <div className="hidden sm:block absolute -left-[6px] top-62 w-[3px] h-14 bg-[#484b54] rounded-l" />
            <div className="hidden sm:block absolute -right-[6px] top-40 w-[3px] h-20 bg-[#484b54] rounded-r" />

            {/* Screen Container */}
            <div
              className="relative bg-[#eef2f8] rounded-[2.7rem] overflow-hidden flex flex-col"
              style={{
                width: `${screenWidth}px`,
                height: `${screenHeight}px`,
              }}
            >
              {/* iOS Status Bar + Dynamic Island */}
              {!landscape && (
                <div className="h-11 bg-[#eef2f8]/80 backdrop-blur-xl text-black px-7 flex items-center justify-between shrink-0 relative select-none border-b border-black/5">
                  <span className="text-[13px] font-semibold tracking-tight">9:41</span>

                  {/* Dynamic Island */}
                  <div className="w-[116px] h-[30px] bg-black rounded-full flex items-center justify-end pr-3 shadow-inner">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1a1f2e] ring-1 ring-white/10" />
                  </div>

                  <div className="flex items-center gap-1.5 text-black">
                    <Signal className="h-3.5 w-3.5" />
                    <Wifi className="h-3.5 w-3.5" />
                    <BatteryFull className="h-4 w-4" />
                  </div>
                </div>
              )}

              {/* Real App Iframe */}
              <iframe
                key={`${iframeSrc}-${reloadKey}`}
                src={iframeSrc}
                title="Aperçu iPhone 17 Pro — Alfred"
                className="w-full flex-1 border-0 bg-[#eef2f8]"
              />

              {/* iOS Home Indicator */}
              <div className="h-5 bg-[#eef2f8]/80 flex items-center justify-center shrink-0">
                <div className="w-32 h-1 rounded-full bg-black/25" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
