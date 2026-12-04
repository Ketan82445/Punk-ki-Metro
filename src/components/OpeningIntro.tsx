import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, TrainFront, X } from 'lucide-react';
import { LandmarkItem, Language } from '../types/peth';
import { UI_COPY } from '../utils/i18n';

interface OpeningIntroProps {
  language: Language;
  lineColor: string;
  landmarks: LandmarkItem[];
  onDone: () => void;
}

export const OpeningIntro: React.FC<OpeningIntroProps> = ({
  language,
  lineColor,
  landmarks,
  onDone,
}) => {
  const copy = UI_COPY[language];
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkItem | null>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [doorsOpen, setDoorsOpen] = useState(prefersReducedMotion);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDone]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const t1 = window.setTimeout(() => setDoorsOpen(true), 1500);
    return () => window.clearTimeout(t1);
  }, [prefersReducedMotion]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070B12]/98 text-slate-100 backdrop-blur-md overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Pune Heritage Skyline"
    >
      {/* Top Bar */}
      <div className="relative z-20 mx-auto flex w-full max-w-4xl items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-2.5">
          <TrainFront className="h-5 w-5" style={{ color: lineColor }} />
          <span className="font-display text-base font-bold tracking-tight text-white">PETH</span>
          <span className="text-xs text-slate-400">· Pune Heritage Skyline</span>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-4 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
          <span>{copy.skipIntro}</span>
        </button>
      </div>

      {/* Center Metro Door + Parallax Skyline Stage */}
      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-4">
        <div className="relative h-[380px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0D1424]">
          <svg
            viewBox="0 0 800 360"
            className="h-full w-full"
            aria-label="Layered Pune heritage skyline"
          >
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0b1120" />
                <stop offset="65%" stopColor="#171f3b" />
                <stop offset="100%" stopColor="#261332" />
              </linearGradient>
            </defs>
            <rect width="800" height="360" fill="url(#skyGrad)" />
            <path
              d="M0 245 Q110 175 210 220 T430 205 T640 190 T800 225 L800 360 L0 360 Z"
              fill="#141e33"
            />
            <path
              d="M0 270 Q150 230 290 260 T580 245 T800 265 L800 360 L0 360 Z"
              fill="#0d1424"
            />

            {/* Shaniwar Wada */}
            <g transform="translate(55, 195)">
              <rect x="0" y="35" width="95" height="65" rx="3" fill="#27223a" stroke="#f59e0b" strokeOpacity="0.35" />
              <path d="M-4 35 L15 20 L35 35 L55 20 L75 35 L99 35" fill="#362c4d" />
              <path d="M35 100 L35 62 A13 13 0 0 1 60 62 L60 100 Z" fill="#111622" />
            </g>

            {/* Dagdusheth Spire */}
            <g transform="translate(190, 185)">
              <polygon points="35,5 10,60 60,60" fill="#fbbf24" fillOpacity="0.7" />
              <rect x="8" y="60" width="54" height="50" rx="4" fill="#322840" />
            </g>

            {/* SPPU Clock Tower */}
            <g transform="translate(320, 150)">
              <rect x="20" y="25" width="32" height="115" fill="#262f45" stroke="#94a3b8" strokeOpacity="0.4" />
              <polygon points="36,0 16,25 56,25" fill="#475569" />
              <circle cx="36" cy="50" r="8" fill="#fde68a" />
              <rect x="0" y="75" width="72" height="65" fill="#1f2738" />
            </g>

            {/* Aga Khan Palace */}
            <g transform="translate(465, 198)">
              <rect x="0" y="28" width="115" height="68" rx="4" fill="#2d3444" stroke="#cbd5e1" strokeOpacity="0.25" />
              <rect x="38" y="8" width="38" height="24" rx="4" fill="#3b4456" />
              <path d="M12 96 L12 58 A9 9 0 0 1 30 58 L30 96 Z" fill="#0d1424" />
              <path d="M48 96 L48 58 A9 9 0 0 1 66 58 L66 96 Z" fill="#0d1424" />
              <path d="M84 96 L84 58 A9 9 0 0 1 102 58 L102 96 Z" fill="#0d1424" />
            </g>

            {/* Sinhagad Ridge */}
            <g transform="translate(635, 165)">
              <polygon points="0,120 55,35 125,52 165,120" fill="#1c2536" />
              <rect x="48" y="28" width="70" height="10" fill="#334155" />
            </g>

            {/* Elevated Metro Viaduct */}
            <rect x="0" y="302" width="800" height="14" fill="#1a2438" />
            <rect x="0" y="300" width="800" height="3" fill={lineColor} />
          </svg>

          {/* Tappable Skyline Landmarks */}
          {doorsOpen && (
            <div className="animate__animated animate__fadeIn animate__faster absolute inset-x-0 top-5 flex flex-wrap items-center justify-center gap-2 px-4">
              {landmarks.slice(0, 5).map((lm) => {
                const active = selectedLandmark?.id === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => setSelectedLandmark(lm)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border-white/50 bg-slate-900 text-white'
                        : 'border-white/15 bg-slate-950/75 text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: lineColor }} />
                    <span className="whitespace-nowrap">{lm.name[language]}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">· {lm.eraYear}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sliding Left & Right Metro Doors */}
          <div
            className="animate-door-left pointer-events-none absolute inset-y-0 left-0 flex w-1/2 items-center justify-end border-r border-slate-700 bg-gradient-to-r from-[#090D16] to-[#131C2E] pr-4"
            aria-hidden="true"
          >
            <div className="h-44 w-24 rounded-2xl border-2 border-slate-700/80 bg-sky-950/20" />
          </div>
          <div
            className="animate-door-right pointer-events-none absolute inset-y-0 right-0 flex w-1/2 items-center justify-start border-l border-slate-700 bg-gradient-to-l from-[#090D16] to-[#131C2E] pl-4"
            aria-hidden="true"
          >
            <div className="h-44 w-24 rounded-2xl border-2 border-slate-700/80 bg-sky-950/20" />
          </div>

          {/* Selected Landmark Drawer */}
          {selectedLandmark ? (
            <div className="animate__animated animate__fadeInUp animate__faster absolute inset-x-4 bottom-4 z-30 rounded-2xl border border-white/15 bg-[#0C1220]/95 p-4 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-tabular text-xs text-slate-400">
                    {selectedLandmark.eraYear}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-white">
                    {selectedLandmark.name[language]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLandmark(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/90 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  aria-label="Close landmark card"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {selectedLandmark.summary[language]}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <a
                  href={selectedLandmark.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:underline"
                >
                  <span>{selectedLandmark.sourceTitle}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <div className="animate-metro-glide pointer-events-none absolute bottom-8 inset-x-6 flex items-center justify-center">
              <div className="rounded-xl border border-white/15 bg-slate-950/85 px-4 py-2 text-center backdrop-blur">
                <p className="text-xs font-medium text-slate-200">
                  {doorsOpen
                    ? 'Tap any Pune landmark above to read its story'
                    : 'Opening Pune Metro skyline view...'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Enter CTA */}
      <div className="relative z-20 mx-auto w-full max-w-sm space-y-2.5 px-5 pb-6 text-center">
        <button
          type="button"
          onClick={onDone}
          className="min-h-[48px] w-full rounded-xl px-6 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer"
          style={{ backgroundColor: lineColor }}
        >
          {copy.enterApp}
        </button>
      </div>
    </div>
  );
};
