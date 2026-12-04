import React from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Clock,
  Compass,
  DoorOpen,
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

  const statusText =
    station.status === 'open'
      ? 'Operational'
      : station.status === 'closed_passthrough'
      ? 'Pass-Through'
      : 'Planned Preview';

  return (
    <section aria-label="Station pre-boarding guide" className="space-y-4">
      {/* Main Station Card */}
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: line.color }}
          />
          <span className="font-medium text-slate-200">{line.name[language]}</span>
          <span aria-hidden="true">·</span>
          <span>{station.elevated ? 'Elevated' : 'Underground'}</span>
          <span aria-hidden="true">·</span>
          <span>{statusText}</span>
        </div>

        <h2 className="mt-2.5 text-2xl font-bold text-white">{station.name[language]}</h2>
        <p className="mt-1 text-sm text-slate-300">{station.nearbyLandmark[language]}</p>

        {/* Departure & Next Stop */}
        <div className="mt-5 flex items-center justify-between gap-4 border-y border-white/[0.08] py-3.5">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 shrink-0" style={{ color: line.color }} />
            <div>
              <p className="text-sm font-semibold text-white">
                Next train in ~<span className="font-mono-tabular">{mins}</span> min
              </p>
              <p className="text-xs text-slate-400">
                {nextStation ? `Next stop: ${nextStation.name[language]}` : 'Line terminus'}
              </p>
            </div>
          </div>
        </div>

        {/* Exits */}
        <div className="mt-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <DoorOpen className="h-4 w-4 text-sky-400" />
            <span>Exits &amp; Access</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
            {station.exits.map((ex) => (
              <li key={ex} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                <span>{ex}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Primary Action */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onBoardTrain}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: line.color }}
          >
            <TrainFront className="h-4 w-4" />
            <span>{copy.boardCta}</span>
          </button>
          <button
            type="button"
            onClick={onExploreAround}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-4 text-sm font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Compass className="h-4 w-4 text-slate-400" />
            <span>Exit Guide</span>
          </button>
        </div>
      </div>

      {/* Interchange Spotlight */}
      {(isDistrictCourt || station.interchangeLines.length > 1) && (
        <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ArrowRightLeft className="h-4 w-4 text-sky-400" />
            <span>
              {isDistrictCourt ? 'District Court 3-Line Interchange' : 'Connected Metro Lines'}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {isDistrictCourt
              ? 'Transfer between elevated Pink & Aqua platforms and the 33m underground Purple concourse.'
              : 'Select a connected line below to preview its corridor.'}
          </p>
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {(['pink', 'purple', 'aqua'] as LineId[]).map((lid) => {
              const l = LINE_BY_ID[lid];
              const isSelected = lid === line.id;
              return (
                <button
                  key={lid}
                  type="button"
                  onClick={() => onSelectLine(lid)}
                  className={`flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'border-white/10 bg-[#090D16] text-slate-300 hover:bg-slate-900/80'
                  }`}
                  style={isSelected ? { borderColor: l.color } : undefined}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: l.color }}
                    />
                    <span>{l.shortName}</span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-slate-400">
                    {lid === 'purple' ? 'Underground' : 'Elevated'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Heritage Preview */}
      {previewFact && (
        <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Neighborhood Context</h3>
            <button
              type="button"
              onClick={onExploreAround}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
            >
              <span>Nearby places</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {previewFact.text[language]}
          </p>
        </div>
      )}
    </section>
  );
};
