import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Search } from 'lucide-react';
import {
  IMMIGRATION_OFFICES,
  type ImmigrationOffice,
  type ImmigrationRegion,
} from '../data/immigrationOffices';

const REGIONS: ('Tous' | ImmigrationRegion)[] = [
  'Tous',
  'Centre & Bangkok',
  'Nord',
  'Sud & Îles',
  'Est',
  'Nord-Est (Isan)',
];

export default function ImmigrationMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.CircleMarker>>({});

  const [selectedRegion, setSelectedRegion] = useState<'Tous' | ImmigrationRegion>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('bkk-laksi');

  const filteredOffices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return IMMIGRATION_OFFICES.filter((o) => {
      const matchesRegion = selectedRegion === 'Tous' || o.region === selectedRegion;
      const matchesSearch =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q);
      return matchesRegion && matchesSearch;
    });
  }, [selectedRegion, searchQuery]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.2, 100.8],
      zoom: 6,
      scrollWheelZoom: true,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
      }
    ).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers with filteredOffices & selectedId
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    filteredOffices.forEach((office) => {
      const isSelected = office.id === selectedId;
      const marker = L.circleMarker([office.lat, office.lng], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#B45309' : '#0B3833',
        weight: isSelected ? 3 : 2,
        fillColor: isSelected ? '#F59E0B' : '#0F4C45',
        fillOpacity: 0.9,
      }).addTo(map);

      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`;
      marker.bindPopup(
        `<div style="min-width:200px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#0F4C45;margin-bottom:4px;">${office.name}</div>
          <div style="font-size:11px;color:#44403c;margin-bottom:4px;">${office.address}</div>
          <div style="font-size:11px;color:#78716c;margin-bottom:6px;">🕒 ${office.hours}</div>
          ${office.note ? `<div style="font-size:11px;color:#92400e;background:#fffbeb;padding:4px 6px;border-radius:6px;margin-bottom:6px;">${office.note}</div>` : ''}
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:600;color:#0F4C45;text-decoration:underline;">Ouvrir dans Google Maps →</a>
        </div>`
      );

      marker.on('click', () => {
        setSelectedId(office.id);
      });

      markersRef.current[office.id] = marker;
    });
  }, [filteredOffices, selectedId]);

  const handleSelectOffice = (office: ImmigrationOffice) => {
    setSelectedId(office.id);
    const map = mapRef.current;
    const marker = markersRef.current[office.id];
    if (map) {
      map.setView([office.lat, office.lng], 12, { animate: true });
    }
    if (marker) {
      marker.openPopup();
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#0F4C45]" />
            <h3 className="text-base font-semibold text-stone-900">
              Carte des bureaux d’immigration en Thaïlande ({filteredOffices.length})
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">
            Cliquez sur un marqueur ou une ville pour localiser le bureau et ouvrir l’itinéraire
            Google Maps.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une ville (Chiang Mai, Phuket...)"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-xs text-stone-800 focus:border-[#0F4C45] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Region Filters */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {REGIONS.map((region) => {
          const active = selectedRegion === region;
          return (
            <button
              key={region}
              type="button"
              onClick={() => setSelectedRegion(region)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-[#0F4C45] text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {region}
            </button>
          );
        })}
      </div>

      {/* Map + List */}
      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div
            ref={mapContainerRef}
            className="h-[380px] w-full overflow-hidden rounded-xl border border-stone-200 z-0"
          />
        </div>

        <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1 lg:col-span-2">
          {filteredOffices.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-xs text-stone-500">
              Aucun bureau trouvé pour cette recherche.
            </div>
          ) : (
            filteredOffices.map((office) => {
              const isSelected = office.id === selectedId;
              const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`;
              return (
                <div
                  key={office.id}
                  onClick={() => handleSelectOffice(office)}
                  className={`cursor-pointer rounded-xl border p-3 transition ${
                    isSelected
                      ? 'border-[#0F4C45] bg-emerald-50/50'
                      : 'border-stone-200 bg-stone-50/50 hover:border-[#0F4C45]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-stone-900">{office.name}</div>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-stone-600 ring-1 ring-stone-200">
                      {office.region}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-stone-600">{office.address}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-stone-500">{office.hours}</span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-medium text-[#0F4C45] hover:underline"
                    >
                      <span>Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
