import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, SkipForward, Sparkles, TrainFront, X } from 'lucide-react';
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
    const t1 = window.setTimeout(() => setDoorsOpen(true), 1700);
    return () => window.clearTimeout(t1);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (selectedLandmark || prefersReducedMotion) return;
    const t2 = window.setTimeout(onDone, 4300);
    return () => window.clearTimeout(t2);
  }, [selectedLandmark, prefersReducedMotion, onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070B12] text-slate-100 overflow-hidden"
      role="dialog"
      aria-label="PETH opening Pune skyline intro"
    >
      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-4">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/80 px-3 py-1.5 backdrop-blur">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: lineColor }}
          />
          <span className="text-xs font-bold tracking-wider text-white">PETH</span>
          <span className="text-[11px] text-slate-400">Pune Transit & Heritage</span>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/85 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
        >
          <span>{copy.skipIntro}</span>
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Center Metro Door + Parallax Skyline Stage */}
      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-2">
        <div className="relative h-[360px] w-full overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#0E172A] via-[#131F3A] to-[#090D16] shadow-2xl">
          {/* Layered Parallax Pune Skyline SVG (Visible as doors part) */}
          <svg
            viewBox="0 0 800 360"
            className="h-full w-full"
            aria-label="Layered Pune heritage skyline"
          >
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="60%" stopColor="#1e1b4b" />
                <stop offset="100%" stopColor="#31103a" />
              </linearGradient>
            </defs>
            <rect width="800" height="360" fill="url(#skyGrad)" />
            {/* Sahyadri / Sinhagad distant hills */}
            <path
              d="M0 245 Q110 175 210 220 T430 205 T640 190 T800 225 L800 360 L0 360 Z"
              fill="#172036"
            />
            <path
              d="M0 270 Q150 230 290 260 T580 245 T800 265 L800 360 L0 360 Z"
              fill="#0f172a"
            />

            {/* Stylized Shaniwar Wada Bastion */}
            <g transform="translate(55, 195)">
              <rect x="0" y="35" width="95" height="65" rx="3" fill="#2c243b" stroke="#f59e0b" strokeOpacity="0.4" />
              <path d="M-4 35 L15 20 L35 35 L55 20 L75 35 L99 35" fill="#3b2f4d" />
              <path d="M35 100 L35 62 A13 13 0 0 1 60 62 L60 100 Z" fill="#141824" />
            </g>

            {/* Stylized Dagdusheth Temple Spire */}
            <g transform="translate(190, 185)">
              <polygon points="35,5 10,60 60,60" fill="#fbbf24" fillOpacity="0.75" />
              <rect x="8" y="60" width="54" height="50" rx="4" fill="#372b42" />
            </g>

            {/* Stylized SPPU Gothic Clock Tower */}
            <g transform="translate(320, 150)">
              <rect x="20" y="25" width="32" height="115" fill="#2b3347" stroke="#94a3b8" strokeOpacity="0.45" />
              <polygon points="36,0 16,25 56,25" fill="#475569" />
              <circle cx="36" cy="50" r="8" fill="#fde68a" />
              <rect x="0" y="75" width="72" height="65" fill="#232a3b" />
            </g>

            {/* Stylized Aga Khan Palace Arches */}
            <g transform="translate(465, 198)">
              <rect x="0" y="28" width="115" height="68" rx="4" fill="#323846" stroke="#cbd5e1" strokeOpacity="0.3" />
              <rect x="38" y="8" width="38" height="24" rx="4" fill="#3f4758" />
              <path d="M12 96 L12 58 A9 9 0 0 1 30 58 L30 96 Z" fill="#0f172a" />
              <path d="M48 96 L48 58 A9 9 0 0 1 66 58 L66 96 Z" fill="#0f172a" />
              <path d="M84 96 L84 58 A9 9 0 0 1 102 58 L102 96 Z" fill="#0f172a" />
            </g>

            {/* Stylized Sinhagad Ridge */}
            <g transform="translate(635, 165)">
              <polygon points="0,120 55,35 125,52 165,120" fill="#1f2937" />
              <rect x="48" y="28" width="70" height="10" fill="#334155" />
            </g>

            {/* Elevated Metro Viaduct */}
            <rect x="0" y="302" width="800" height="14" fill="#1e293b" />
            <rect x="0" y="300" width="800" height="3" fill={lineColor} />
          </svg>

          {/* Interactive Tappable Skyline Pins once doors open */}
          {doorsOpen && (
            <div className="animate__animated animate__fadeIn animate__faster absolute inset-x-0 top-5 flex flex-wrap items-center justify-center gap-2 px-3">
              {landmarks.slice(0, 5).map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => setSelectedLandmark(lm)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/80 px-3 py-1 text-xs font-medium text-slate-100 shadow-lg backdrop-blur hover:border-white hover:bg-slate-900 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" style={{ color: lineColor }} />
                  <span>{lm.name[language]}</span>
                  <span className="text-[10px] text-slate-400">{lm.eraYear}</span>
                </button>
              ))}
            </div>
          )}

          {/* Sliding Left & Right Metro Doors */}
          <div
            className="animate-door-left pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r-2 border-slate-700 bg-gradient-to-r from-[#0B101B] to-[#172033] flex items-center justify-end pr-4"
            aria-hidden="true"
          >
            <div className="h-44 w-24 rounded-2xl border-4 border-slate-600/80 bg-sky-950/30" />
          </div>
          <div
            className="animate-door-right pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l-2 border-slate-700 bg-gradient-to-l from-[#0B101B] to-[#172033] flex items-center justify-start pl-4"
            aria-hidden="true"
          >
            <div className="h-44 w-24 rounded-2xl border-4 border-slate-600/80 bg-sky-950/30" />
          </div>

          {/* Stylized Gliding Metro Train Silhouette (Custom PETH SVG — No Official Logos) */}
          <div className="animate-metro-glide pointer-events-none absolute bottom-10 inset-x-6 flex items-center justify-center">
            <div
              className="flex items-center gap-3 rounded-2xl border border-white/20 bg-slate-900/90 px-4 py-2 shadow-xl backdrop-blur"
              style={{ borderBottomColor: lineColor, borderBottomWidth: 4 }}
            >
              <TrainFront className="h-6 w-6" style={{ color: lineColor }} />
              <div className="text-left">
                <p className="text-xs font-bold tracking-wide text-white">
                  PETH · {copy.subtitle}
                </p>
                <p className="text-[11px] text-slate-300">
                  {doorsOpen
                    ? 'Tap any Pune landmark or Enter PETH'
                    : 'Arriving at District Court Hub...'}
                </p>
              </div>
            </div>
          </div>

          {/* Tapped Landmark Fact Popover */}
          {selectedLandmark && (
            <div className="animate__animated animate__fadeInUp animate__faster absolute inset-x-4 bottom-4 z-30 rounded-2xl border border-white/20 bg-slate-950/95 p-4 shadow-2xl backdrop-blur">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: lineColor }}
                  >
                    <Sparkles className="h-3 w-3" /> {selectedLandmark.eraYear}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-white">
                    {selectedLandmark.name[language]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLandmark(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  aria-label="Close landmark card"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {selectedLandmark.summary[language]}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <a
                  href={selectedLandmark.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-900 px-3 py-1 text-[11px] font-medium text-sky-300 hover:bg-slate-800"
                >
                  <span>{selectedLandmark.sourceTitle}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={onDone}
                  className="min-h-[38px] rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: lineColor }}
                >
                  {copy.enterApp}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Enter CTA + Text-Only Attribution */}
      <div className="relative z-20 mx-auto w-full max-w-md space-y-3 px-4 pb-6 text-center">
        <button
          type="button"
          onClick={onDone}
          className="min-h-[48px] w-full rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
          style={{ backgroundColor: lineColor }}
        >
          {copy.enterApp}
        </button>
        <p className="text-[11px] text-slate-400">{copy.footerCredit}</p>
      </div>
    </div>
  );
};
