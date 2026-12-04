import React from 'react';
import {
  ArrowRightLeft,
  Clock,
  Compass,
  DoorOpen,
  Landmark,
  TrainFront,
} from 'lucide-react';
import {
  Language,
  LineId,
  MetroLine,
  MetroStation,
  SegmentPack,
} from '../types/peth';
import { UI_COPY } from '../utils/i18n';
import { LINE_BY_ID } from '../utils/transitEngine';

interface StationViewProps {
  language: Language;
  line: MetroLine;
  station: MetroStation;
  nextStation: MetroStation | null;
  pack: SegmentPack | null;
  etaToDepartureSec: number;
  onSelectLine: (lineId: LineId) => void;
  onBoardTrain: () => void;
  onExploreAround: () => void;
}

export const StationView: React.FC<StationViewProps> = ({
  language,
  line,
  station,
  nextStation,
  pack,
  etaToDepartureSec,
  onSelectLine,
  onBoardTrain,
  onExploreAround,
}) => {
  const copy = UI_COPY[language];
  const isDistrictCourt = station.id === 'district_court';
  const previewFact = pack?.facts?.[0];
  const mins = Math.max(1, Math.ceil(etaToDepartureSec / 60));

  return (
    <section
      aria-label="Station pre-boarding mode"
      className="animate__animated animate__fadeIn animate__faster space-y-3"
    >
      {/* Bold Line-Themed Station Header */}
      <div
        className="rounded-3xl border-2 bg-[#141B29] p-4 shadow-xl"
        style={{ borderColor: line.color }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: line.color }}
            />
            <span>{line.name[language]}</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              station.status === 'open'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {station.status === 'open'
              ? 'Operational'
              : station.status === 'closed_passthrough'
              ? 'Upcoming Pass-Through'
              : 'Proposed Preview'}
          </span>
        </div>

        <h2 className="mt-3 text-xl font-extrabold text-white">{station.name[language]}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
          <Landmark className="h-3.5 w-3.5 shrink-0" style={{ color: line.color }} />
          <span>{station.nearbyLandmark[language]}</span>
        </p>

        {/* Timetable Departure Countdown */}
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/85 p-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5" style={{ color: line.color }} />
            <div>
              <p className="text-xs font-semibold text-white">
                Next Train in ~{mins} min
              </p>
              <p className="text-[11px] text-slate-400">
                Timetable estimate · {nextStation ? `Next: ${nextStation.name[language]}` : 'Terminus'}
              </p>
            </div>
          </div>
          <span className="font-mono-tabular rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
            {station.elevated ? 'Elevated' : 'Underground'}
          </span>
        </div>

        {/* Platform / Exits */}
        <div className="mt-3 rounded-2xl border border-white/10 bg-slate-900/60 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <DoorOpen className="h-4 w-4 text-sky-300" />
            <span>Station Exits & Access</span>
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {station.exits.map((ex) => (
              <li key={ex} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>{ex}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Primary Board Train CTA */}
        <button
          type="button"
          onClick={onBoardTrain}
          className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 cursor-pointer"
          style={{ backgroundColor: line.color }}
        >
          <TrainFront className="h-4 w-4" />
          <span>{copy.boardCta}</span>
        </button>
      </div>

      {/* District Court 3-Line Interchange Spotlight */}
      {(isDistrictCourt || station.interchangeLines.length > 1) && (
        <div className="rounded-2xl border border-white/15 bg-[#141B29] p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
            <ArrowRightLeft className="h-4 w-4 text-sky-300" />
            <span>
              {isDistrictCourt
                ? 'District Court — 3-Line Interchange Hub'
                : 'Metro Interchange Connection'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            {isDistrictCourt
              ? 'Transfer seamlessly across elevated Pink & Aqua platforms and the 33m underground Purple concourse. Exit B leads toward Metro Bhavan.'
              : 'Tap any connected line below to preview its corridor.'}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(['pink', 'purple', 'aqua'] as LineId[]).map((lid) => {
              const l = LINE_BY_ID[lid];
              const isSelected = lid === line.id;
              return (
                <button
                  key={lid}
                  type="button"
                  onClick={() => onSelectLine(lid)}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border p-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/90 text-white'
                      : 'border-white/10 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                  }`}
                  style={isSelected ? { borderColor: l.color } : undefined}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: l.color }}
                    />
                    <span>{l.shortName}</span>
                  </div>
                  <span className="mt-0.5 text-[10px] text-slate-400">
                    {lid === 'purple' ? 'Underground' : 'Elevated'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* What's Around This Station Preview */}
      <div className="rounded-2xl border border-white/10 bg-[#141B29] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Compass className="h-4 w-4" style={{ color: line.color }} />
            <span>What&apos;s Around This Station</span>
          </div>
          <button
            type="button"
            onClick={onExploreAround}
            className="min-h-[36px] rounded-full border border-white/20 bg-slate-900 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
          >
            Open Exit Guide →
          </button>
        </div>
        {previewFact && (
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {previewFact.text[language]}
          </p>
        )}
      </div>
    </section>
  );
};
