import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Captions,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Landmark,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  FactEntry,
  Language,
  MetroLine,
  MetroSegment,
  MetroStation,
  NarrateSentence,
} from '../types/peth';
import { UI_COPY } from '../utils/i18n';
import { formatCountdown } from '../utils/transitEngine';

interface MetroWindowProps {
  language: Language;
  line: MetroLine;
  segment: MetroSegment;
  fromStation: MetroStation;
  toStation: MetroStation;
  passThroughStations: MetroStation[];
  etaSeconds: number;
  isTunnel: boolean;
  isLiveMode: boolean;
  audioFirst: boolean;
  muted: boolean;
  paused: boolean;
  showCaptions: boolean;
  isSpeaking: boolean;
  captionText: string;
  activeFact: FactEntry | null;
  activeLiveSentence: NarrateSentence | null;
  isClosingActive: boolean;
  closingText: string;
  eraView: 'then' | 'now' | 'both';
  onEraViewChange: (v: 'then' | 'now' | 'both') => void;
  onToggleMuted: () => void;
  onTogglePaused: () => void;
  onToggleCaptions: () => void;
  onNextFact: () => void;
  onNarrateLiveNow: () => void;
  onCaptureFrameForAsk: (frameBase64: string) => void;
}

export const MetroWindow: React.FC<MetroWindowProps> = ({
  language,
  line,
  segment,
  fromStation,
  toStation,
  passThroughStations,
  etaSeconds,
  isTunnel,
  isLiveMode,
  audioFirst,
  muted,
  paused,
  showCaptions,
  isSpeaking,
  captionText,
  activeFact,
  activeLiveSentence,
  isClosingActive,
  closingText,
  eraView,
  onEraViewChange,
  onToggleMuted,
  onTogglePaused,
  onToggleCaptions,
  onNextFact,
  onNarrateLiveNow,
  onCaptureFrameForAsk,
}) => {
  const copy = UI_COPY[language];
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!cameraOn || isTunnel) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setCameraError(null);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setCameraError('Camera unavailable — upload photo or use simulated window.');
        setCameraOn(false);
      });

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cameraOn, isTunnel]);

  const snapVideoFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxW = 800;
    const scale = Math.min(1, maxW / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    onCaptureFrameForAsk(dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 800;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onCaptureFrameForAsk(canvas.toDataURL('image/jpeg', 0.7));
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };

  const totalSec = Math.max(1, segment.scheduledSeconds);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((totalSec - etaSeconds) / totalSec) * 100))
  );

  const displayedCaption = isClosingActive ? closingText : captionText;
  const activeSourceTitle =
    activeLiveSentence?.sourceTitle || activeFact?.sourceTitle || '';
  const activeSourceUrl = activeLiveSentence?.sourceUrl || activeFact?.sourceUrl || '';
  const isVerified = activeLiveSentence ? activeLiveSentence.verified : Boolean(activeFact?.verified);

  return (
    <section aria-label="Metro Carriage Window View" className="space-y-3">
      {/* Metro Window Strip with Neighboring Carriage Window Edges */}
      <div className="relative flex items-stretch gap-2">
        {/* Left partial neighbor window */}
        <div
          aria-hidden="true"
          className="hidden sm:block w-5 rounded-r-2xl border border-l-0 border-white/10 bg-[#0f1624]"
        />

        {/* Active Center Window */}
        <div
          className="relative flex-1 overflow-hidden rounded-3xl border-2 bg-[#0e1525] shadow-2xl"
          style={{ borderColor: `${line.color}99` }}
        >
          {/* Window Background: Camera Feed, Tunnel Mode, or Illustrated Pune Skyline */}
          <div className="relative min-h-[295px] w-full overflow-hidden">
            {isTunnel ? (
              <div className="absolute inset-0 bg-[#050811]">
                <div className="animate-tunnel-lights flex h-full w-[200%] items-center justify-around opacity-40">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-2.5 w-16 rounded-full bg-amber-300/70 blur-[2px]"
                    />
                  ))}
                </div>
                <div className="absolute inset-x-4 top-14 rounded-2xl border border-amber-400/30 bg-amber-950/75 p-3 text-xs text-amber-100 backdrop-blur">
                  <div className="flex items-center gap-2 font-semibold">
                    <WifiOff className="h-4 w-4 text-amber-300" />
                    <span>Tunnel Mode</span>
                  </div>
                  <p className="mt-1 leading-snug text-amber-200/90">{copy.tunnelBanner}</p>
                </div>
              </div>
            ) : cameraOn ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-[#131d36] via-[#1c2341] to-[#0b101b]">
                {/* Parallax Stylized Window Horizon */}
                <svg
                  viewBox="0 0 600 220"
                  className="animate-skyline-drift absolute bottom-12 left-0 h-44 w-[150%] opacity-85"
                  aria-hidden="true"
                >
                  <path
                    d="M0 150 Q90 105 180 140 T360 128 T540 120 T720 140 T900 132 L900 220 L0 220 Z"
                    fill="#18223d"
                  />
                  <rect x="45" y="96" width="38" height="75" fill="#23304f" />
                  <rect x="92" y="114" width="44" height="57" fill="#1e2943" />
                  <rect x="210" y="78" width="32" height="92" fill="#273456" />
                  <polygon points="226,56 208,78 244,78" fill="#3a4c78" />
                  <rect x="330" y="102" width="58" height="68" fill="#212d4a" />
                  <rect x="470" y="88" width="48" height="82" fill="#273456" />
                  <rect x="610" y="96" width="52" height="74" fill="#1f2b47" />
                  <rect x="740" y="82" width="40" height="88" fill="#273456" />
                </svg>
                <div
                  className="absolute inset-x-0 bottom-0 h-2 border-t border-white/10"
                  style={{ backgroundColor: line.color }}
                />
              </div>
            )}

            {/* High-Contrast Scrim for Daylight Readability */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14] via-[#070b14]/55 to-[#070b14]/75" />

            {/* Top Window Bar: Route Segment + Camera Buttons + ETA */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 pt-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: line.color }}
                  />
                  <span className="truncate">
                    {fromStation.name[language]} → {toStation.name[language]}
                  </span>
                </div>
                {passThroughStations.length > 0 && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-amber-300">
                    <Landmark className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {copy.passingNonStop}{' '}
                      {passThroughStations.map((s) => s.name[language]).join(', ')}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!isTunnel && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCameraOn((v) => !v)}
                      className="flex min-h-[38px] items-center gap-1 rounded-full border border-white/20 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800 cursor-pointer"
                      aria-label={cameraOn ? 'Turn off window camera' : 'Turn on window camera'}
                    >
                      <Camera className="h-3.5 w-3.5" style={{ color: line.color }} />
                      <span className="hidden xs:inline">{cameraOn ? 'Cam On' : 'Cam'}</span>
                    </button>
                    {cameraOn && (
                      <button
                        type="button"
                        onClick={snapVideoFrame}
                        className="min-h-[38px] rounded-full px-3 py-1 text-xs font-bold text-white shadow cursor-pointer"
                        style={{ backgroundColor: line.color }}
                      >
                        Snap & Ask
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex min-h-[38px] items-center gap-1 rounded-full border border-white/20 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Upload window photo for Gemini Vision"
                      aria-label="Upload window photo"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </>
                )}
              </div>
            </div>

            {cameraError && (
              <p className="relative z-10 mx-3.5 mt-1 rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] text-amber-300">
                {cameraError}
              </p>
            )}

            {/* Window Progress Ribbon */}
            <div className="relative z-10 mx-3.5 mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${progressPct}%`, backgroundColor: line.color }}
              />
            </div>

            {/* Bottom Daylight-Legible Captions & Audio Controls */}
            <div className="relative z-10 mt-10 px-3.5 pb-3.5">
              {showCaptions && (
                <div
                  aria-live="polite"
                  className={`animate__animated animate__fadeIn animate__faster rounded-2xl border border-white/15 bg-black/80 p-3.5 shadow-lg backdrop-blur ${
                    audioFirst ? 'border-2' : ''
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      style={{
                        backgroundColor: isClosingActive ? '#0f766e' : `${line.color}cc`,
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {isClosingActive
                        ? 'Arrival Callout'
                        : isLiveMode
                        ? 'Live Grounded Gemini'
                        : copy.verifiedBadge}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-slate-200">
                      ETA {formatCountdown(etaSeconds)}
                    </span>
                  </div>

                  <p
                    className={`leading-relaxed text-white ${
                      audioFirst ? 'text-lg font-semibold' : 'text-sm font-medium'
                    }`}
                  >
                    {displayedCaption || 'Ready to narrate this Pune Metro stretch.'}
                  </p>

                  {activeSourceUrl && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <a
                        href={activeSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/90 px-3 py-1 text-xs font-medium text-sky-300 hover:bg-slate-800"
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 ${
                            isVerified ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        />
                        <span>{activeSourceTitle || 'View Source'}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {!isVerified && (
                        <span className="text-[11px] text-amber-300">
                          {copy.liveGroundedBadge}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Compact Action Controls */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTogglePaused}
                    className={`flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/90 px-3.5 font-semibold text-white hover:bg-slate-800 cursor-pointer ${
                      audioFirst ? 'min-h-[48px] text-sm' : 'min-h-[44px] text-xs'
                    }`}
                  >
                    {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    <span>{paused ? 'Play' : isSpeaking ? 'Playing' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMuted}
                    className={`flex items-center justify-center rounded-full border border-white/20 bg-slate-900/90 px-3 text-slate-100 hover:bg-slate-800 cursor-pointer ${
                      audioFirst ? 'min-h-[48px] min-w-[48px]' : 'min-h-[44px] min-w-[44px]'
                    }`}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleCaptions}
                    className={`flex items-center justify-center rounded-full border border-white/20 bg-slate-900/90 px-3 text-slate-100 hover:bg-slate-800 cursor-pointer ${
                      audioFirst ? 'min-h-[48px] min-w-[48px]' : 'min-h-[44px] min-w-[44px]'
                    }`}
                    aria-label="Toggle captions"
                  >
                    <Captions
                      className={`h-4 w-4 ${showCaptions ? 'text-emerald-400' : 'text-slate-400'}`}
                    />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onNarrateLiveNow}
                    className={`flex items-center gap-1 rounded-full px-3.5 font-bold text-white shadow cursor-pointer ${
                      audioFirst ? 'min-h-[48px] text-xs' : 'min-h-[44px] text-xs'
                    }`}
                    style={{ backgroundColor: line.color }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Live Narrate</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNextFact}
                    className={`flex items-center gap-1 rounded-full border border-white/20 bg-slate-900/90 px-3 font-medium text-slate-100 hover:bg-slate-800 cursor-pointer ${
                      audioFirst ? 'min-h-[48px] text-xs' : 'min-h-[44px] text-xs'
                    }`}
                  >
                    <span>Next</span>
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right partial neighbor window */}
        <div
          aria-hidden="true"
          className="hidden sm:block w-5 rounded-l-2xl border border-r-0 border-white/10 bg-[#0f1624]"
        />
      </div>

      {/* Then vs Now Interactive Heritage Detail Card */}
      {activeFact && (
        <div className="rounded-2xl border border-white/10 bg-[#141B29] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-slate-900 p-1">
              {(['then', 'now', 'both'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onEraViewChange(tab)}
                  className={`min-h-[32px] rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    eraView === tab ? 'text-white shadow' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  style={eraView === tab ? { backgroundColor: line.color } : undefined}
                >
                  {tab === 'then'
                    ? copy.thenTab
                    : tab === 'now'
                    ? copy.nowTab
                    : copy.bothTab}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {activeFact.verified ? copy.verifiedBadge : copy.liveGroundedBadge}
            </span>
          </div>

          <div className="mt-2.5 grid gap-2 text-xs leading-relaxed">
            {(eraView === 'then' || eraView === 'both') && (
              <div className="rounded-xl border border-amber-400/20 bg-amber-950/20 p-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {copy.thenTab}
                </span>
                <p className="mt-0.5 text-slate-200">{activeFact.thenText[language]}</p>
              </div>
            )}
            {(eraView === 'now' || eraView === 'both') && (
              <div className="rounded-xl border border-sky-400/20 bg-sky-950/20 p-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  {copy.nowTab}
                </span>
                <p className="mt-0.5 text-slate-200">{activeFact.nowText[language]}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
