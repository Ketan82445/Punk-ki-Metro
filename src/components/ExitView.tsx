import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Navigation,
  Search,
  Volume2,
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
  serverAvailable: boolean;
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
  serverAvailable,
  onSpeakSummary,
}) => {
  const isSparseOuter =
    station.id.startsWith('maan_') || station.id.startsWith('hinjawadi_phase_2');
  const [radiusMeters, setRadiusMeters] = useState<number>(isSparseOuter ? 1000 : 500);
  const [category, setCategory] = useState<string>('Heritage');
  const [customQuery, setCustomQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [nearbyData, setNearbyData] = useState<NearbyResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const heritageFact = pack?.facts?.[0];

  const buildStationFallback = useCallback(
    (cat: string, rad: number): NearbyResponse => ({
      summary: `${station.name[language]} opens directly near ${station.nearbyLandmark[language]}. Main exits: ${station.exits.join(', ')}.`,
      places: [
        {
          name: station.nearbyLandmark[language],
          category: cat,
          distanceText: `Within ${rad}m`,
          walkMinutes: 4,
          openStatus: 'Station Area Highlight',
          whyRelevant: station.exits[0] || 'Closest landmark from station exit.',
          mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}&travelmode=walking`,
          placeId: '',
        },
      ],
      groundingSources: [],
      modelUsed: 'station-guide',
      latencyMs: 0,
      cached: true,
    }),
    [language, station]
  );

  const fetchNearby = useCallback(
    async (queryOverride?: string) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }

      if (forceOffline || !serverAvailable) {
        setLoading(false);
        setNearbyData(buildStationFallback(category, radiusMeters));
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      const timer = window.setTimeout(() => controller.abort(), 12000);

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
        if (!controller.signal.aborted) {
          setNearbyData(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setNearbyData(buildStationFallback(category, radiusMeters));
        }
      } finally {
        window.clearTimeout(timer);
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [
      buildStationFallback,
      category,
      customQuery,
      forceOffline,
      language,
      radiusMeters,
      serverAvailable,
      station,
    ]
  );

  useEffect(() => {
    setRadiusMeters(isSparseOuter ? 1000 : 500);
  }, [isSparseOuter]);

  useEffect(() => {
    void fetchNearby();
    return () => {
      abortRef.current?.abort();
    };
  }, [station.id, radiusMeters, category, forceOffline, serverAvailable, language]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section aria-label="Exit nearby guide" className="space-y-4">
      {/* Station Exit Header */}
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
        <p className="text-xs text-slate-400">
          Exit Guide <span aria-hidden="true">·</span> {station.exits[0] || 'Main Exit'}
        </p>
        <h2 className="mt-1.5 text-2xl font-bold text-white">
          Around {station.name[language]}
        </h2>

        {heritageFact && (
          <div className="mt-4 border-t border-white/[0.08] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-300">Neighborhood Heritage</span>
              <a
                href={heritageFact.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sky-300 hover:underline"
              >
                <span>{heritageFact.sourceTitle}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {heritageFact.text[language]}
            </p>
          </div>
        )}
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">Walking distance</span>
          <div className="inline-flex rounded-xl bg-[#090D16] p-1">
            {RADII.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusMeters(r)}
                className={`min-h-[36px] rounded-lg px-3 font-mono-tabular text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  radiusMeters === r ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
                style={radiusMeters === r ? { backgroundColor: line.color } : undefined}
              >
                {r >= 1000 ? `${r / 1000} km` : `${r} m`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'border-white/25 bg-slate-800 text-white'
                  : 'border-white/[0.08] bg-[#090D16] text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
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
            placeholder="Search coffee, vegetarian lunch, pharmacy..."
            className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#090D16] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: line.color }}
          >
            <Search className="h-4 w-4" />
            <span>Find</span>
          </button>
        </form>
      </div>

      {/* Results */}
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5 space-y-4">
        {loading ? (
          <div className="space-y-3 py-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
            <div className="h-14 w-full animate-pulse rounded-xl bg-white/[0.06]" />
            <div className="h-14 w-full animate-pulse rounded-xl bg-white/[0.06]" />
          </div>
        ) : nearbyData ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  {nearbyData.cached ? 'Station Area Guide' : 'Google Maps Orientation'}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-200">
                  {nearbyData.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSpeakSummary(nearbyData.summary)}
                className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 text-xs font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
              </button>
            </div>

            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {nearbyData.places.map((place, idx) => (
                <div
                  key={`${place.name}-${idx}`}
                  className="flex items-start justify-between gap-4 py-3.5 first:pt-3.5 last:pb-0"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white">{place.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {place.category} <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono-tabular">{place.distanceText}</span>{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono-tabular">{place.walkMinutes} min walk</span>
                      {place.openStatus ? (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> {place.openStatus}
                        </>
                      ) : null}
                    </p>
                    {place.whyRelevant && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {place.whyRelevant}
                      </p>
                    )}
                  </div>

                  <a
                    href={place.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white transition hover:opacity-90 whitespace-nowrap"
                    style={{ backgroundColor: line.color }}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Walk</span>
                  </a>
                </div>
              ))}
            </div>

            {nearbyData.groundingSources.length > 0 && (
              <div className="border-t border-white/[0.08] pt-3">
                <p className="text-xs text-slate-400 mb-2">Google Maps Sources</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {nearbyData.groundingSources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-300 hover:underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
};
