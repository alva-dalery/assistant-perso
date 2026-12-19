import { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Bus,
  CalendarDays,
  Car,
  Check,
  Compass,
  Pencil,
  Plane,
  ShieldCheck,
  Ship,
  Shirt,
  Smartphone,
  Train,
  Trash2,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';

interface BudgetEntry {
  id: string;
  label: string;
  category: string;
  amount: number;
  currency: 'EUR' | 'THB' | 'XPF';
  startDate: string; // YYYY-MM-DD
  days: number; // >= 1
  includeInMonthly: boolean;
}

const STORAGE_BUDGET = 'thailande-2026-budget-v3';
const STORAGE_MONTHLY_TARGET = 'thailande-2026-monthly-budget-v2';
const THB_PER_EUR = 36.5;
const XPF_PER_EUR = 119.3317;

function toEur(amount: number, currency: 'EUR' | 'THB' | 'XPF'): number {
  if (currency === 'EUR') return amount;
  if (currency === 'XPF') return amount / XPF_PER_EUR;
  return amount / THB_PER_EUR;
}

const DEFAULT_BUDGET: BudgetEntry[] = [
  {
    id: 'b-flight',
    label: 'Vol aller Etihad (Paris → Bangkok)',
    category: 'Vol / Avion',
    amount: 350.34,
    currency: 'EUR',
    startDate: '2026-12-08',
    days: 1,
    includeInMonthly: false,
  },
  {
    id: 'b-hostel',
    label: 'Happy Station Bangkok (4 nuits)',
    category: 'Hébergement',
    amount: 2304.78,
    currency: 'THB',
    startDate: '2026-12-09',
    days: 4,
    includeInMonthly: true,
  },
];

function addDaysIso(dateStr: string, offset: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function LotusIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3c-2.3 3.5-2.3 8 0 12 2.3-4 2.3-8.5 0-12Z" />
      <path d="M12 15c-3.5-.5-6-3.5-6.5-7.5 2.5 1 5 3.5 6.5 7.5Z" />
      <path d="M12 15c3.5-.5 6-3.5 6.5-7.5-2.5 1-5 3.5-6.5 7.5Z" />
      <path d="M12 18c-5 0-8.5-2.5-9.5-6 3 .5 6 2.5 9.5 6Z" />
      <path d="M12 18c5 0 8.5-2.5 9.5-6-3 .5-6 2.5-9.5 6Z" />
    </svg>
  );
}

function formatThb(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${absStr}`;
}

function inferCategoryFromLabel(label: string): string {
  const l = label.toLowerCase();
  if (/massage|spa|foot|reflexo/.test(l)) return 'Massage';
  if (/hotel|hôtel|hostel|auberge|guesthouse|airbnb|chambre|nuit|bungalow|resort|condo|room/.test(l)) {
    return 'Hébergement';
  }
  if (/vol|avion|etihad|airasia|nok|vietjet|lion|flight|bangkok airways/.test(l)) {
    return 'Vol / Avion';
  }
  if (/train|srt|couchette|bts|mrt|métro|metro|skytrain/.test(l)) return 'Train';
  if (/bus|minivan|\bvan\b|nakhonchai|sombat/.test(l)) return 'Bus / Minivan';
  if (/grab|bolt|taxi|tuk-?tuk|scooter|moto/.test(l)) return 'Taxi / Grab / Bolt';
  if (/ferry|bateau|boat|lomprayah|speed\s?boat/.test(l)) return 'Ferry / Bateau';
  if (/visa|extension|assurance|chapka|heymondo|acs|safetywing|immigration|tm\.?7/.test(l)) {
    return 'Assurance / Visa';
  }
  if (/laverie|linge|lessive|laundry|machine/.test(l)) return 'Laverie';
  if (/esim|\bsim\b|saily|\bais\b|true|dtac|internet|forfait|t[ée]l[ée]phone/.test(l)) {
    return 'eSIM / Téléphone';
  }
  if (/temple|visite|excursion|plongée|kayak|parc|activité|musée/.test(l)) {
    return 'Activités';
  }
  return 'Restos & Courses';
}

function getCategoryMeta(category: string, label = '') {
  const lower = `${category} ${label}`.toLowerCase();
  if (category === 'Vol / Avion' || (category === 'Transport' && /vol|avion|etihad|flight|airasia|nok/.test(lower))) {
    return { Icon: Plane, badge: 'bg-sky-50 text-sky-700 ring-sky-200', bar: 'bg-sky-500' };
  }
  if (category === 'Bus / Minivan' || (category === 'Transport' && /bus|minivan|van/.test(lower))) {
    return { Icon: Bus, badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200', bar: 'bg-cyan-500' };
  }
  if (category === 'Taxi / Grab / Bolt' || (category === 'Transport' && /taxi|grab|bolt|tuktuk|tuk-tuk/.test(lower))) {
    return { Icon: Car, badge: 'bg-teal-50 text-teal-700 ring-teal-200', bar: 'bg-teal-500' };
  }
  if (category === 'Ferry / Bateau' || (category === 'Transport' && /ferry|bateau|boat/.test(lower))) {
    return { Icon: Ship, badge: 'bg-blue-50 text-blue-700 ring-blue-200', bar: 'bg-blue-500' };
  }
  if (category === 'eSIM / Téléphone' || (category === 'Activités / eSIM' && /esim|\bsim\b|saily|ais|true|dtac/.test(lower))) {
    return { Icon: Smartphone, badge: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200', bar: 'bg-fuchsia-500' };
  }
  switch (category) {
    case 'Hébergement':
      return { Icon: BedDouble, badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', bar: 'bg-emerald-600' };
    case 'Train':
    case 'Transport':
      return { Icon: Train, badge: 'bg-blue-50 text-blue-700 ring-blue-200', bar: 'bg-blue-600' };
    case 'Restos & Courses':
      return { Icon: Utensils, badge: 'bg-amber-50 text-amber-700 ring-amber-200', bar: 'bg-amber-500' };
    case 'Massage':
      return { Icon: LotusIcon, badge: 'bg-purple-50 text-purple-700 ring-purple-200', bar: 'bg-purple-500' };
    case 'Laverie':
      return { Icon: Shirt, badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200', bar: 'bg-cyan-600' };
    case 'Assurance / Visa':
      return { Icon: ShieldCheck, badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200', bar: 'bg-indigo-500' };
    default:
      return { Icon: Compass, badge: 'bg-rose-50 text-rose-700 ring-rose-200', bar: 'bg-rose-500' };
  }
}

export default function BudgetCalculator() {
  const [monthlyBudgetEur, setMonthlyBudgetEur] = useState<number>(() => {
    try {
      const s = localStorage.getItem(STORAGE_MONTHLY_TARGET);
      return s ? parseFloat(s) || 1000 : 1000;
    } catch {
      return 1000;
    }
  });

  const [expenses, setExpenses] = useState<BudgetEntry[]>(() => {
    try {
      const s = localStorage.getItem(STORAGE_BUDGET);
      return s ? JSON.parse(s) : DEFAULT_BUDGET;
    } catch {
      return DEFAULT_BUDGET;
    }
  });

  const [expLabel, setExpLabel] = useState('');
  const [expCategory, setExpCategory] = useState('Restos & Courses');
  const [manualCategory, setManualCategory] = useState(false);
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState<'EUR' | 'THB' | 'XPF'>('THB');
  const [expDate, setExpDate] = useState('2026-12-09');
  const [expDays, setExpDays] = useState('1');
  const [viewMode, setViewMode] = useState<'daily' | 'upcoming' | 'entries'>('daily');

  // Inline row editing state (keyed by expense id + optional day context)
  const [inlineEditKey, setInlineEditKey] = useState<string | null>(null);
  const [inlineLabel, setInlineLabel] = useState('');
  const [inlineCategory, setInlineCategory] = useState('Restos & Courses');
  const [inlineAmount, setInlineAmount] = useState('');
  const [inlineCurrency, setInlineCurrency] = useState<'EUR' | 'THB' | 'XPF'>('THB');
  const [inlineDate, setInlineDate] = useState('2026-12-09');
  const [inlineDays, setInlineDays] = useState('1');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BUDGET, JSON.stringify(expenses));
      window.dispatchEvent(new Event('budget-updated'));
    } catch {
      // ignore
    }
  }, [expenses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MONTHLY_TARGET, String(monthlyBudgetEur));
      window.dispatchEvent(new Event('budget-updated'));
    } catch {
      // ignore
    }
  }, [monthlyBudgetEur]);

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(expAmount.replace(',', '.'));
    const daysCount = Math.max(1, parseInt(expDays, 10) || 1);
    if (!expLabel.trim() || Number.isNaN(val) || val <= 0) return;

    setExpenses((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}`,
        label: expLabel.trim(),
        category: expCategory,
        amount: val,
        currency: expCurrency,
        startDate: expDate || '2026-12-09',
        days: daysCount,
        includeInMonthly: true,
      },
    ]);
    setExpLabel('');
    setExpAmount('');
    setExpDays('1');
    setManualCategory(false);
    setExpCategory('Restos & Courses');
  };

  const startInlineEdit = (ex: BudgetEntry, rowKey: string) => {
    setInlineEditKey(rowKey);
    setInlineLabel(ex.label);
    setInlineCategory(ex.category);
    setInlineAmount(String(ex.amount));
    setInlineCurrency(ex.currency);
    setInlineDate(ex.startDate || '2026-12-09');
    setInlineDays(String(Math.max(1, ex.days || 1)));
  };

  const saveInlineEdit = (id: string) => {
    const val = parseFloat(inlineAmount.replace(',', '.'));
    const daysCount = Math.max(1, parseInt(inlineDays, 10) || 1);
    if (!inlineLabel.trim() || Number.isNaN(val) || val <= 0) return;

    setExpenses((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              label: inlineLabel.trim(),
              category: inlineCategory,
              amount: val,
              currency: inlineCurrency,
              startDate: inlineDate || '2026-12-09',
              days: daysCount,
            }
          : item
      )
    );
    setInlineEditKey(null);
  };

  const deleteExpense = (id: string) => {
    if (inlineEditKey?.startsWith(id)) setInlineEditKey(null);
    setExpenses((prev) => prev.filter((item) => item.id !== id));
  };

  const dailyTargetEur = monthlyBudgetEur / 30;
  const dailyTargetThb = Math.round(dailyTargetEur * THB_PER_EUR);
  const monthlyTargetThb = Math.round(monthlyBudgetEur * THB_PER_EUR);

  const { totalOnSiteEur, totalAllEur, dailyBreakdown } = useMemo(() => {
    let onSite = 0;
    let all = 0;
    const byDay: Record<
      string,
      {
        totalEur: number;
        items: { id: string; label: string; category: string; rawLabel: string; eurPerDay: number }[];
      }
    > = {};

    for (const ex of expenses) {
      const eur = toEur(ex.amount, ex.currency);
      all += eur;
      if (ex.includeInMonthly) {
        onSite += eur;
        const dCount = Math.max(1, ex.days || 1);
        const perDay = eur / dCount;
        for (let i = 0; i < dCount; i++) {
          const dayKey = addDaysIso(ex.startDate || '2026-12-09', i);
          if (!byDay[dayKey]) byDay[dayKey] = { totalEur: 0, items: [] };
          byDay[dayKey].totalEur += perDay;
          byDay[dayKey].items.push({
            id: ex.id,
            label: dCount > 1 ? `${ex.label} ${i + 1}/${dCount}` : ex.label,
            category: ex.category,
            rawLabel: ex.label,
            eurPerDay: perDay,
          });
        }
      }
    }

    const sortedDays = Object.entries(byDay).sort(([a], [b]) => a.localeCompare(b));
    return {
      totalOnSiteEur: onSite,
      totalAllEur: all,
      dailyBreakdown: sortedDays,
    };
  }, [expenses]);

  const todayIso = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const pastAndTodayBreakdown = useMemo(
    () =>
      dailyBreakdown
        .filter(([dayIso]) => dayIso <= todayIso)
        .sort(([a], [b]) => b.localeCompare(a)),
    [dailyBreakdown, todayIso]
  );

  const upcomingBreakdown = useMemo(
    () => dailyBreakdown.filter(([dayIso]) => dayIso > todayIso),
    [dailyBreakdown, todayIso]
  );

  const activeDailyList = viewMode === 'upcoming' ? upcomingBreakdown : pastAndTodayBreakdown;

  const remainingMonthEur = monthlyBudgetEur - totalOnSiteEur;
  const avgPerLoggedDayEur =
    dailyBreakdown.length > 0 ? totalOnSiteEur / dailyBreakdown.length : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-[#0F4C45]" />
            <h2 className="text-lg font-semibold text-stone-900">
              Calculateur de budget quotidien
            </h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-stone-500">Objectif / mois :</span>
            <input
              type="number"
              min="100"
              step="50"
              value={monthlyBudgetEur}
              onChange={(e) => setMonthlyBudgetEur(Math.max(100, Number(e.target.value) || 1000))}
              className="w-20 rounded-lg border border-stone-300 px-2 py-1 text-right font-bold text-[#0F4C45] focus:border-[#0F4C45] focus:outline-none"
            />
            <span className="font-semibold text-stone-700">€</span>
            <span className="text-[11px] text-stone-500">
              ({formatThb(monthlyTargetThb)} ฿)
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[#FAF7F2] p-4 text-xs">
          <div>
            <div className="text-[11px] text-stone-500">Cible / jour (30j)</div>
            <div className="text-lg font-bold text-[#0F4C45]">
              {formatThb(dailyTargetThb)} ฿
            </div>
            <div className="text-[11px] text-stone-500">
              ≈ {dailyTargetEur.toFixed(2).replace('.', ',')} €
            </div>
          </div>
          <div>
            <div className="text-[11px] text-stone-500">Dépensé sur place</div>
            <div className="text-lg font-bold text-stone-900">
              {formatThb(totalOnSiteEur * THB_PER_EUR)} ฿
            </div>
            <div className="text-[11px] text-stone-500">
              {totalOnSiteEur.toFixed(2).replace('.', ',')} € • Moy.{' '}
              {formatThb(avgPerLoggedDayEur * THB_PER_EUR)} ฿/j
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-stone-500">Reste sur le mois</div>
            <div
              className={`text-lg font-bold ${
                remainingMonthEur >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatThb(remainingMonthEur * THB_PER_EUR)} ฿
            </div>
            <div className="text-[11px] text-stone-500">
              ≈ {remainingMonthEur.toFixed(2).replace('.', ',')} € (global :{' '}
              {formatThb(totalAllEur * THB_PER_EUR)} ฿)
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form */}
        <form
          onSubmit={addExpense}
          className="grid gap-2.5 self-start rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:col-span-2"
        >
          <div className="sm:col-span-2 text-xs font-semibold text-stone-800">
            Ajouter une dépense
          </div>
          <input
            type="text"
            required
            value={expLabel}
            onChange={(e) => {
              const val = e.target.value;
              setExpLabel(val);
              if (!manualCategory) {
                setExpCategory(inferCategoryFromLabel(val));
              }
            }}
            placeholder="Dépense (ex: Pad Thai, Massage, Grab, Hôtel...)"
            className="sm:col-span-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
          />
          <div className="relative">
            <select
              value={expCategory}
              onChange={(e) => {
                setExpCategory(e.target.value);
                setManualCategory(true);
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 pr-12 text-xs focus:border-[#0F4C45] focus:outline-none"
            >
              <option>Restos & Courses</option>
              <option>Massage</option>
              <option>Laverie</option>
              <option>Hébergement</option>
              <option>Vol / Avion</option>
              <option>Train</option>
              <option>Bus / Minivan</option>
              <option>Taxi / Grab / Bolt</option>
              <option>Ferry / Bateau</option>
              <option>Assurance / Visa</option>
              <option>eSIM / Téléphone</option>
              <option>Activités</option>
            </select>
            {!manualCategory && expLabel.trim().length > 0 && (
              <span className="pointer-events-none absolute right-6 top-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#0F4C45]">
                Auto
              </span>
            )}
          </div>
          <div className="flex gap-1.5">
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Montant"
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
            <select
              value={expCurrency}
              onChange={(e) => setExpCurrency(e.target.value as 'EUR' | 'THB' | 'XPF')}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold focus:border-[#0F4C45] focus:outline-none"
            >
              <option value="THB">฿</option>
              <option value="EUR">EUR</option>
              <option value="XPF">XPF (CFP)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-medium text-stone-500">Date de début</label>
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-stone-500">
              Répartir sur (nb jours / nuits)
            </label>
            <input
              type="number"
              min="1"
              max="180"
              value={expDays}
              onChange={(e) => setExpDays(e.target.value)}
              className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-[#0F4C45] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B3833]"
          >
            + Ajouter la dépense
          </button>
        </form>

        {/* List / Daily Breakdown */}
        <div className="lg:col-span-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                viewMode === 'daily'
                  ? 'bg-[#0F4C45] text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
              }`}
            >
              Vue par jour
            </button>
            <button
              type="button"
              onClick={() => setViewMode('upcoming')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                viewMode === 'upcoming'
                  ? 'bg-[#0F4C45] text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
              }`}
            >
              À venir
            </button>
            <button
              type="button"
              onClick={() => setViewMode('entries')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                viewMode === 'entries'
                  ? 'bg-[#0F4C45] text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
              }`}
            >
              Liste des dépenses
            </button>
          </div>

          {viewMode === 'entries' && (
            <div className="mt-3 space-y-2">
              {expenses.map((ex) => {
                const eurVal = toEur(ex.amount, ex.currency);
                const thbVal = ex.currency === 'THB' ? ex.amount : eurVal * THB_PER_EUR;
                const daysCount = Math.max(1, ex.days || 1);
                const perDayThb = thbVal / daysCount;
                const { Icon: CatIcon, badge } = getCategoryMeta(ex.category, ex.label);
                const rowKey = `entry-${ex.id}`;
                const isEditing = inlineEditKey === rowKey;

                if (isEditing) {
  return (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-[#0F4C45] bg-[#FAF7F2] p-3 text-xs space-y-2"
                    >
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={inlineLabel}
                          onChange={(e) => setInlineLabel(e.target.value)}
                          className="sm:col-span-2 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                        />
                        <select
                          value={inlineCategory}
                          onChange={(e) => setInlineCategory(e.target.value)}
                          className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                        >
                          <option>Restos & Courses</option>
                          <option>Massage</option>
                          <option>Laverie</option>
                          <option>Hébergement</option>
                          <option>Vol / Avion</option>
                          <option>Train</option>
                          <option>Bus / Minivan</option>
                          <option>Taxi / Grab / Bolt</option>
                          <option>Ferry / Bateau</option>
                          <option>Assurance / Visa</option>
                          <option>eSIM / Téléphone</option>
                          <option>Activités</option>
                        </select>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={inlineAmount}
                            onChange={(e) => setInlineAmount(e.target.value)}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs focus:border-[#0F4C45] focus:outline-none"
                          />
                          <select
                            value={inlineCurrency}
                            onChange={(e) => setInlineCurrency(e.target.value as 'EUR' | 'THB' | 'XPF')}
                            className="rounded-lg border border-stone-300 bg-white px-1.5 py-1 text-xs font-semibold"
                          >
                            <option value="THB">฿</option>
                            <option value="EUR">EUR</option>
                            <option value="XPF">XPF (CFP)</option>
                          </select>
                        </div>
                        <input
                          type="date"
                          value={inlineDate}
                          onChange={(e) => setInlineDate(e.target.value)}
                          className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            max="180"
                            value={inlineDays}
                            onChange={(e) => setInlineDays(e.target.value)}
                            className="w-16 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                          />
                          <span className="text-[11px] text-stone-500">jours</span>
                          <div className="ml-auto flex gap-1">
                            <button
                              type="button"
                              onClick={() => saveInlineEdit(ex.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0F4C45] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0B3833]"
                              title="Enregistrer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setInlineEditKey(null)}
                              className="inline-flex items-center gap-1 rounded-lg bg-stone-200 px-2 py-1 text-[11px] text-stone-700 hover:bg-stone-300"
                              title="Annuler"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

  return (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 ${badge}`}
                        title={ex.category}
                      >
                        <CatIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold text-stone-900">{ex.label}</span>
                          {daysCount > 1 && (
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#0F4C45]">
                              {daysCount}j ({formatThb(perDayThb)} ฿/j)
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                          <span>{ex.category}</span>
                          <span>• {formatShortDate(ex.startDate || '2026-12-09')}</span>
                          <label className="inline-flex cursor-pointer items-center gap-1 text-[10px]">
                            <input
                              type="checkbox"
                              checked={ex.includeInMonthly}
                              onChange={() =>
                                setExpenses((prev) =>
                                  prev.map((item) =>
                                    item.id === ex.id
                                      ? { ...item, includeInMonthly: !item.includeInMonthly }
                                      : item
                                  )
                                )
                              }
                              className="accent-[#0F4C45]"
                            />
                            <span>Compter dans les {formatThb(monthlyTargetThb)} ฿</span>
                          </label>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="font-bold text-stone-900">
                          {formatThb(thbVal)} ฿
                        </div>
                        <div className="text-[10px] text-stone-500">
                          ≈ {eurVal.toFixed(2).replace('.', ',')} €
                          {ex.currency === 'XPF' && ` • ${Math.round(ex.amount).toLocaleString('fr-FR')} F CFP`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startInlineEdit(ex, rowKey)}
                        className="rounded-lg p-1 text-stone-400 hover:bg-emerald-50 hover:text-[#0F4C45]"
                        title="Modifier"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(ex.id)}
                        className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(viewMode === 'daily' || viewMode === 'upcoming') && (
            <div className="mt-3 space-y-2">
              {activeDailyList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-200 bg-white p-4 text-center text-xs text-stone-500">
                  {viewMode === 'upcoming'
                    ? 'Aucune dépense prévue à venir.'
                    : 'Aucune dépense incluse dans le budget mensuel pour le moment.'}
                </div>
              ) : (
                activeDailyList.map(([dayIso, info]) => {
                  const over = info.totalEur > dailyTargetEur;
                  const remainingDayEur = dailyTargetEur - info.totalEur;
                  const remainingDayThb = Math.round(remainingDayEur * THB_PER_EUR);
  return (
                    <div
                      key={dayIso}
                      className={`rounded-xl border p-3 text-xs ${
                        over
                          ? 'border-rose-200 bg-rose-50/70'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">{formatShortDate(dayIso)}</span>
                        <div className="text-right">
                          <span
                            className={`font-bold ${over ? 'text-rose-700' : 'text-[#0F4C45]'}`}
                          >
                            {over
                              ? `Dépassé de ${formatThb(Math.abs(remainingDayThb))} ฿`
                              : `Reste ${formatThb(remainingDayThb)} ฿`}
                          </span>
                          <span className="ml-1 font-normal text-stone-600">
                            / {formatThb(dailyTargetThb)} ฿
                          </span>
                          <span className="ml-1.5 text-[10px] text-stone-500">
                            ({Math.abs(remainingDayEur).toFixed(2).replace('.', ',')} €)
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                        {info.items.map((it, idx) => {
                          const { bar } = getCategoryMeta(it.category, it.rawLabel);
                          const segPct = Math.min(
                            100,
                            (it.eurPerDay / Math.max(0.01, dailyTargetEur)) * 100
                          );
  return (
                            <div
                              key={idx}
                              className={`h-full transition-all duration-300 ${bar}`}
                              style={{ width: `${segPct}%` }}
                              title={`${it.label}: ${Math.round(it.eurPerDay * THB_PER_EUR)} ฿`}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-2 space-y-1.5 text-[11px] text-stone-600">
                        {info.items.map((it, idx) => {
                          const { Icon: CatIcon, badge } = getCategoryMeta(
                            it.category,
                            it.rawLabel
                          );
                          const dailyRowKey = `daily-${dayIso}-${it.id}-${idx}`;
                          const isEditing = inlineEditKey === dailyRowKey;
                          const original = expenses.find((e) => e.id === it.id);

                          if (isEditing && original) {
  return (
                              <div
                                key={idx}
                                className="rounded-lg border border-[#0F4C45] bg-white p-2 space-y-1.5"
                              >
                                <div className="grid gap-1.5 sm:grid-cols-2">
                                  <input
                                    type="text"
                                    value={inlineLabel}
                                    onChange={(e) => setInlineLabel(e.target.value)}
                                    className="sm:col-span-2 rounded border border-stone-300 px-2 py-1 text-[11px] focus:border-[#0F4C45] focus:outline-none"
                                  />
                                  <select
                                    value={inlineCategory}
                                    onChange={(e) => setInlineCategory(e.target.value)}
                                    className="rounded border border-stone-300 px-1.5 py-1 text-[11px]"
                                  >
                                    <option>Restos & Courses</option>
                                    <option>Massage</option>
                                    <option>Laverie</option>
                                    <option>Hébergement</option>
                                    <option>Vol / Avion</option>
                                    <option>Train</option>
                                    <option>Bus / Minivan</option>
                                    <option>Taxi / Grab / Bolt</option>
                                    <option>Ferry / Bateau</option>
                                    <option>Assurance / Visa</option>
                                    <option>eSIM / Téléphone</option>
                                    <option>Activités</option>
                                  </select>
                                  <div className="flex gap-1">
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={inlineAmount}
                                      onChange={(e) => setInlineAmount(e.target.value)}
                                      className="w-full rounded border border-stone-300 px-1.5 py-1 text-[11px]"
                                    />
                                    <select
                                      value={inlineCurrency}
                                      onChange={(e) =>
                                        setInlineCurrency(e.target.value as 'EUR' | 'THB')
                                      }
                                      className="rounded border border-stone-300 px-1 py-1 text-[11px] font-semibold"
                                    >
                                      <option value="THB">฿</option>
                                      <option value="EUR">EUR</option>
                                    </select>
                                  </div>
                                  <input
                                    type="date"
                                    value={inlineDate}
                                    onChange={(e) => setInlineDate(e.target.value)}
                                    className="rounded border border-stone-300 px-1.5 py-1 text-[11px]"
                                  />
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="number"
                                      min="1"
                                      max="180"
                                      value={inlineDays}
                                      onChange={(e) => setInlineDays(e.target.value)}
                                      className="w-12 rounded border border-stone-300 px-1.5 py-1 text-[11px]"
                                    />
                                    <span className="text-[10px] text-stone-500">j</span>
                                    <div className="ml-auto flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => saveInlineEdit(original.id)}
                                        className="rounded bg-[#0F4C45] px-2 py-1 text-white hover:bg-[#0B3833]"
                                        title="Enregistrer"
                                      >
                                        <Check className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setInlineEditKey(null)}
                                        className="rounded bg-stone-200 px-2 py-1 text-stone-700 hover:bg-stone-300"
                                        title="Annuler"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

  return (
                            <div key={idx} className="flex items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span
                                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ring-1 ${badge}`}
                                >
                                  <CatIcon className="h-3 w-3" />
                                </span>
                                <span className="truncate">{it.label}</span>
                              </span>
                              <span className="flex shrink-0 items-center gap-1">
                                <span className="mr-1">
                                  {formatThb(it.eurPerDay * THB_PER_EUR)} ฿{' '}
                                  <span className="text-[10px] text-stone-400">
                                    ({it.eurPerDay.toFixed(2).replace('.', ',')} €)
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => original && startInlineEdit(original, dailyRowKey)}
                                  className="rounded p-0.5 text-stone-400 hover:bg-emerald-50 hover:text-[#0F4C45]"
                                  title="Modifier cette dépense"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteExpense(it.id)}
                                  className="rounded p-0.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Supprimer cette dépense"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
