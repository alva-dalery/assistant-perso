import { useEffect, useMemo, useState } from 'react';

interface StoredBudgetEntry {
  id: string;
  label: string;
  category: string;
  amount: number;
  currency: 'EUR' | 'THB' | 'XPF';
  startDate: string;
  days: number;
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

const FALLBACK_EXPENSES: StoredBudgetEntry[] = [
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

function formatThb(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${absStr}`;
}

function getCategoryBarColor(category: string, label = ''): string {
  const lower = `${category} ${label}`.toLowerCase();
  if (category === 'Vol / Avion' || (category === 'Transport' && /vol|avion|etihad|flight|airasia|nok/.test(lower))) {
    return 'bg-sky-400';
  }
  if (category === 'Bus / Minivan' || (category === 'Transport' && /bus|minivan|van/.test(lower))) {
    return 'bg-cyan-400';
  }
  if (category === 'Taxi / Grab / Bolt' || (category === 'Transport' && /taxi|grab|bolt|tuktuk|tuk-tuk/.test(lower))) {
    return 'bg-teal-400';
  }
  if (category === 'Ferry / Bateau' || (category === 'Transport' && /ferry|bateau|boat/.test(lower))) {
    return 'bg-blue-400';
  }
  if (category === 'eSIM / Téléphone' || (category === 'Activités / eSIM' && /esim|\bsim\b|saily|ais|true|dtac/.test(lower))) {
    return 'bg-fuchsia-400';
  }
  switch (category) {
    case 'Hébergement':
      return 'bg-emerald-400';
    case 'Train':
    case 'Transport':
      return 'bg-blue-400';
    case 'Restos & Courses':
      return 'bg-amber-400';
    case 'Massage':
      return 'bg-purple-400';
    case 'Laverie':
      return 'bg-cyan-400';
    case 'Assurance / Visa':
      return 'bg-indigo-400';
    default:
      return 'bg-rose-400';
  }
}

export default function HeaderDailyBudget() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const defaultDay = todayIso >= '2026-12-09' ? todayIso : '2026-12-09';

  const [selectedDay, setSelectedDay] = useState<string>(defaultDay);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setTick((t) => t + 1);
    window.addEventListener('budget-updated', onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener('budget-updated', onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, []);

  const {
    spentEur,
    spentThb,
    remainingEur,
    remainingThb,
    dailyTargetEur,
    dailyTargetThb,
    segments,
    over,
  } = useMemo(() => {
    void tick;
    let monthlyEur = 1000;
    let expenses: StoredBudgetEntry[] = FALLBACK_EXPENSES;
    try {
      const m = localStorage.getItem(STORAGE_MONTHLY_TARGET);
      if (m) monthlyEur = parseFloat(m) || 1000;
      const b = localStorage.getItem(STORAGE_BUDGET);
      if (b) expenses = JSON.parse(b);
    } catch {
      // ignore
    }

    const targetEur = monthlyEur / 30;
    const targetThb = Math.round(targetEur * THB_PER_EUR);

    let daySpentEur = 0;
    const daySegments: { label: string; color: string; pct: number; thb: number }[] = [];

    for (const ex of expenses) {
      if (!ex.includeInMonthly) continue;
      const dCount = Math.max(1, ex.days || 1);
      const start = ex.startDate || '2026-12-09';
      const end = addDaysIso(start, dCount - 1);
      if (selectedDay >= start && selectedDay <= end) {
        const eur = toEur(ex.amount, ex.currency);
        const perDayEur = eur / dCount;
        daySpentEur += perDayEur;
        daySegments.push({
          label: ex.label,
          color: getCategoryBarColor(ex.category, ex.label),
          pct: Math.min(100, (perDayEur / Math.max(0.01, targetEur)) * 100),
          thb: Math.round(perDayEur * THB_PER_EUR),
        });
      }
    }

    const spentT = Math.round(daySpentEur * THB_PER_EUR);
    const remEur = targetEur - daySpentEur;
    const remThb = Math.round(remEur * THB_PER_EUR);

    return {
      spentEur: daySpentEur,
      spentThb: spentT,
      remainingEur: remEur,
      remainingThb: remThb,
      dailyTargetEur: targetEur,
      dailyTargetThb: targetThb,
      segments: daySegments,
      over: daySpentEur > targetEur,
    };
  }, [selectedDay, tick]);

  const spentPct = Math.min(100, Math.round((spentEur / Math.max(0.01, dailyTargetEur)) * 100));

  return (
    <div className="mt-5 rounded-2xl bg-white/10 p-4 backdrop-blur-sm ring-1 ring-white/15">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-white">
            Récap du jour : <span className="text-amber-200">{formatShortDate(selectedDay)}</span>
          </span>
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value || '2026-12-09')}
            className="no-print rounded-lg bg-white/15 px-2 py-0.5 text-[11px] text-white ring-1 ring-white/20 focus:outline-none"
            title="Choisir le jour"
          />
        </div>
        <span className="text-xs text-emerald-100">
          Base : <strong className="text-white">{formatThb(dailyTargetThb)} ฿</strong>{' '}
          <span className="text-emerald-200/80">
            ({dailyTargetEur.toFixed(2).replace('.', ',')} €)
          </span>
        </span>
      </div>

      {/* Main Numbers */}
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="text-xs text-emerald-200">
            {over ? 'Dépassé de ' : 'Reste à dépenser : '}
          </span>
          <span className={`text-2xl font-bold ${over ? 'text-rose-200' : 'text-amber-200'}`}>
            {formatThb(Math.abs(remainingThb))} ฿
          </span>
          <span className="ml-1.5 text-xs text-emerald-100/80">
            ({Math.abs(remainingEur).toFixed(2).replace('.', ',')} €)
          </span>
        </div>

        <div className="text-right text-xs text-emerald-100">
          Déjà dépensé : <strong className="text-white">{formatThb(spentThb)} ฿</strong>{' '}
          <span className="text-emerald-200/80">
            ({spentEur.toFixed(2).replace('.', ',')} € • {spentPct}%)
          </span>
        </div>
      </div>

      {/* Gauge Bar with Category Colors */}
      <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
        {segments.map((seg, idx) => (
          <div
            key={idx}
            className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-300 ${seg.color}`}
            style={{ width: `${seg.pct}%` }}
            title={`${seg.label} : ${formatThb(seg.thb)} ฿`}
          />
        ))}
      </div>
    </div>
  );
}
