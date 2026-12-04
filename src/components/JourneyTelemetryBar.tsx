import React from 'react';
import { ChevronLeft, ChevronRight, Play, Square } from 'lucide-react';
import { Language, MetroLine, MetroStation } from '../types/peth';
import { UI_COPY } from '../utils/i18n';
import { formatCountdown } from '../utils/transitEngine';

interface JourneyTelemetryBarProps {
  language: Language;
  line: MetroLine;
  stations: MetroStation[];
  currentStation: MetroStation;
  nextStation: MetroStation;
  destinationId: string;
  etaSeconds: number;
  totalSegmentSeconds: number;
  distanceToNextM: number | null;
  speedKmh: number | null;
  demoPlaying: boolean;
  demoSpeed: 1 | 4;
  canPrevSegment: boolean;
  canNextSegment: boolean;
  onPrevSegment: () => void;
  onNextSegment: () => void;
  onChangeDestination: (id: string) => void;
  onManualStopSelect: (stationId: string) => void;
  onToggleDemo: () => void;
  onToggleDemoSpeed: () => void;
}

export const JourneyTelemetryBar: React.FC<JourneyTelemetryBarProps> = ({
  language,
  line,
  stations,
  currentStation,
  nextStation,
  destinationId,
  etaSeconds,
  totalSegmentSeconds,
  distanceToNextM,
  speedKmh,
  demoPlaying,
  demoSpeed,
  canPrevSegment,
  canNextSegment,
  onPrevSegment,
  onNextSegment,
  onChangeDestination,
  onManualStopSelect,
  onToggleDemo,
  onToggleDemoSpeed,
}) => {
  const copy = UI_COPY[language];
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, etaSeconds / Math.max(1, totalSegmentSeconds)));
  const dashOffset = circumference * (1 - ratio);

  const distanceLabel =
    distanceToNextM !== null
      ? distanceToNextM >= 1000
        ? `${(distanceToNextM / 1000).toFixed(2)} km`
        : `${Math.round(distanceToNextM)} m`
      : 'Timetable';

  const speedLabel =
    speedKmh !== null ? `${speedKmh} km/h` : demoPlaying ? `Demo ${demoSpeed}x` : 'Ready';

  return (
    <section
      aria-label="Trip progress and controls"
      className="rounded-2xl border border-white/10 bg-[#101624] p-5 space-y-4"
    >
      {/* Top Row: Stop Progress + SVG ETA Ring */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-400">
            {copy.currentStop}:{' '}
            <span className="font-medium text-slate-200">{currentStation.name[language]}</span>
          </p>
          <h2 className="mt-0.5 truncate text-lg font-bold text-white">
            {copy.nextStop}: {nextStation.name[language]}
          </h2>
          <p className="mt-1 font-mono-tabular text-xs text-slate-400">
            {distanceLabel} <span aria-hidden="true">·</span> {speedLabel}
          </p>
        </div>

        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
            <circle
              cx="30"
              cy="30"
              r={radius}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="4"
              fill="none"
            />
            <circle
              cx="30"
              cy="30"
              r={radius}
              stroke={line.color}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <span className="font-mono-tabular absolute text-[11px] font-bold text-white">
            {formatCountdown(etaSeconds)}
          </span>
        </div>
      </div>

      {/* Stop Selectors */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-400">
          <span className="mb-1.5 block font-medium">{copy.manualCorrection}</span>
          <select
            value={currentStation.id}
            onChange={(e) => onManualStopSelect(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#090D16] px-3 text-sm text-white focus:border-white/30 focus:outline-none"
          >
            {stations.map((st) => {
              const isPassThrough =
                st.status === 'closed_passthrough' ||
                (line.id === 'pink' && st.id === 'shivaji_nagar');
              return (
                <option key={st.id} value={st.id}>
                  {st.name[language]} {isPassThrough ? '(Pass-through)' : ''}
                </option>
              );
            })}
          </select>
        </label>

        <label className="block text-xs text-slate-400">
          <span className="mb-1.5 block font-medium">{copy.destinationLabel}</span>
          <select
            value={destinationId}
            onChange={(e) => onChangeDestination(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#090D16] px-3 text-sm text-white focus:border-white/30 focus:outline-none"
          >
            {stations.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name[language]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Demo Ride & Stop Stepping Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDemo}
            className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap ${
              demoPlaying
                ? 'bg-amber-600 hover:bg-amber-500'
                : 'border border-white/15 bg-slate-900 hover:bg-slate-800'
            }`}
          >
            {demoPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{demoPlaying ? copy.stopDemo : copy.demoRide}</span>
          </button>
          <button
            type="button"
            onClick={onToggleDemoSpeed}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/15 bg-slate-900 px-3 font-mono-tabular text-xs font-semibold text-slate-200 transition hover:bg-slate-800 cursor-pointer"
            title="Toggle simulation speed"
          >
            {demoSpeed}x
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevSegment}
            disabled={!canPrevSegment}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-200 transition hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            aria-label="Previous station segment"
            title="Previous stop"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNextSegment}
            disabled={!canNextSegment}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-200 transition hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            aria-label="Next station segment"
            title="Next stop"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
