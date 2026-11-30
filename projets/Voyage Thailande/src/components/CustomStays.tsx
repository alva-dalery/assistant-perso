import { useEffect, useState } from 'react';
import { BedDouble, ExternalLink, MapPin, Plus, Trash2 } from 'lucide-react';

export interface CustomStay {
  id: string;
  name: string;
  city: string;
  checkIn: string;
  checkOut: string;
  totalEur: number;
  roomType: string;
  address: string;
  freeCancelUntil: string;
  notes: string;
}

const STORAGE_STAYS_KEY = 'thailande-2026-custom-stays-v1';

function computeNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn).getTime();
  const end = new Date(checkOut).getTime();
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export default function CustomStays() {
  const [stays, setStays] = useState<CustomStay[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STAYS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Chiang Mai');
  const [checkIn, setCheckIn] = useState('2026-12-13');
  const [checkOut, setCheckOut] = useState('2026-12-20');
  const [totalEur, setTotalEur] = useState('');
  const [roomType, setRoomType] = useState('Chambre privée');
  const [address, setAddress] = useState('');
  const [freeCancelUntil, setFreeCancelUntil] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STAYS_KEY, JSON.stringify(stays));
    } catch {
      // ignore storage errors
    }
  }, [stays]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return;
    const parsedTotal = parseFloat(totalEur.replace(',', '.')) || 0;
    const newStay: CustomStay = {
      id: `stay-${Date.now()}`,
      name: name.trim(),
      city: city.trim(),
      checkIn,
      checkOut,
      totalEur: parsedTotal,
      roomType: roomType.trim() || 'Chambre privée',
      address: address.trim(),
      freeCancelUntil: freeCancelUntil.trim(),
      notes: notes.trim(),
    };
    setStays((prev) => [...prev, newStay]);
    setName('');
    setTotalEur('');
    setAddress('');
    setFreeCancelUntil('');
    setNotes('');
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    setStays((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-[#0F4C45]" />
            <h3 className="text-lg font-semibold text-stone-900">
              Mes prochains hébergements ({stays.length})
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">
            Ajoutez vos prochaines étapes (ex. Chiang Mai, Pai, Sud…) avec calcul automatique du
            tarif par nuit.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#0B3833]"
        >
          <Plus className="h-4 w-4" />
          <span>{showForm ? 'Fermer' : 'Ajouter un hébergement'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="mt-4 grid gap-3 rounded-xl border border-stone-200 bg-[#FAF7F2] p-4 sm:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-medium text-stone-700">Nom de l’hôtel *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Baan Chiang Maan"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Ville / Île *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex: Chiang Mai"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Arrivée</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Départ</label>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Montant total (€)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={totalEur}
              onChange={(e) => setTotalEur(e.target.value)}
              placeholder="Ex: 91.50"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Type de chambre</label>
            <input
              type="text"
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              placeholder="Ex: Chambre privée / Lower bunk"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Annulation gratuite jusqu’au
            </label>
            <input
              type="text"
              value={freeCancelUntil}
              onChange={(e) => setFreeCancelUntil(e.target.value)}
              placeholder="Ex: 10 déc. 2026"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Adresse (optionnel)</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex: 61/1-2 Si Phum, Chiang Mai"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-700">Notes (N° résa, code…)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Agoda #..., demander chambre calme"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B3833]"
            >
              Enregistrer cet hébergement
            </button>
          </div>
        </form>
      )}

      {stays.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-stone-200 bg-stone-50/70 p-5 text-center text-xs text-stone-500">
          Aucun autre hébergement enregistré pour l’instant après le 13 décembre.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {stays.map((stay) => {
            const nights = computeNights(stay.checkIn, stay.checkOut);
            const perNight =
              nights > 0 && stay.totalEur > 0 ? (stay.totalEur / nights).toFixed(2) : null;
            const mapsQuery = encodeURIComponent(
              stay.address ? `${stay.name} ${stay.address}` : `${stay.name} ${stay.city} Thailand`
            );
            return (
              <div
                key={stay.id}
                className="rounded-xl border border-stone-200 bg-stone-50/60 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#0F4C45]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F4C45]">
                        {stay.city}
                      </span>
                      <span className="text-xs text-stone-500">
                        {stay.checkIn} → {stay.checkOut}
                        {nights > 0 ? ` (${nights} nuits)` : ''}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-base font-bold text-stone-900">{stay.name}</h4>
                    <p className="text-xs text-stone-600">{stay.roomType}</p>
                    {stay.address && (
                      <p className="mt-1 text-xs text-stone-500">{stay.address}</p>
                    )}
                    {stay.freeCancelUntil && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        Annulation gratuite jusqu’au {stay.freeCancelUntil}
                      </p>
                    )}
                    {stay.notes && (
                      <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-xs text-stone-700 ring-1 ring-stone-200">
                        {stay.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {stay.totalEur > 0 && (
                      <div className="text-right">
                        <div className="text-lg font-bold text-[#0F4C45]">
                          {stay.totalEur.toFixed(2).replace('.', ',')} €
                        </div>
                        {perNight && (
                          <div className="text-xs font-medium text-stone-700">
                            soit {perNight.replace('.', ',')} € / nuit
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-[#0F4C45] ring-1 ring-stone-200 hover:bg-emerald-50"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Google Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(stay.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
