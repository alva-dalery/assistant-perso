import { useState } from 'react';
import { ExternalLink, Languages, ShieldAlert, Train } from 'lucide-react';
import { SAFETY_TIPS, THAI_PHRASES, TRANSPORT_LINKS, type ThaiPhrase } from '../data/tripData';

const PHRASE_CATEGORIES: ('Toutes' | ThaiPhrase['category'])[] = [
  'Toutes',
  'Politesse',
  'Restaurant',
  'Transport & Prix',
  'Urgence',
];

export default function LocalGuide() {
  const [phraseCat, setPhraseCat] = useState<'Toutes' | ThaiPhrase['category']>('Toutes');

  const filteredPhrases =
    phraseCat === 'Toutes'
      ? THAI_PHRASES
      : THAI_PHRASES.filter((p) => p.category === phraseCat);

  return (
    <div className="space-y-6">
      {/* Transports in Thailand */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Train className="h-5 w-5 text-[#0F4C45]" />
          <h3 className="text-base font-semibold text-stone-900">
            Transports en Thaïlande (Trains, Bus VIP & VTC)
          </h3>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {TRANSPORT_LINKS.map((t) => (
            <a
              key={t.name}
              href={t.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-4 transition hover:border-[#0F4C45]/50 hover:bg-emerald-50/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-stone-900">{t.name}</span>
                  <ExternalLink className="h-4 w-4 text-stone-400 group-hover:text-[#0F4C45]" />
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#0F4C45]">{t.subtitle}</div>
                <p className="mt-1.5 text-xs text-stone-600">{t.tip}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Mini Lexicon + Safety Tips */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-3">
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-[#0F4C45]" />
            <h3 className="text-base font-semibold text-stone-900">Mini-lexique Thaï utile</h3>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PHRASE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPhraseCat(c)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  phraseCat === c
                    ? 'bg-[#0F4C45] text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {filteredPhrases.map((p, i) => (
              <div
                key={i}
                className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-3 text-xs"
              >
                <div className="font-semibold text-stone-900">{p.french}</div>
                <div className="mt-0.5 font-medium text-[#0F4C45]">{p.phonetic}</div>
                <div className="mt-0.5 text-stone-500">{p.thai}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-700" />
            <h3 className="text-base font-semibold text-amber-950">
              Réflexes sécurité & arnaques à éviter
            </h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs text-amber-950">
            {SAFETY_TIPS.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
