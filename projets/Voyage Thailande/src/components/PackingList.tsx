import { useEffect, useMemo, useState } from 'react';
import { Backpack, CheckCircle2, Circle, Plus } from 'lucide-react';
import { PACKING_LIST, type PackingItem } from '../data/tripData';

const STORAGE_PACKING_CHECKS = 'thailande-2026-packing-checks-v1';
const STORAGE_CUSTOM_PACKING = 'thailande-2026-custom-packing-v1';

export default function PackingList() {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const s = localStorage.getItem(STORAGE_PACKING_CHECKS);
      return s ? JSON.parse(s) : {};
    } catch {
      return {};
    }
  });

  const [customPacking, setCustomPacking] = useState<PackingItem[]>(() => {
    try {
      const s = localStorage.getItem(STORAGE_CUSTOM_PACKING);
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });
  const [newPackingLabel, setNewPackingLabel] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PACKING_CHECKS, JSON.stringify(checkedItems));
    } catch {
      // ignore
    }
  }, [checkedItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_PACKING, JSON.stringify(customPacking));
    } catch {
      // ignore
    }
  }, [customPacking]);

  const allPacking = useMemo(() => [...PACKING_LIST, ...customPacking], [customPacking]);
  const packedCount = allPacking.filter((i) => checkedItems[i.id]).length;
  const packedPct = allPacking.length > 0 ? Math.round((packedCount / allPacking.length) * 100) : 0;

  const categories = ['Documents & Argent', 'Vêtements', 'Électronique (Cabine)', 'Santé & Hostel'] as const;

  const addPackingItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPackingLabel.trim()) return;
    setCustomPacking((prev) => [
      ...prev,
      { id: `pk-custom-${Date.now()}`, category: 'Santé & Hostel', label: newPackingLabel.trim() },
    ]);
    setNewPackingLabel('');
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Backpack className="h-5 w-5 text-[#0F4C45]" />
          <h2 className="text-lg font-semibold text-stone-900">Checklist Valise</h2>
        </div>
        <span className="text-sm font-bold text-[#0F4C45]">
          {packedCount}/{allPacking.length} ({packedPct}%)
        </span>
      </div>
      <p className="mt-0.5 text-xs text-stone-500">
        Franchise Etihad : <strong>7 kg cabine</strong> + <strong>25 kg soute</strong> (article
        personnel non inclus).
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone-100">
        <div
          className="h-full rounded-full bg-[#0F4C45] transition-all duration-300"
          style={{ width: `${packedPct}%` }}
        />
      </div>

      <form onSubmit={addPackingItem} className="mt-4 flex gap-2">
        <input
          type="text"
          value={newPackingLabel}
          onChange={(e) => setNewPackingLabel(e.target.value)}
          placeholder="Ajouter un objet à ne pas oublier..."
          className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-[#0F4C45] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0B3833]"
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter
        </button>
      </form>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {categories.map((cat) => {
          const items = allPacking.filter((i) => i.category === cat);
          return (
            <div key={cat}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">{cat}</h3>
              <div className="mt-2 space-y-1.5">
                {items.map((item) => {
                  const checked = !!checkedItems[item.id];
                  return (
                    <div
                      key={item.id}
                      onClick={() =>
                        setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                        checked
                          ? 'border-emerald-200 bg-emerald-50/40 text-stone-500 line-through'
                          : 'border-stone-200 bg-stone-50/40 text-stone-800 hover:border-[#0F4C45]/40'
                      }`}
                    >
                      {checked ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                      )}
                      <div className="flex-1">
                        <div className="font-medium">{item.label}</div>
                        {item.note && (
                          <div className="mt-0.5 text-[11px] text-amber-800 no-underline">
                            {item.note}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
