import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  Navigation,
  Search,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {
  Language,
  MetroLine,
  MetroStation,
  NearbyResponse,
  SegmentPack,
} from '../types/peth';

interface ExitViewProps {
  language: Language;
  line: MetroLine;
  station: MetroStation;
  pack: SegmentPack | null;
  forceOffline: boolean;
  onSpeakSummary: (text: string) => void;
}

const RADII = [200, 500, 1000, 2000] as const;
const CATEGORIES = [
  'Heritage',
  'Food',
  'ATM',
  'Hospital',
  'Bus/Auto',
  'Parks',
  'Shopping',
] as const;

export const ExitView: React.FC<ExitViewProps> = ({
  language,
  line,
  station,
  pack,
  forceOffline,
  onSpeakSummary,
}) => {
  const isSparseOuter =
    station.id.startsWith('maan_') || station.id.startsWith('hinjawadi_phase_2');
  const [radiusMeters, setRadiusMeters] = useState<number>(isSparseOuter ? 1000 : 500);
  const [category, setCategory] = useState<string>('Heritage');
  const [customQuery, setCustomQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [nearbyData, setNearbyData] = useState<NearbyResponse | null>(null);

  const heritageFact = pack?.facts?.[0];

  const fetchNearby = useCallback(
    async (queryOverride?: string) => {
      if (forceOffline) {
        setNearbyData({
          summary: `${station.name[language]} — ${station.nearbyLandmark[language]}. Exits: ${station.exits.join(', ')}.`,
          places: [
            {
              name: station.nearbyLandmark[language],
              category,
              distanceText: `Within ${radiusMeters}m`,
              walkMinutes: 4,
              openStatus: 'Cached Station Guide',
              whyRelevant: station.exits[0] || 'Nearest landmark from offline station pack.',
              mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}&travelmode=walking`,
              placeId: '',
            },
          ],
          groundingSources: [],
          modelUsed: 'offline-station-pack',
          latencyMs: 0,
          cached: true,
        });
        return;
      }

      setLoading(true);
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 7000);
      try {
        const resp = await fetch('/api/nearby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            stationId: station.id,
            stationName: station.name.en,
            lat: station.lat,
            lng: station.lng,
            radiusMeters,
            category,
            language,
            customQuery: queryOverride ?? customQuery,
          }),
        });
        if (!resp.ok) throw new Error('Nearby API returned non-OK');
        const data = (await resp.json()) as NearbyResponse;
        setNearbyData(data);
        if (data.summary) {
          onSpeakSummary(data.summary);
        }
      } catch {
        setNearbyData({
          summary: `${station.name[language]} — ${station.nearbyLandmark[language]}.`,
          places: [
            {
              name: station.nearbyLandmark[language],
              category,
              distanceText: `~${radiusMeters}m`,
              walkMinutes: 5,
              openStatus: 'Cached Station Guide (Offline)',
              whyRelevant: station.exits.join(' · '),
              mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}&travelmode=walking`,
              placeId: '',
            },
          ],
          groundingSources: [],
          modelUsed: 'offline-fallback',
          latencyMs: 0,
          cached: true,
        });
      } finally {
        window.clearTimeout(timer);
        setLoading(false);
      }
    },
    [
      category,
      customQuery,
      forceOffline,
      language,
      onSpeakSummary,
      radiusMeters,
      station,
    ]
  );

  useEffect(() => {
    setRadiusMeters(isSparseOuter ? 1000 : 500);
  }, [isSparseOuter]);

  useEffect(() => {
    void fetchNearby();
  }, [station.id, radiusMeters, category]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section
      aria-label="Exit nearby explorer"
      className="animate__animated animate__fadeIn animate__faster space-y-3"
    >
      {/* Header + Verified Neighborhood Heritage Card */}
      <div
        className="rounded-3xl border-2 bg-[#141B29] p-4 shadow-xl"
        style={{ borderColor: line.color }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Compass className="h-4 w-4" style={{ color: line.color }} />
            <span>Exit Guide</span>
          </span>
          <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
            {station.exits[0] || 'Main Exit'}
          </span>
        </div>
        <h2 className="mt-1.5 text-xl font-extrabold text-white">
          Around {station.name[language]}
        </h2>

        {heritageFact && (
          <div className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-950/20 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Landmark className="h-3.5 w-3.5" />
                <span>Then vs Now · Neighborhood Heritage</span>
              </span>
              <a
                href={heritageFact.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
              >
                <span>{heritageFact.sourceTitle}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              {heritageFact.text[language]}
            </p>
          </div>
        )}
      </div>

      {/* Radius & Category Filter Controls */}
      <div className="rounded-2xl border border-white/10 bg-[#141B29] p-3.5 space-y-3">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Walking Radius
          </p>
          <div className="flex flex-wrap gap-2">
            {RADII.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusMeters(r)}
                className={`min-h-[38px] rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                  radiusMeters === r
                    ? 'text-white shadow'
                    : 'border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
                style={radiusMeters === r ? { backgroundColor: line.color } : undefined}
              >
                {r >= 1000 ? `${r / 1000} km` : `${r} m`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Category
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                  category === cat
                    ? 'bg-sky-600 text-white shadow'
                    : 'border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchNearby(customQuery);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) e.stopPropagation();
            }}
            placeholder="e.g. Vegetarian lunch near me / Walk to Metro Bhavan"
            className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: line.color }}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Find</span>
          </button>
        </form>
      </div>

      {/* Spoken Orientation Summary + Place Cards */}
      <div className="space-y-2.5">
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-[#141B29] p-4 text-xs text-slate-300">
            Finding verified {category} places within {radiusMeters}m via Google Maps grounding...
          </div>
        )}

        {nearbyData && !loading && (
          <>
            <div className="rounded-2xl border border-white/15 bg-[#141B29] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                  {nearbyData.cached ? (
                    <>
                      <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                      <span>Cached Station Guide (Offline)</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Maps-Grounded Orientation</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => onSpeakSummary(nearbyData.summary)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-white/20 bg-slate-900 px-3 text-xs text-slate-100 hover:bg-slate-800 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Speak</span>
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">{nearbyData.summary}</p>
            </div>

            {nearbyData.places.map((place, idx) => (
              <div
                key={`${place.name}-${idx}`}
                className="rounded-2xl border border-white/10 bg-[#141B29] p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-white">{place.name}</h3>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {place.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{place.whyRelevant}</p>
                  </div>

                  <a
                    href={place.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white shadow"
                    style={{ backgroundColor: line.color }}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Walk</span>
                  </a>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1">
                    <MapPin className="h-3 w-3 text-sky-300" />
                    {place.distanceText} · {place.walkMinutes} min walk
                  </span>
                  <span className="rounded-full bg-slate-900 px-2.5 py-1 text-emerald-300">
                    {place.openStatus}
                  </span>
                </div>
              </div>
            ))}

            {nearbyData.groundingSources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {nearbyData.groundingSources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900 px-3 py-1 text-[11px] text-sky-300 hover:bg-slate-800"
                  >
                    <span>{src.title}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
