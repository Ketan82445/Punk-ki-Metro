import React from 'react';
import {
  Gauge,
  MapPin,
  Play,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react';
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
  isObservedTiming: boolean;
  observedCount: number;
  demoPlaying: boolean;
  demoSpeed: 1 | 4;
  autoDetect: boolean;
  onChangeDestination: (id: string) => void;
  onManualStopSelect: (stationId: string) => void;
  onToggleDemo: () => void;
  onToggleDemoSpeed: () => void;
  onToggleAutoDetect: () => void;
  onLogHopNow: () => void;
  onResetObserved: () => void;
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
  isObservedTiming,
  observedCount,
  demoPlaying,
  demoSpeed,
  autoDetect,
  onChangeDestination,
  onManualStopSelect,
  onToggleDemo,
  onToggleDemoSpeed,
  onToggleAutoDetect,
  onLogHopNow,
  onResetObserved,
}) => {
  const copy = UI_COPY[language];
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, etaSeconds / Math.max(1, totalSegmentSeconds)));
  const dashOffset = circumference * (1 - ratio);

  return (
    <section aria-label="Trip telemetry and controls" className="space-y-3">
      {/* Current & Next Stop + Animated SVG Countdown Ring */}
      <div className="rounded-2xl border border-white/10 bg-[#141B29] p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>{copy.currentStop}:</span>
              <span className="truncate font-semibold text-slate-200">
                {currentStation.name[language]}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: line.color }}
              />
              <span className="truncate text-sm font-bold text-white">
                {copy.nextStop}: {nextStation.name[language]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <MapPin className="h-3 w-3 text-sky-300" />
                {distanceToNextM !== null
                  ? distanceToNextM >= 1000
                    ? `${(distanceToNextM / 1000).toFixed(2)} km`
                    : `${Math.round(distanceToNextM)} m`
                  : 'Timetable'}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <Gauge className="h-3 w-3 text-emerald-300" />
                {speedKmh !== null ? `${speedKmh} km/h` : demoPlaying ? `${demoSpeed}x Sim` : '0 km/h'}
              </span>
              {isObservedTiming && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Calibrated Hop
                </span>
              )}
            </div>
          </div>

          {/* Animated SVG Countdown Ring */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={radius}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="5"
                fill="none"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                stroke={line.color}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="font-mono-tabular absolute text-xs font-bold text-white">
              {formatCountdown(etaSeconds)}
            </span>
          </div>
        </div>

        {/* Destination Picker + Manual Stop Correction */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="block text-[11px] text-slate-400">
            <span className="mb-1 block font-semibold">{copy.destinationLabel}</span>
            <select
              value={destinationId}
              onChange={(e) => onChangeDestination(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 text-xs font-medium text-white focus:border-white/40 focus:outline-none"
            >
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name[language]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[11px] text-slate-400">
            <span className="mb-1 block font-semibold">{copy.manualCorrection}</span>
            <select
              value={currentStation.id}
              onChange={(e) => onManualStopSelect(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 text-xs font-medium text-white focus:border-white/40 focus:outline-none"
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
        </div>

        {/* Simulator Demo Ride + Outbound Hop Logger */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDemo}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white cursor-pointer ${
                demoPlaying ? 'bg-amber-600' : 'border border-white/20 bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {demoPlaying ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{demoPlaying ? 'Stop Sim' : copy.demoRide}</span>
            </button>
            <button
              type="button"
              onClick={onToggleDemoSpeed}
              className="min-h-[36px] rounded-full border border-white/15 bg-slate-900 px-2.5 font-mono-tabular text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {demoSpeed}x
            </button>
            <button
              type="button"
              onClick={onToggleAutoDetect}
              className={`min-h-[36px] rounded-full border px-2.5 text-[11px] font-semibold cursor-pointer ${
                autoDetect
                  ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-300'
                  : 'border-white/15 bg-slate-900 text-slate-400'
              }`}
            >
              Auto-Mode {autoDetect ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onLogHopNow}
              className="flex min-h-[36px] items-center gap-1 rounded-full border border-white/15 bg-slate-900 px-2.5 text-[11px] font-medium text-sky-300 hover:bg-slate-800 cursor-pointer"
              title="Record actual stop arrival time for return trip ETA calibration"
            >
              <Timer className="h-3 w-3" />
              <span>Log Hop ({observedCount})</span>
            </button>
            {observedCount > 0 && (
              <button
                type="button"
                onClick={onResetObserved}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 cursor-pointer"
                title="Reset observed timings"
                aria-label="Reset observed timings"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
