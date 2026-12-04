import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Landmark,
  Layers,
  WifiOff,
} from 'lucide-react';
import { LandmarkItem, Language, TelemetryLog } from '../types/peth';

interface TelemetryDrawerProps {
  language: Language;
  lineColor: string;
  telemetry: TelemetryLog;
  landmarks: LandmarkItem[];
  onToggleForceOffline: () => void;
  onToggleForceSlow: () => void;
  onReplayIntro: () => void;
}

const LADDER_TIERS = [
  { level: 1 as const, label: '1: Live Grounded + Gemini TTS' },
  { level: 2 as const, label: '2: Live Grounded Text' },
  { level: 3 as const, label: '3: Cached Verified Pack Captions' },
  { level: 4 as const, label: '4: Offline Station Card' },
];

export const TelemetryDrawer: React.FC<TelemetryDrawerProps> = ({
  language,
  lineColor,
  telemetry,
  landmarks,
  onToggleForceOffline,
  onToggleForceSlow,
  onReplayIntro,
}) => {
  const [open, setOpen] = useState(false);
  const [showLandmarks, setShowLandmarks] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-[40px] flex-1 items-center justify-between rounded-xl border border-white/15 bg-[#141B29] px-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Activity className="h-4 w-4" style={{ color: lineColor }} />
            <span>AI &amp; Fallback Telemetry</span>
            <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-emerald-300">
              Tier {telemetry.fallbackLevel}
            </span>
          </span>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setShowLandmarks((v) => !v)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#141B29] px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 cursor-pointer"
        >
          <Landmark className="h-3.5 w-3.5 text-amber-300" />
          <span>Pune Landmarks</span>
        </button>
      </div>

      {showLandmarks && (
        <div className="rounded-2xl border border-white/15 bg-[#141B29] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Pune Heritage Skyline Index</span>
            <button
              type="button"
              onClick={onReplayIntro}
              className="rounded-full border border-white/20 bg-slate-900 px-3 py-1 text-[11px] font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
            >
              Replay 4s Intro
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {landmarks.map((lm) => (
              <div
                key={lm.id}
                className="rounded-xl border border-white/10 bg-slate-900/75 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{lm.name[language]}</span>
                  <span className="text-[10px] text-amber-300">{lm.eraYear}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-300">
                  {lm.summary[language]}
                </p>
                <a
                  href={lm.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-sky-300 hover:underline"
                >
                  <span>{lm.sourceTitle}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {open && (
        <div className="rounded-2xl border border-white/15 bg-[#141B29] p-3.5 text-xs space-y-3">
          {/* 4-Step Fallback Ladder */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-300">
              <Layers className="h-3.5 w-3.5 text-sky-300" />
              <span>4-Step Fallback Ladder</span>
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {LADDER_TIERS.map((tier) => {
                const active = telemetry.fallbackLevel === tier.level;
                return (
                  <div
                    key={tier.level}
                    className={`rounded-xl border px-2.5 py-2 text-[11px] ${
                      active
                        ? 'border-emerald-400/60 bg-emerald-950/35 font-semibold text-emerald-200'
                        : 'border-white/10 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    {tier.label}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Model + Latency + Word Budget Math */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-slate-900/80 p-2.5">
              <span className="text-slate-400">Active Models</span>
              <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                {telemetry.activeModel}
              </p>
              <p className="font-mono-tabular text-slate-300">{telemetry.activeTtsModel}</p>
            </div>
            <div className="rounded-xl bg-slate-900/80 p-2.5">
              <span className="text-slate-400">Latency &amp; Grounding</span>
              <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                Narrate: {telemetry.lastNarrateMs ?? '—'}ms · TTS: {telemetry.lastTtsMs ?? '—'}ms
              </p>
              <p className="font-mono-tabular text-slate-300">
                Grounding chunks: {telemetry.groundingChunkCount}
              </p>
            </div>
          </div>

          {telemetry.budgetBreakdown && (
            <div className="rounded-xl bg-slate-900/80 p-2.5 font-mono-tabular text-[11px] text-slate-200">
              Word Budget = floor(({telemetry.budgetBreakdown.etaSeconds}s -{' '}
              {telemetry.budgetBreakdown.expectedLatencySec}s -{' '}
              {telemetry.budgetBreakdown.closingReserveSec}s) * {telemetry.budgetBreakdown.wps}{' '}
              wps * 0.85) = <strong>{telemetry.budgetBreakdown.wordBudget} words</strong>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-mono-tabular text-slate-300">
              Measured WPS — EN: {telemetry.observedWps.en} · HI: {telemetry.observedWps.hi} · MR:{' '}
              {telemetry.observedWps.mr}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleForceOffline}
                className={`flex min-h-[34px] items-center gap-1 rounded-full border px-3 font-semibold cursor-pointer ${
                  telemetry.forceOffline
                    ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                    : 'border-white/15 bg-slate-900 text-slate-300'
                }`}
              >
                <WifiOff className="h-3 w-3" />
                <span>{telemetry.forceOffline ? 'Offline ON' : 'Sim Offline'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleForceSlow}
                className={`min-h-[34px] rounded-full border px-3 font-semibold cursor-pointer ${
                  telemetry.forceSlowNetwork
                    ? 'border-rose-400 bg-rose-950/60 text-rose-200'
                    : 'border-white/15 bg-slate-900 text-slate-300'
                }`}
              >
                {telemetry.forceSlowNetwork ? 'Slow (>5s) ON' : 'Sim >5s Timeout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
