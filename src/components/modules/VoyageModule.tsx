"use client";

import React, { useState } from "react";
import {
  BedDouble,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Luggage,
  MapPin,
  Plane,
  ShieldCheck,
  Sun,
  Train,
  Utensils,
} from "lucide-react";
import type { PackingItem } from "@/types";

interface VoyageStop {
  id: string;
  city: string;
  dates: string;
  nights: string;
  weather: string;
  hotel: string;
  hotelMeta?: string;
  address: string;
  thaiName?: string;
  transport: string;
  transportMeta: string;
  statusLabel: string;
  highlights: string[];
  tips: string[];
}

const VOYAGE_STOPS: VoyageStop[] = [
  {
    id: "bkk",
    city: "Bangkok",
    dates: "9 – 13 déc. 2026",
    nights: "4 nuits",
    weather: "32°C · Ensoleillé",
    hotel: "Happy Station Bangkok",
    hotelMeta: "Agoda #728618583 · Confirmée et payée (caution 500 THB)",
    address: "477/9-10 Rama IV Rd, Rongmuang, Pathumwan, Bangkok (MRT Hua Lamphong)",
    thaiName: "แฮปปี้ สเตชั่น กรุงเทพ",
    transport: "Vols Etihad EY036 (CDG T1 → AUH) + EY404 (→ BKK)",
    transportMeta: "PNR X4V6BS · Départ 8 déc. 14h45 → Arrivée 9 déc. 11h50 · Cabine 7 kg / Soute 25 kg",
    statusLabel: "Confirmé",
    highlights: [
      "Wat Arun au coucher du soleil",
      "Quartier Ari & cafés",
      "MRT Hua Lamphong à proximité",
    ],
    tips: [
      "Check-in dès 14h00 (check-out le 13 déc. avant 12h00).",
      "Préparer passeport + QR code TDAC pour l'immigration.",
    ],
  },
  {
    id: "cnx",
    city: "Chiang Mai & Nord",
    dates: "Décembre 2026",
    nights: "Étape Nord",
    weather: "14–26°C · Doux & frais le soir",
    hotel: "À confirmer selon étape",
    hotelMeta: "Quartier Nimman ou Vieille Ville recommandés",
    address: "Nimmanhaemin Rd / Old City, Mueang Chiang Mai 50200",
    transport: "Train de nuit SRT D-Ticket ou Bus VIP Nakhonchai Air / Vol BKK → CNX",
    transportMeta: "Train ou bus VIP (~15–23 €) avec valise 25 kg incluse sans surcoût",
    statusLabel: "Planifié",
    highlights: [
      "Vieille ville & temples",
      "Doi Suthep le matin",
      "Marchés de nuit & artisanat",
    ],
    tips: [
      "Prévoir un pull / polaire légère : soirées fraîches (12–16 °C) en décembre.",
      "Immigration Chiang Mai : 71 Moo 3, Sanambin Rd, Suthep (Lun–Ven 08h30–16h30).",
    ],
  },
  {
    id: "south",
    city: "Îles du Sud",
    dates: "Fin de séjour",
    nights: "Étape Plage",
    weather: "30°C · Soleil & mer",
    hotel: "Krabi / Phuket / Koh Samui / Koh Phangan",
    hotelMeta: "Selon météo et liaisons",
    address: "Ao Nang / Railay (Krabi) ou Koh Samui",
    transport: "Vol interne ou liaison bus + ferry",
    transportMeta: "Pensez à vérifier la franchise bagage 25 kg sur les vols domestiques",
    statusLabel: "Flexible",
    highlights: [
      "Snorkeling eaux turquoise",
      "Plages de Railay / îles",
      "Coucher de soleil & détente",
    ],
    tips: [
      "Crème solaire minérale SPF50 + répulsif + sac étanche pour les bateaux.",
    ],
  },
];

const VOYAGE_DOCS = [
  {
    title: "Itinéraire électronique (FR/EN)",
    subtitle: "Etihad EY036 / EY404 · PNR X4V6BS",
    href: "/voyage-thailande/documents/Itin%C3%A9raire%20%C3%A9lectronique%20(version%20anglaise%20incluse).pdf",
  },
  {
    title: "Reçu électronique",
    subtitle: "Justificatif de paiement billet",
    href: "/voyage-thailande/documents/Re%C3%A7u%20%C3%A9lectronique%20(version%20anglaise%20incluse).pdf",
  },
  {
    title: "Itinéraire électronique (EN)",
    subtitle: "Version anglaise pour immigration",
    href: "/voyage-thailande/documents/Itin%C3%A9raire%20%C3%A9lectronique%20(version%20en%20anglais%20uniquement).pdf",
  },
];

interface VoyageModuleProps {
  packingList: PackingItem[];
  onTogglePackingItem: (id: string) => void;
  onNavigateToDressing?: () => void;
}

export const VoyageModule: React.FC<VoyageModuleProps> = ({
  packingList,
  onTogglePackingItem,
  onNavigateToDressing,
}) => {
  const [selectedId, setSelectedId] = useState<string>(VOYAGE_STOPS[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [eurAmount, setEurAmount] = useState("50");
  const [showPacking, setShowPacking] = useState(false);

  const stop = VOYAGE_STOPS.find((s) => s.id === selectedId) ?? VOYAGE_STOPS[0];
  const thbAmount = Math.round((Number(eurAmount) || 0) * 37.5);
  const packedCount = packingList.filter((i) => i.checked).length;

  const handleCopy = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="rounded-[2.2rem] overflow-hidden bg-[#F5F3EC] text-slate-900 border border-[#E2DDD0] shadow-sm grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* Left: Visual Route Map */}
        <div className="lg:col-span-5 bg-[#1B2A24] text-white p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#a8bf6f]">
                <Compass className="h-3.5 w-3.5" />
                Parcours Thaïlande 2026
              </span>
              <button
                type="button"
                onClick={() => handleCopy("pnr", "X4V6BS")}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-mono font-bold text-[#f7da64] flex items-center gap-1 transition-colors"
                title="Copier le code PNR Etihad"
              >
                <Copy className="h-3 w-3" />
                {copiedKey === "pnr" ? "PNR copié !" : "PNR X4V6BS"}
              </button>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Carte &amp; Étapes
            </h1>
            <p className="text-xs text-slate-300">
              Sélectionne une étape pour accéder à ton hôtel, aux adresses Grab et aux infos de trajet.
            </p>
          </div>

          {/* Interactive Route Nodes */}
          <div className="my-2 space-y-4 relative pl-6 border-l-2 border-dashed border-white/20">
            {VOYAGE_STOPS.map((s, idx) => {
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold">
                      0{idx + 1}. {s.city}
                    </span>
                    <span className="text-[11px] font-bold opacity-85 shrink-0">{s.dates}</span>
                  </div>
                  <p
                    className={`text-xs mt-1 truncate ${
                      isSel ? "text-[#121316]/80 font-medium" : "text-slate-400"
                    }`}
                  >
                    {s.nights} · {s.hotel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Quick Tools: THB Converter + Legacy Guide link */}
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#f7da64] block">
                Convertisseur rapide EUR → THB
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={eurAmount}
                  onChange={(e) => setEurAmount(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white focus:outline-none"
                />
                <span className="text-xs text-slate-300">€ ≈</span>
                <span className="text-base font-extrabold text-[#f7da64]">
                  {thbAmount.toLocaleString("fr-FR")} ฿
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowPacking((v) => !v)}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Luggage className="h-3.5 w-3.5 text-[#f7b5d5]" />
                <span>
                  Valise ({packedCount}/{packingList.length})
                </span>
              </button>

              <a
                href="/voyage-thailande/index.html"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold flex items-center gap-1.5 transition-colors"
              >
                <span>Guide complet</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Right: Selected Stop Details */}
        <div className="lg:col-span-7 p-5 md:p-8 space-y-5">
          {/* Hero Card */}
          <div className="relative h-44 md:h-48 rounded-3xl overflow-hidden shadow-sm">
            <img
              src="/voyage-thailande/images/thailand-hero.jpg"
              alt={stop.city}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#f7da64]">
                  {stop.dates} · {stop.nights}
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold">{stop.city}</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto">
                <Sun className="h-3.5 w-3.5 text-[#f7da64]" />
                {stop.weather}
              </span>
            </div>
          </div>

          {/* Accommodation & Transport */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-[#E2DDD0] space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1">
                  <BedDouble className="h-3.5 w-3.5" /> Hébergement
                </span>
                <p className="text-sm font-extrabold text-slate-900">
                  {stop.hotel}
                  {stop.thaiName && (
                    <span className="block text-xs font-medium text-slate-500 mt-0.5">
                      {stop.thaiName}
                    </span>
                  )}
                </p>
                {stop.hotelMeta && (
                  <p className="text-[11px] text-emerald-700 font-semibold">{stop.hotelMeta}</p>
                )}
                <p className="text-xs text-slate-500 flex items-start gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{stop.address}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy("address", stop.thaiName ? `${stop.thaiName} - ${stop.address}` : stop.address)}
                className="mt-2 w-full py-2 rounded-xl bg-[#FAF8F2] hover:bg-[#EFECE3] border border-[#E2DDD0] text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedKey === "address" ? "Adresse copiée !" : "Copier l'adresse (Grab)"}</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E2DDD0] space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1">
                  {stop.id === "bkk" ? (
                    <Plane className="h-3.5 w-3.5" />
                  ) : (
                    <Train className="h-3.5 w-3.5" />
                  )}
                  Trajet &amp; Vol
                </span>
                <p className="text-sm font-extrabold text-slate-900">{stop.transport}</p>
                <p className="text-xs text-slate-600">{stop.transportMeta}</p>
              </div>

              <div className="pt-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {stop.statusLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Highlights & Tips */}
          <div className="bg-white rounded-2xl p-5 border border-[#E2DDD0] space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Utensils className="h-3.5 w-3.5 text-amber-500" /> Envies &amp; Repères à {stop.city}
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
            {stop.tips.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                {stop.tips.map((tip) => (
                  <p key={tip} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Documents PDF */}
          <div className="bg-white rounded-2xl p-5 border border-[#E2DDD0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-rose-500" /> Documents de voyage (PDF)
              </span>
              <span className="text-[11px] text-slate-400">Hors ligne</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {VOYAGE_DOCS.map((doc) => (
                <a
                  key={doc.title}
                  href={doc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-xl bg-[#FAF7F2] hover:bg-[#EFECE3] border border-[#E2DDD0] transition-colors flex flex-col justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{doc.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{doc.subtitle}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B2A24]">
                    Ouvrir PDF <ExternalLink className="h-3 w-3" />
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Optional Packing Quick Drawer */}
          {showPacking && (
            <div className="bg-white rounded-2xl p-5 border border-[#E2DDD0] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Luggage className="h-3.5 w-3.5 text-indigo-500" /> Ma Valise ({packedCount}/
                  {packingList.length})
                </span>
                {onNavigateToDressing && (
                  <button
                    type="button"
                    onClick={onNavigateToDressing}
                    className="text-xs font-bold text-slate-700 hover:underline"
                  >
                    Gérer dans Dressing →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {packingList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTogglePackingItem(item.id)}
                    className="text-left p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E2DDD0] flex items-center gap-2.5 text-xs"
                  >
                    <span
                      className={`h-4 w-4 rounded-full flex items-center justify-center border shrink-0 ${
                        item.checked
                          ? "bg-[#1B2A24] border-[#1B2A24] text-white"
                          : "border-slate-300"
                      }`}
                    >
                      {item.checked && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span className={item.checked ? "line-through text-slate-400 font-medium" : "font-bold text-slate-800"}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
