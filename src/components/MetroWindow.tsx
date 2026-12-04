import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Captions,
  ExternalLink,
  ImagePlus,
  Loader2,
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
  MetroStation,
  NarrateSentence,
} from '../types/peth';
import { UI_COPY } from '../utils/i18n';
import { formatCountdown } from '../utils/transitEngine';

interface MetroWindowProps {
  language: Language;
  line: MetroLine;
  fromStation: MetroStation;
  toStation: MetroStation;
  passThroughStations: MetroStation[];
  etaSeconds: number;
  totalSegmentSeconds: number;
  isTunnel: boolean;
  isLiveMode: boolean;
  isNarratingLive: boolean;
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
  fromStation,
  toStation,
  passThroughStations,
  etaSeconds,
  totalSegmentSeconds,
  isTunnel,
  isLiveMode,
  isNarratingLive,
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
        setCameraError('Camera unavailable — upload a photo or continue with illustrated view.');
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
    onCaptureFrameForAsk(canvas.toDataURL('image/jpeg', 0.68));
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
    e.target.value = '';
  };

  const totalSec = Math.max(1, totalSegmentSeconds);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((totalSec - etaSeconds) / totalSec) * 100))
  );

  const displayedCaption = isClosingActive ? closingText : captionText;
  const activeSourceTitle =
    activeLiveSentence?.sourceTitle || activeFact?.sourceTitle || '';
  const activeSourceUrl = activeLiveSentence?.sourceUrl || activeFact?.sourceUrl || '';

  return (
    <section aria-label="Metro window view" className="space-y-4">
      {/* Main Window Card */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
        <div className="relative min-h-[320px] w-full overflow-hidden flex flex-col justify-between">
          {/* Background: Tunnel, Live Camera, or Parallax Skyline */}
          {isTunnel ? (
            <div className="absolute inset-0 bg-[#070B14]">
              <div className="animate-tunnel-lights flex h-full w-[200%] items-center justify-around opacity-35">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-2 w-16 rounded-full bg-amber-300/70 blur-[2px]"
                  />
                ))}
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
            <div className="absolute inset-0 bg-gradient-to-b from-[#11192D] via-[#162038] to-[#0B101C]">
              <svg
                viewBox="0 0 600 220"
                className="animate-skyline-drift absolute bottom-8 left-0 h-44 w-[150%] opacity-75"
                aria-hidden="true"
              >
                <path
                  d="M0 150 Q90 105 180 140 T360 128 T540 120 T720 140 T900 132 L900 220 L0 220 Z"
                  fill="#17223B"
                />
                <rect x="45" y="96" width="38" height="75" fill="#1F2C4A" />
                <rect x="92" y="114" width="44" height="57" fill="#1B2640" />
                <rect x="210" y="78" width="32" height="92" fill="#243354" />
                <polygon points="226,56 208,78 244,78" fill="#334770" />
                <rect x="330" y="102" width="58" height="68" fill="#1D2A45" />
                <rect x="470" y="88" width="48" height="82" fill="#243354" />
                <rect x="610" y="96" width="52" height="74" fill="#1C2842" />
                <rect x="740" y="82" width="40" height="88" fill="#243354" />
              </svg>
            </div>
          )}

          {/* Contrast Scrim */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/60 to-[#090D16]/75" />

          {/* Top Bar inside Window */}
          <div className="relative z-10 flex items-start justify-between gap-3 px-5 pt-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: line.color }}
                />
                <span className="truncate font-semibold text-white">
                  {fromStation.name[language]} → {toStation.name[language]}
                </span>
              </div>
              {passThroughStations.length > 0 && (
                <p className="mt-1 text-xs text-amber-300/90 truncate">
                  {copy.passingNonStop}{' '}
                  {passThroughStations.map((s) => s.name[language]).join(', ')}
                </p>
              )}
              {isTunnel && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-200/90">
                  <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{copy.tunnelBanner}</span>
                </p>
              )}
            </div>

            {!isTunnel && (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCameraOn((v) => !v)}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3 text-xs font-medium text-slate-200 transition hover:bg-slate-900 cursor-pointer whitespace-nowrap"
                  aria-label={cameraOn ? 'Turn off window camera' : 'Turn on window camera'}
                >
                  <Camera className="h-3.5 w-3.5" style={{ color: line.color }} />
                  <span>{cameraOn ? 'Stop Cam' : 'Camera'}</span>
                </button>
                {cameraOn && (
                  <button
                    type="button"
                    onClick={snapVideoFrame}
                    className="min-h-[40px] rounded-xl px-3.5 text-xs font-semibold text-white transition hover:opacity-90 cursor-pointer whitespace-nowrap"
                    style={{ backgroundColor: line.color }}
                  >
                    Snap &amp; Ask
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/15 bg-slate-950/75 text-slate-200 transition hover:bg-slate-900 cursor-pointer"
                  title="Upload window photo"
                  aria-label="Upload window photo"
                >
                  <ImagePlus className="h-4 w-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {cameraError && (
            <p className="relative z-10 mx-5 mt-2 text-xs text-amber-300">{cameraError}</p>
          )}

          {/* Bottom Caption & Controls */}
          <div className="relative z-10 mt-10 space-y-3 px-5 pb-5">
            {showCaptions && (
              <div
                aria-live="polite"
                className="rounded-xl border border-white/10 bg-[#090D16]/85 p-4 backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    {isClosingActive
                      ? 'Approaching Station'
                      : isLiveMode
                      ? copy.liveGroundedBadge
                      : copy.verifiedBadge}
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-200">
                    {formatCountdown(etaSeconds)} ETA
                  </span>
                </div>

                <p
                  className={`mt-2 leading-relaxed text-white ${
                    audioFirst ? 'text-lg font-medium' : 'text-[15px]'
                  }`}
                >
                  {displayedCaption || 'Ready to guide you along this Pune Metro stretch.'}
                </p>

                {activeSourceUrl && (
                  <div className="mt-2.5">
                    <a
                      href={activeSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 hover:underline"
                    >
                      <span>Source: {activeSourceTitle || 'Verified Reference'}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Playback Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePaused}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-900 cursor-pointer whitespace-nowrap"
                >
                  {isSpeaking && !paused ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  <span>{isSpeaking && !paused ? 'Pause' : paused ? 'Resume' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMuted}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-slate-200 transition hover:bg-slate-900 cursor-pointer"
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  title={muted ? 'Unmute audio' : 'Mute audio'}
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleCaptions}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-slate-200 transition hover:bg-slate-900 cursor-pointer"
                  aria-label="Toggle captions"
                  title="Toggle captions"
                >
                  <Captions
                    className={`h-4 w-4 ${showCaptions ? 'text-sky-400' : 'text-slate-500'}`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onNextFact}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-3.5 text-xs font-medium text-slate-200 transition hover:bg-slate-900 cursor-pointer whitespace-nowrap"
                >
                  <span>Next Story</span>
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onNarrateLiveNow}
                  disabled={isNarratingLive}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: line.color }}
                >
                  {isNarratingLive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{isNarratingLive ? 'Narrating...' : 'Live Narrate'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Edge Segment Progress Bar */}
          <div className="relative z-10 h-1 w-full bg-white/10">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${progressPct}%`, backgroundColor: line.color }}
            />
          </div>
        </div>
      </div>

      {/* Minimalist Then & Now Heritage Card */}
      {activeFact && (
        <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-900/90 p-1">
              {(['both', 'then', 'now'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onEraViewChange(tab)}
                  className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    eraView === tab ? 'text-white' : 'text-slate-400 hover:text-slate-200'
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
            <span className="text-xs text-slate-400">
              {activeFact.verified ? copy.verifiedBadge : copy.liveGroundedBadge}
            </span>
          </div>

          <div
            className={`mt-4 grid gap-4 ${
              eraView === 'both' ? 'sm:grid-cols-2 sm:divide-x sm:divide-white/10' : 'grid-cols-1'
            }`}
          >
            {(eraView === 'then' || eraView === 'both') && (
              <div>
                <p className="text-xs font-semibold text-amber-300">{copy.thenTab}</p>
                <p
                  className={`mt-1.5 leading-relaxed text-slate-200 ${
                    audioFirst ? 'text-base' : 'text-sm'
                  }`}
                >
                  {activeFact.thenText[language]}
                </p>
              </div>
            )}
            {(eraView === 'now' || eraView === 'both') && (
              <div className={eraView === 'both' ? 'sm:pl-4' : ''}>
                <p className="text-xs font-semibold text-sky-300">{copy.nowTab}</p>
                <p
                  className={`mt-1.5 leading-relaxed text-slate-200 ${
                    audioFirst ? 'text-base' : 'text-sm'
                  }`}
                >
                  {activeFact.nowText[language]}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
