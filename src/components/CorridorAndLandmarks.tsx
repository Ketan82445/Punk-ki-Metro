import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Landmark, Mountain } from 'lucide-react';
import { LandmarkItem, Language, MetroLine, MetroStation } from '../types/peth';
import { UI_COPY } from '../utils/i18n';

interface CorridorAndLandmarksProps {
  language: Language;
  line: MetroLine;
  stations: MetroStation[];
  currentStationId: string;
  nextStationId: string;
  landmarks: LandmarkItem[];
  onSelectStation: (stationId: string) => void;
  onOpenSkyline: () => void;
}

export const CorridorAndLandmarks: React.FC<CorridorAndLandmarksProps> = ({
  language,
  line,
  stations,
  currentStationId,
  nextStationId,
  landmarks,
  onSelectStation,
  onOpenSkyline,
}) => {
  const copy = UI_COPY[language];
  const [stopsExpanded, setStopsExpanded] = useState(true);
  const [landmarksOpen, setLandmarksOpen] = useState(false);

  return (
    <div className="space-y-4">
      {/* Interactive Route Stops */}
      <section
        aria-label="Route stops"
        className="rounded-2xl border border-white/10 bg-[#101624] p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">{copy.corridorStops}</h2>
            <p className="text-xs text-slate-400">
              {line.name[language]} <span aria-hidden="true">·</span> {stations.length} stops
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStopsExpanded((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#090D16] text-slate-300 transition hover:bg-slate-800 cursor-pointer"
            aria-label={stopsExpanded ? 'Collapse route stops' : 'Expand route stops'}
          >
            {stopsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {stopsExpanded && (
          <div className="mt-4 max-h-[300px] overflow-y-auto pr-1 space-y-1">
            {stations.map((st, idx) => {
              const isCurrent = st.id === currentStationId;
              const isNext = st.id === nextStationId;
              const isPassThrough =
                st.status === 'closed_passthrough' ||
                (line.id === 'pink' && st.id === 'shivaji_nagar');

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectStation(st.id)}
                  className={`flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                    isCurrent
                      ? 'bg-white/[0.08] font-semibold text-white'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                        isCurrent
                          ? 'border-transparent'
                          : isNext
                          ? 'border-sky-400 bg-sky-400/30'
                          : 'border-slate-600 bg-transparent'
                      }`}
                      style={isCurrent ? { backgroundColor: line.color } : undefined}
                    />
                    <span className="font-mono-tabular text-[11px] text-slate-500 w-5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{st.name[language]}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {isCurrent
                      ? 'Current'
                      : isNext
                      ? 'Next'
                      : isPassThrough
                      ? 'Pass-through'
                      : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Collapsible Pune Landmarks Guide */}
      <section
        aria-label="Pune landmarks guide"
        className="rounded-2xl border border-white/10 bg-[#101624] p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setLandmarksOpen((v) => !v)}
            className="flex flex-1 items-center gap-2 text-left cursor-pointer"
          >
            <Landmark className="h-4 w-4 text-amber-300 shrink-0" />
            <span className="text-sm font-bold text-white">{copy.landmarksPill}</span>
            <span className="text-xs text-slate-400">· {landmarks.length}</span>
            <span className="ml-auto text-slate-400">
              {landmarksOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSkyline}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#090D16] px-3 text-xs font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Mountain className="h-3.5 w-3.5" style={{ color: line.color }} />
            <span>{copy.replayIntro}</span>
          </button>
        </div>

        {landmarksOpen && (
          <div className="mt-4 divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {landmarks.map((lm) => (
              <div key={lm.id} className="py-3 first:pt-3 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{lm.name[language]}</h3>
                  <span className="font-mono-tabular text-[11px] text-amber-300 shrink-0">
                    {lm.eraYear}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {lm.summary[language]}
                </p>
                <a
                  href={lm.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs text-sky-300 hover:underline"
                >
                  <span>{lm.sourceTitle}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
