"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const VoyageApp = dynamic(() => import("@/components/voyage/VoyageApp"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-20 text-sm text-slate-500 gap-2">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>Chargement du module Voyage…</span>
    </div>
  ),
});

export const VoyageModule: React.FC = () => {
  return <VoyageApp />;
};
