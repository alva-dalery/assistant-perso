import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Backpack,
  BedDouble,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  Info,
  Luggage,
  MapPin,
  Phone,
  Plane,
  ShieldCheck,
  Umbrella,
  Wallet,
} from 'lucide-react';
import {
  CARD_COVERAGES,
  ENTRY_DOCUMENTS,
  FLIGHT_BOOKING,
  HOTEL_BOOKING,
  INSURANCE_OPTIONS,
  PASSENGER,
  TIMELINE,
  VISA_EXTENSION_INFO,
  type EntryDocument,
} from './data/tripData';
import ImmigrationMap from './components/ImmigrationMap';
import CustomStays from './components/CustomStays';
import PackingList from './components/PackingList';
import BudgetCalculator from './components/BudgetCalculator';
import LocalGuide from './components/LocalGuide';
import HeaderDailyBudget from './components/HeaderDailyBudget';
import { downloadTripCalendarIcs } from './utils/icsExport';

type TabId = 'documents' | 'flights' | 'hotel' | 'insurance' | 'visa' | 'packing' | 'budget' | 'timeline';

const STORAGE_CHECKS_KEY = 'thailande-2026-checks-v1';
const STORAGE_NOTES_KEY = 'thailande-2026-notes-v1';
const STORAGE_INSURANCE_KEY = 'thailande-2026-insurance-choice-v1';

const DEFAULT_CHECKS: Record<string, boolean> = {
  'hotel-proof': true,
};

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="no-print inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:border-[#0F4C45]/40 hover:text-[#0F4C45] active:scale-[0.98]"
      title={`Copier ${label ?? value}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-emerald-700">Copié</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label ?? 'Copier'}</span>
        </>
      )}
    </button>
  );
}

function getCategoryStyle(category: EntryDocument['category']) {
  switch (category) {
    case 'obligatoire':
      return {
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        border: 'border-l-4 border-l-[#0F4C45]',
      };
    case 'attention':
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        border: 'border-l-4 border-l-amber-500',
      };
    case 'recommande':
      return {
        badge: 'bg-stone-100 text-stone-700 border-stone-200',
        border: 'border-l-4 border-l-stone-300',
      };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('documents');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CHECKS_KEY);
      return saved ? { ...DEFAULT_CHECKS, ...JSON.parse(saved) } : DEFAULT_CHECKS;
    } catch {
      return DEFAULT_CHECKS;
    }
  });
  const [notes, setNotes] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_NOTES_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [selectedInsurance, setSelectedInsurance] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_INSURANCE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [eurAmount, setEurAmount] = useState<string>('100');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKS_KEY, JSON.stringify(checkedDocs));
    } catch {
      // ignore storage errors
    }
  }, [checkedDocs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, notes);
    } catch {
      // ignore storage errors
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSURANCE_KEY, selectedInsurance);
    } catch {
      // ignore storage errors
    }
  }, [selectedInsurance]);

  const countdown = useMemo(() => {
    const dep = new Date(PASSENGER.departureIso).getTime();
    const diff = dep - now.getTime();
    if (diff <= 0) return { label: 'Voyage en cours / parti !', days: 0, hours: 0 };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return { label: `J-${days} (${days}j ${hours}h)`, days, hours };
  }, [now]);

  const completedCount = ENTRY_DOCUMENTS.filter((d) => checkedDocs[d.id]).length;
  const progressPct = Math.round((completedCount / ENTRY_DOCUMENTS.length) * 100);

  const toggleDoc = (id: string) => {
    setCheckedDocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const thbEstimate = useMemo(() => {
    const val = parseFloat(eurAmount.replace(',', '.'));
    if (Number.isNaN(val) || val < 0) return '0';
    return Math.round(val * 36.5).toLocaleString('fr-FR');
  }, [eurAmount]);

  const tabs: { id: TabId; label: string; icon: typeof ShieldCheck; badge?: string }[] = [
    {
      id: 'documents',
      label: 'Entrée & Documents',
      icon: ShieldCheck,
      badge: `${completedCount}/${ENTRY_DOCUMENTS.length}`,
    },
    { id: 'flights', label: 'Vols Etihad', icon: Plane },
    { id: 'hotel', label: 'Hébergement', icon: BedDouble },
    { id: 'insurance', label: 'Assurance', icon: Umbrella },
    { id: 'visa', label: 'Visa & Extension', icon: FileCheck2 },
    { id: 'packing', label: 'Valise', icon: Backpack },
    { id: 'budget', label: 'Budget', icon: Wallet },
    { id: 'timeline', label: 'Chronologie & Infos', icon: CalendarClock },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
      {/* Hero Header */}
      <header
        className="relative overflow-hidden bg-[#0F4C45] bg-cover bg-center text-white shadow-md"
        style={{ backgroundImage: "url('/images/thailand-hero.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B3833]/85 via-[#0F4C45]/75 to-[#0B3833]/85" />
        <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="font-serif-display text-3xl font-bold tracking-tight sm:text-4xl">
              Thaïlande
            </h1>

            <div className="rounded-xl bg-amber-400/20 px-4 py-2 text-right ring-1 ring-amber-300/30 backdrop-blur-sm">
              <div className="text-[11px] uppercase tracking-wider text-amber-200">
                Compte à rebours départ
              </div>
              <div className="text-lg font-bold text-white">{countdown.label}</div>
            </div>
          </div>

          {/* Daily Budget Summary in Hero Header */}
          <HeaderDailyBudget />
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="no-print sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#0F4C45] text-white shadow-sm'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* TAB 1: DOCUMENTS & ENTREE */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            {/* Progress & Alert Banner */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm md:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-stone-900">
                      Préparation des documents d’entrée
                    </h2>
                    <p className="text-sm text-stone-500">
                      Cochez chaque élément au fur et à mesure (sauvegardé localement).
                    </p>
                  </div>
                  <span className="text-2xl font-bold text-[#0F4C45]">{progressPct}%</span>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-[#0F4C45] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-stone-500">
                  {completedCount} sur {ENTRY_DOCUMENTS.length} éléments validés
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <h3 className="text-sm font-semibold text-amber-950">
                      2 points d’attention majeurs
                    </h3>
                    <ul className="mt-1.5 space-y-1 text-xs text-amber-900/90">
                      <li>
                        • <strong>TDAC obligatoire</strong> à remplir dès le{' '}
                        <strong>6 déc. 2026</strong> (72h avant l’arrivée).
                      </li>
                      <li>
                        • <strong>Aller simple détecté</strong> : prévoir un billet de sortie sous
                        30 jours.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Checklist Cards */}
            <div className="space-y-3.5">
              {ENTRY_DOCUMENTS.map((doc) => {
                const checked = !!checkedDocs[doc.id];
                const styles = getCategoryStyle(doc.category);
                return (
                  <div
                    key={doc.id}
                    className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition ${
                      styles.border
                    } ${checked ? 'opacity-80' : ''}`}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => toggleDoc(doc.id)}
                        className="mt-0.5 shrink-0 text-stone-400 transition hover:text-[#0F4C45]"
                        aria-label={`Marquer ${doc.title} comme fait`}
                      >
                        {checked ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                        ) : (
                          <Circle className="h-6 w-6" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className={`text-base font-semibold ${
                              checked ? 'line-through text-stone-500' : 'text-stone-900'
                            }`}
                          >
                            {doc.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            {doc.deadline && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                                <Clock className="h-3 w-3" />
                                {doc.deadline}
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles.badge}`}
                            >
                              {doc.statusLabel}
                            </span>
                          </div>
                        </div>

                        <p className="mt-1.5 text-sm text-stone-600">{doc.summary}</p>

                        <ul className="mt-3 space-y-1.5 rounded-xl bg-stone-50 p-3.5 text-xs text-stone-700">
                          {doc.details.map((detail, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F4C45]/60" />
                              <span>{detail}</span>
                            </li>
                          ))}
                        </ul>

                        {doc.actionUrl && (
                          <div className="mt-3">
                            <a
                              href={doc.actionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#0B3833]"
                            >
                              <span>{doc.actionLabel ?? 'Accéder au site officiel'}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Downloaded PDFs from Gmail */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#0F4C45]" />
                <h2 className="text-base font-semibold text-stone-900">
                  Documents extraits de vos e-mails (PDF)
                </h2>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Pièces jointes de votre confirmation Trip.com prêtes à être ouvertes ou imprimées.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {FLIGHT_BOOKING.pdfs.map((pdf) => (
                  <a
                    key={pdf.path}
                    href={encodeURI(pdf.path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-4 transition hover:border-[#0F4C45]/50 hover:bg-emerald-50/40"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <FileText className="h-5 w-5 text-[#0F4C45]" />
                        <ExternalLink className="h-4 w-4 text-stone-400 transition group-hover:text-[#0F4C45]" />
                      </div>
                      <div className="mt-2.5 text-sm font-semibold text-stone-900">
                        {pdf.name}
                      </div>
                      <div className="mt-1 text-xs text-stone-500">{pdf.subtitle}</div>
                    </div>
                    <div className="mt-3 text-xs font-medium text-[#0F4C45]">Ouvrir le PDF →</div>
                  </a>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: FLIGHTS */}
        {activeTab === 'flights' && (
          <div className="space-y-6">
            {/* Flight Status Update Banner */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 shadow-sm">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C45]" />
                <span>{FLIGHT_BOOKING.flightStatusNote}</span>
              </div>
            </div>

            {/* Booking Summary */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-stone-400">
                    Réservation {FLIGHT_BOOKING.provider}
                  </span>
                  <h2 className="text-xl font-bold text-stone-900">
                    Paris (CDG) → Bangkok (BKK)
                  </h2>
                  <p className="text-sm text-stone-500">
                    Passager : {PASSENGER.fullName} (née le {PASSENGER.birthDate})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2">
                    <div className="text-[11px] text-stone-500">PNR Compagnie (Etihad)</div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0F4C45]">
                        {FLIGHT_BOOKING.pnr}
                      </span>
                      <CopyButton value={FLIGHT_BOOKING.pnr} />
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2">
                    <div className="text-[11px] text-stone-500">N° Billet électronique</div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-stone-800">
                        {FLIGHT_BOOKING.eticketNumber}
                      </span>
                      <CopyButton value={FLIGHT_BOOKING.eticketNumber} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs text-stone-600">
                <div>
                  N° réservation Trip.com :{' '}
                  <span className="font-mono font-semibold">{FLIGHT_BOOKING.tripBookingId}</span>
                </div>
                <div>
                  Total payé :{' '}
                  <span className="font-semibold text-stone-900">{FLIGHT_BOOKING.totalPaid}</span>{' '}
                  (Tarif {FLIGHT_BOOKING.fare} + Taxes {FLIGHT_BOOKING.taxesAndFees})
                </div>
                <a
                  href="https://www.etihad.com/fr-fr/manage"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#0F4C45] hover:underline"
                >
                  <span>Gérer sur Etihad.com</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Flight Segments */}
            <div className="space-y-4">
              {FLIGHT_BOOKING.segments.map((seg, idx) => (
                <div key={seg.id}>
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-[#0F4C45] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          {seg.flightNumber}
                        </span>
                        <span className="text-sm font-semibold text-stone-900">
                          {seg.airline} • {seg.aircraft}
                        </span>
                      </div>
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
                        {seg.cabin} • Repas inclus
                      </span>
                    </div>

                    <div className="mt-4 grid items-center gap-4 sm:grid-cols-3">
                      <div>
                        <div className="text-2xl font-bold text-stone-900">{seg.departureTime}</div>
                        <div className="text-sm font-semibold text-[#0F4C45]">
                          {seg.fromCity} ({seg.fromCode})
                        </div>
                        <div className="text-xs text-stone-500">
                          {seg.fromAirport} • {seg.fromTerminal}
                        </div>
                        <div className="mt-1 text-xs font-medium text-stone-700">
                          {seg.departureDate}
                        </div>
                      </div>

                      <div className="flex flex-col items-center justify-center text-stone-400">
                        <div className="flex items-center gap-2">
                          <span className="h-px w-10 bg-stone-300" />
                          <Plane className="h-4 w-4 text-[#0F4C45]" />
                          <ArrowRight className="h-4 w-4 text-stone-400" />
                          <span className="h-px w-10 bg-stone-300" />
                        </div>
                        <span className="mt-1 text-[11px] text-stone-500">Heures locales</span>
                      </div>

                      <div className="sm:text-right">
                        <div className="text-2xl font-bold text-stone-900">{seg.arrivalTime}</div>
                        <div className="text-sm font-semibold text-[#0F4C45]">
                          {seg.toCity} ({seg.toCode})
                        </div>
                        <div className="text-xs text-stone-500">
                          {seg.toAirport} • {seg.toTerminal}
                        </div>
                        <div className="mt-1 text-xs font-medium text-stone-700">
                          {seg.arrivalDate}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                      <span className="font-semibold text-stone-800">Enregistrement en ligne :</span>{' '}
                      {seg.onlineCheckInWindow}
                    </div>
                  </div>

                  {idx === 0 && (
                    <div className="my-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                      <Info className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{FLIGHT_BOOKING.layoverNote}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Baggage Allowance */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Luggage className="h-5 w-5 text-[#0F4C45]" />
                <h3 className="text-base font-semibold text-stone-900">Franchise bagages</h3>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  <div className="text-xs text-stone-500">Article personnel</div>
                  <div className="mt-1 text-sm font-semibold text-amber-700">
                    {FLIGHT_BOOKING.baggage.personalItem}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <div className="text-xs text-stone-500">Bagage à main (cabine)</div>
                  <div className="mt-1 text-sm font-semibold text-stone-900">
                    {FLIGHT_BOOKING.baggage.cabin}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <div className="text-xs text-stone-500">Bagage en soute</div>
                  <div className="mt-1 text-sm font-semibold text-stone-900">
                    {FLIGHT_BOOKING.baggage.checked}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HOTEL */}
        {activeTab === 'hotel' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                    <span>
                      {HOTEL_BOOKING.platform} #{HOTEL_BOOKING.bookingId} • {HOTEL_BOOKING.status}
                    </span>
                  </div>
                  <h2 className="font-serif-display mt-3 text-2xl font-bold text-stone-900">
                    {HOTEL_BOOKING.name}
                  </h2>
                  <p className="text-sm text-stone-500">
                    {HOTEL_BOOKING.thaiName} • {HOTEL_BOOKING.area}
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-xs text-stone-500">Total ({HOTEL_BOOKING.nights} nuits)</div>
                  <div className="text-2xl font-bold text-[#0F4C45]">
                    {HOTEL_BOOKING.payment.total}
                  </div>
                  <div className="text-xs font-medium text-stone-700">
                    soit {HOTEL_BOOKING.payment.perNight}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">
                    Débit auto le {HOTEL_BOOKING.payment.autoDebitDate}
                  </div>
                </div>
              </div>

              {/* Check-in / Check-out */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <div className="text-xs uppercase tracking-wider text-stone-400">
                    Arrivée (Check-in)
                  </div>
                  <div className="mt-1 text-base font-bold text-stone-900">
                    {HOTEL_BOOKING.checkInDate}
                  </div>
                  <div className="text-sm text-stone-600">{HOTEL_BOOKING.checkInTime}</div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <div className="text-xs uppercase tracking-wider text-stone-400">
                    Départ (Check-out)
                  </div>
                  <div className="mt-1 text-base font-bold text-stone-900">
                    {HOTEL_BOOKING.checkOutDate}
                  </div>
                  <div className="text-sm text-stone-600">{HOTEL_BOOKING.checkOutTime}</div>
                </div>
              </div>

              {/* Address for Taxi / TDAC */}
              <div className="mt-5 rounded-xl border border-stone-200 bg-[#FAF7F2] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                    <MapPin className="h-4 w-4 text-[#0F4C45]" />
                    <span>Adresse (pour Grab / Taxi / formulaire TDAC)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton value={HOTEL_BOOKING.address} label="Copier (TH)" />
                    <CopyButton value={HOTEL_BOOKING.addressLatin} label="Copier (EN)" />
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${HOTEL_BOOKING.name} ${HOTEL_BOOKING.addressLatin}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C45] px-2.5 py-1 text-xs font-medium text-white transition hover:bg-[#0B3833]"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <p className="mt-2 text-sm text-stone-800">{HOTEL_BOOKING.address}</p>
                <p className="mt-0.5 text-xs text-stone-500">{HOTEL_BOOKING.addressLatin}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#0F4C45]" />
                    {HOTEL_BOOKING.phone}
                  </span>
                  <span>Email : {HOTEL_BOOKING.email}</span>
                  <span>Réception : {HOTEL_BOOKING.receptionHours}</span>
                </div>
              </div>

              {/* Room & Important Notes */}
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-stone-200 p-4">
                  <h3 className="text-sm font-semibold text-stone-900">Détails de la chambre</h3>
                  <p className="mt-1 text-sm text-stone-700">{HOTEL_BOOKING.roomType}</p>
                  <p className="mt-1 text-xs text-stone-500">{HOTEL_BOOKING.guests}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {HOTEL_BOOKING.perks.map((perk) => (
                      <span
                        key={perk}
                        className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                      >
                        ✓ {perk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <h3 className="text-sm font-semibold text-amber-950">
                    Instructions importantes de l’établissement
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-amber-900">
                    <li>• {HOTEL_BOOKING.accessCodeNote}</li>
                    <li>• {HOTEL_BOOKING.smokingPolicy}</li>
                    <li>
                      • Conditions d’annulation :{' '}
                      <strong>{HOTEL_BOOKING.payment.freeCancellationUntil}</strong>.
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Custom Upcoming Stays */}
            <CustomStays />
          </div>
        )}

        {/* TAB 4: INSURANCE & LONG STAY */}
        {activeTab === 'insurance' && (
          <div className="space-y-6">
            {/* Warning Banner */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <h2 className="text-base font-semibold text-amber-950">
                    Pourquoi une assurance longue durée est indispensable (Déc. 2026 → Mai 2027)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    Vos cartes bancaires (<strong>Amex Qantas Gold OFINA</strong> et{' '}
                    <strong>Visa BoursoBank Ultim</strong>) plafonnent à{' '}
                    <strong>90 jours consécutifs</strong>. Pour un voyage d’environ 5 à 6 mois en
                    Asie avant de rentrer en France en mai, vous ne seriez plus couverte à partir
                    de début mars 2027.
                  </p>
                </div>
              </div>
            </div>

            {/* Existing Cards Comparison */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-[#0F4C45]" />
                <h3 className="text-base font-semibold text-stone-900">
                  Couverture actuelle de vos cartes bancaires
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {CARD_COVERAGES.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">{card.name}</h4>
                        <p className="text-xs text-stone-500">Assureur : {card.insurer}</p>
                      </div>
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                        Max 90 jours
                      </span>
                    </div>
                    <dl className="mt-3 space-y-1.5 text-xs text-stone-700">
                      <div className="flex justify-between gap-2 border-b border-stone-100 pb-1">
                        <dt className="text-stone-500">Durée max</dt>
                        <dd className="text-right font-medium">{card.maxDuration}</dd>
                      </div>
                      <div className="flex justify-between gap-2 border-b border-stone-100 pb-1">
                        <dt className="text-stone-500">Plafond médical</dt>
                        <dd className="text-right font-medium">{card.medicalCap}</dd>
                      </div>
                      <div className="flex justify-between gap-2 border-b border-stone-100 pb-1">
                        <dt className="text-stone-500">Franchise</dt>
                        <dd className="text-right font-medium">{card.deductible}</dd>
                      </div>
                    </dl>
                    <p className="mt-2.5 text-[11px] text-stone-500">{card.condition}</p>
                    <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs text-stone-700">
                      {card.verdict}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Long-Stay Insurance Comparison */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Umbrella className="h-5 w-5 text-[#0F4C45]" />
                  <h3 className="text-base font-semibold text-stone-900">
                    Comparatif assurances longue durée (5 mois en Asie, profil 40 ans)
                  </h3>
                </div>
                <span className="text-xs text-stone-500">
                  Cliquez sur « Retenir cette option » pour enregistrer votre choix
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {INSURANCE_OPTIONS.map((opt) => {
                  const isSelected = selectedInsurance === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition ${
                        isSelected
                          ? 'border-[#0F4C45] ring-2 ring-[#0F4C45]/20'
                          : 'border-stone-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                              {opt.provider}
                            </span>
                            <h4 className="text-lg font-bold text-stone-900">{opt.plan}</h4>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#0F4C45] ring-1 ring-emerald-200">
                            {opt.tag}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF7F2] p-3 text-xs">
                          <div>
                            <div className="text-[11px] text-stone-500">Budget 5 mois</div>
                            <div className="font-bold text-stone-900">{opt.estimatedPrice}</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-stone-500">Plafond</div>
                            <div className="font-bold text-stone-900">{opt.medicalCap}</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-stone-500">Franchise</div>
                            <div className="font-bold text-stone-900">{opt.deductible}</div>
                          </div>
                        </div>

                        <p className="mt-2.5 text-[11px] text-stone-500">
                          Facturation : {opt.billing}
                        </p>

                        <div className="mt-3 space-y-1.5 text-xs">
                          {opt.pros.map((p, i) => (
                            <div key={i} className="flex items-start gap-2 text-emerald-900">
                              <span className="font-bold text-emerald-600">+</span>
                              <span>{p}</span>
                            </div>
                          ))}
                          {opt.cons.map((c, i) => (
                            <div key={i} className="flex items-start gap-2 text-stone-600">
                              <span className="font-bold text-amber-600">−</span>
                              <span>{c}</span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs text-stone-700">
                          <strong>Idéal pour :</strong> {opt.bestFor}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedInsurance((prev) => (prev === opt.id ? '' : opt.id))
                          }
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-[#0F4C45] text-white'
                              : 'border border-stone-200 bg-white text-stone-700 hover:border-[#0F4C45]'
                          }`}
                        >
                          {isSelected ? '✓ Option retenue' : 'Retenir cette option'}
                        </button>
                        <a
                          href={opt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
                        >
                          <span>Faire un devis</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: VISA & EXTENSION */}
        {activeTab === 'visa' && (
          <div className="space-y-6">
            {/* Staying > 2 months in Thailand */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-stone-900">
                Rester plus de 2 mois en Thaïlande & visiter les pays voisins
              </h3>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-stone-700">
                  <div className="font-semibold text-[#0F4C45]">
                    Option 1 — Exemption 30j (+30j) + Pays voisins (recommandé)
                  </div>
                  <p className="mt-1.5 leading-relaxed">
                    À l’arrivée : <strong>30 jours gratuits</strong>, prolongeables une fois de{' '}
                    <strong>30 jours</strong> à l’immigration sur place (1 900 THB ≈ 52 €), soit{' '}
                    <strong>60 jours (~2 mois)</strong>. Ensuite, partez visiter un pays voisin
                    (Laos, Vietnam, Cambodge, Malaisie…) puis revenez en Thaïlande pour obtenir une
                    nouvelle exemption de 30 jours.
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-700">
                  <div className="font-semibold text-stone-900">
                    Option 2 — e-Visa Touristique TR (jusqu’à 90j d’affilée)
                  </div>
                  <p className="mt-1.5 leading-relaxed">
                    Demande en ligne sur <strong>thaievisa.go.th</strong> avant le départ (donne 60
                    jours à l’entrée + 30 jours d’extension sur place = 90 jours). Attention : le
                    délai d’obtention est très serré avant votre vol du <strong>8 décembre</strong>.
                  </p>
                </div>
              </div>

              {/* Extension Checklist */}
              <div className="mt-5 border-t border-stone-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-stone-900">
                      Documents nécessaires pour l’extension de +30 jours sur place
                    </h4>
                    <p className="text-xs text-stone-500">
                      Fenêtre recommandée : <strong>{VISA_EXTENSION_INFO.window}</strong>
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                    {VISA_EXTENSION_INFO.fee}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-stone-50 p-3.5 text-xs text-stone-700">
                  <div>
                    <strong>Bureau à Bangkok :</strong> {VISA_EXTENSION_INFO.bangkokOffice}
                  </div>
                  <div className="mt-1 text-stone-500">{VISA_EXTENSION_INFO.note}</div>
                </div>

                <div className="mt-4 space-y-2">
                  {VISA_EXTENSION_INFO.checklist.map((item) => {
                    const checked = !!checkedDocs[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleDoc(item.id)}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                          checked
                            ? 'border-emerald-200 bg-emerald-50/40 opacity-80'
                            : 'border-stone-200 bg-white hover:border-[#0F4C45]/40'
                        }`}
                      >
                        <button
                          type="button"
                          className="mt-0.5 shrink-0 text-stone-400"
                          aria-label={`Cocher ${item.label}`}
                        >
                          {checked ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`text-xs font-semibold ${
                                checked ? 'line-through text-stone-500' : 'text-stone-900'
                              }`}
                            >
                              {item.label}
                            </span>
                            {item.prepInFrance && (
                              <span className="rounded-full bg-[#0F4C45]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0F4C45]">
                                À préparer en France
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-stone-600">{item.detail}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Immigration Offices Map */}
            <ImmigrationMap />
          </div>
        )}

        {/* TAB 6: PACKING */}
        {activeTab === 'packing' && <PackingList />}

        {/* TAB 7: BUDGET */}
        {activeTab === 'budget' && <BudgetCalculator />}

        {/* TAB 8: TIMELINE & PRACTICAL INFO */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-stone-900">
                    Chronologie & Dates limites
                  </h2>
                  <button
                    type="button"
                    onClick={downloadTripCalendarIcs}
                    className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#0B3833]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Ajouter au calendrier (.ics)
                  </button>
                </div>
                <div className="mt-5 space-y-4">
                  {TIMELINE.map((ev, idx) => (
                    <div key={idx} className="relative flex gap-4 pb-4 last:pb-0">
                      {idx !== TIMELINE.length - 1 && (
                        <div className="absolute left-[11px] top-6 h-full w-0.5 bg-stone-200" />
                      )}
                      <div
                        className={`mt-1 h-6 w-6 shrink-0 rounded-full border-2 ${
                          ev.urgent
                            ? 'border-amber-500 bg-amber-100'
                            : 'border-[#0F4C45] bg-emerald-50'
                        }`}
                      />
                      <div className="flex-1 rounded-xl border border-stone-100 bg-stone-50/70 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0F4C45]">
                            {ev.date}
                            {ev.time ? ` • ${ev.time}` : ''}
                          </span>
                          {ev.urgent && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Prioritaire
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-stone-900">{ev.title}</div>
                        <p className="mt-0.5 text-xs text-stone-600">{ev.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {/* EUR -> THB Quick Converter */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-semibold text-stone-900">Convertisseur rapide</h3>
                <p className="text-xs text-stone-500">Estimation indicative (~1 € = 36,5 ฿)</p>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={eurAmount}
                    onChange={(e) => setEurAmount(e.target.value)}
                    className="w-28 rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold focus:border-[#0F4C45] focus:outline-none"
                  />
                  <span className="text-sm font-medium text-stone-600">EUR ≈</span>
                  <span className="text-lg font-bold text-[#0F4C45]">{thbEstimate} ฿</span>
                </div>
              </div>

              {/* Emergency & Practical Numbers */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-semibold text-stone-900">Infos pratiques sur place</h3>
                <ul className="mt-3 space-y-2 text-xs text-stone-700">
                  <li className="flex justify-between border-b border-stone-100 pb-1.5">
                    <span>Décalage horaire (déc.)</span>
                    <span className="font-semibold">+6h par rapport à Paris</span>
                  </li>
                  <li className="flex justify-between border-b border-stone-100 pb-1.5">
                    <span>Police touristique (EN)</span>
                    <span className="font-mono font-bold text-[#0F4C45]">1155</span>
                  </li>
                  <li className="flex justify-between border-b border-stone-100 pb-1.5">
                    <span>Urgences médicales</span>
                    <span className="font-mono font-bold text-rose-700">1669</span>
                  </li>
                  <li className="flex justify-between border-b border-stone-100 pb-1.5">
                    <span>Police nationale</span>
                    <span className="font-mono font-bold">191</span>
                  </li>
                  <li className="pt-1 text-stone-500">
                    Apps recommandées : <strong>Grab</strong>, <strong>Bolt</strong>,{' '}
                    <strong>Google Translate</strong> (pack Thaï hors ligne),{' '}
                    <strong>Agoda</strong>, <strong>Etihad</strong>.
                  </li>
                </ul>
              </div>

              {/* eSIM Saily & Internet */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-semibold text-stone-900">Internet & eSIM</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Prenez une petite eSIM <strong>Saily</strong> (1 Go ~2,99 $) avant le départ pour
                  avoir internet dès l’atterrissage, puis passez en boutique <strong>AIS</strong> ou{' '}
                  <strong>True</strong> à Bangkok (~200–350 THB/mois avec passeport).
                </p>
                <a
                  href="https://saily.com/esim-thailand/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#0B3833]"
                >
                  <span>Prendre une eSIM Saily</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Personal Notes */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-semibold text-stone-900">Notes personnelles</h3>
                <p className="text-xs text-stone-500">
                  Ajoutez la suite de votre itinéraire après le 13 déc. (sauvegardé automatiquement).
                </p>
                <textarea
                  rows={5}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Vol retour, Chiang Mai, îles du Sud, numéro d'assurance..."
                  className="mt-3 w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-800 focus:border-[#0F4C45] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <LocalGuide />
          </div>
        )}
      </main>
    </div>
  );
}
