"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Smartphone } from "lucide-react";

export default function MobilePreviewPage() {
  const [targetPath, setTargetPath] = useState("/?module=sante");

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 py-8 px-4 sm:px-8 flex flex-col items-center gap-6">
      <div className="w-full max-w-3xl bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Smartphone className="h-4 w-4" />
            <span>Aperçu Live · iPhone 17 Pro (402 × 874 px)</span>
          </div>
          <p className="text-xs text-slate-500">
            Version mobile réelle de votre application, interactive (swipe, barre basse, PBA & Withings).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {[
            { label: "Santé", path: "/?module=sante" },
            { label: "Accueil", path: "/" },
            { label: "Projets", path: "/?module=projets" },
            { label: "Emails", path: "/?module=emails" },
          ].map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => setTargetPath(item.path)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                targetPath === item.path
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quitter</span>
          </Link>
        </div>
      </div>

      {/* Cadre iPhone 17 Pro (402 × 874 viewport exact) */}
      <div className="rounded-[3.2rem] border-[12px] border-slate-900 bg-slate-900 shadow-2xl overflow-hidden relative">
        {/* Dynamic Island */}
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-6 bg-slate-900 rounded-full z-20 pointer-events-none" />
        <iframe
          key={targetPath}
          src={targetPath}
          title="Aperçu iPhone 17 Pro"
          style={{ width: 402, height: 874 }}
          className="bg-white rounded-[2.4rem] border-0 block"
        />
      </div>
    </div>
  );
}
