import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeftRight,
  Compass,
  Monitor,
  Smartphone,
  Sparkles,
  TrainFront,
  WifiOff,
} from 'lucide-react';
import { ExitView } from './components/ExitView';
import { JourneyTelemetryBar } from './components/JourneyTelemetryBar';
import { MetroWindow } from './components/MetroWindow';
import { OpeningIntro } from './components/OpeningIntro';
import { ReceiptsAndAsk } from './components/ReceiptsAndAsk';
import { StationView } from './components/StationView';
import { TelemetryDrawer } from './components/TelemetryDrawer';
import { useAudioQueue } from './hooks/useAudioQueue';
import { useGeolocation } from './hooks/useGeolocation';
import {
  AskResponse,
  CommuterMode,
  Direction,
  FallbackLevel,
  JourneyMode,
  Language,
  LineId,
  NarrateResponse,
  NarrateSentence,
  TelemetryLog,
} from './types/peth';
import { UI_COPY } from './utils/i18n';
import {
  LANDMARKS,
  LINES,
  LINE_BY_ID,
  PACK_BY_SEGMENT_ID,
  STATION_BY_ID,
  clearObservedTimings,
  findNearestSegmentMatch,
  getLineSegments,
  getLineStations,
  getSegmentTargetSeconds,
  haversineMeters,
  loadObservedTimings,
  offlineFactDisplaySeconds,
  saveObservedTiming,
} from './utils/transitEngine';

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [lineId, setLineId] = useState<LineId>('pink');
  const [direction, setDirection] = useState<Direction>('outbound');
  const [mode, setMode] = useState<JourneyMode>('in-train');
  const [autoDetect, setAutoDetect] = useState(true);
  const [audioFirst, setAudioFirst] = useState(false);
  const [commuterMode, setCommuterMode] = useState<CommuterMode>('newcomer');
  const [desktopLayout, setDesktopLayout] = useState<'mobile-frame' | 'expanded'>('mobile-frame');

  const [segmentIndex, setSegmentIndex] = useState(0);
  const [destinationId, setDestinationId] = useState('maan_megapolis_circle');
  const [observedTimings, setObservedTimings] = useState<Record<string, number>>(() =>
    loadObservedTimings()
  );

  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<1 | 4>(1);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [eraView, setEraView] = useState<'then' | 'now' | 'both'>('both');

  const [factCursor, setFactCursor] = useState(0);
  const [liveSentences, setLiveSentences] = useState<NarrateSentence[]>([]);
  const [liveSentenceIdx, setLiveSentenceIdx] = useState(0);
  const [liveClosingLine, setLiveClosingLine] = useState<string | null>(null);
  const [isClosingActive, setIsClosingActive] = useState(false);
  const [recentFactIds, setRecentFactIds] = useState<string[]>([]);

  const [attachedFrame, setAttachedFrame] = useState<string | null>(null);
  const [receiptsMode, setReceiptsMode] = useState(true);
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [serverAvailable, setServerAvailable] = useState(false);

  const [telemetry, setTelemetry] = useState<TelemetryLog>({
    fallbackLevel: 3,
    fallbackLabel: 'Cached Verified Pack',
    activeModel: 'gemini-3.5-flash-lite',
    activeTtsModel: 'gemini-3.8-flash-tts',
    lastNarrateMs: null,
    lastTtsMs: null,
    budgetBreakdown: null,
    observedWps: { en: 2.5, hi: 2.2, mr: 2.1 },
    groundingChunkCount: 0,
    forceOffline: false,
    forceSlowNetwork: false,
  });

  const copy = UI_COPY[language];
  const activeLine = LINE_BY_ID[lineId];
  const lineStations = useMemo(() => getLineStations(lineId, direction), [lineId, direction]);
  const lineSegments = useMemo(() => getLineSegments(lineId, direction), [lineId, direction]);

  const safeSegmentIdx = Math.min(segmentIndex, Math.max(0, lineSegments.length - 1));
  const activeSegment = lineSegments[safeSegmentIdx] || lineSegments[0];
  const fromStation = STATION_BY_ID[activeSegment.fromId] || lineStations[0];
  const toStation = STATION_BY_ID[activeSegment.toId] || lineStations[lineStations.length - 1];
  const passThroughStations = useMemo(
    () => (activeSegment.passThroughIds || []).map((id) => STATION_BY_ID[id]).filter(Boolean),
    [activeSegment]
  );

  const { seconds: targetSegSec, isObserved: isObservedTiming } = getSegmentTargetSeconds(
    activeSegment,
    observedTimings
  );
  const [etaSeconds, setEtaSeconds] = useState(targetSegSec);

  const activePack = PACK_BY_SEGMENT_ID[activeSegment.id] || null;
  const activeFact = activePack?.facts?.[factCursor % Math.max(1, activePack.facts.length)] || null;
  const isTunnel = !activeSegment.elevated;

  const hopStartAtRef = useRef<number>(Date.now());
  const closingFiredForSegRef = useRef<string | null>(null);
  const narrateInFlightRef = useRef<boolean>(false);

  // Only watch GPS once user exits the opening sequence so permissions never block the 4s SVG intro
  const geo = useGeolocation(!showIntro);

  // Check backend health once on mount
  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setServerAvailable(Boolean(data.hasGeminiKey));
          setTelemetry((prev) => ({
            ...prev,
            activeModel: data.models?.[0] || prev.activeModel,
            activeTtsModel: data.ttsModels?.[0] || prev.activeTtsModel,
            fallbackLevel: data.hasGeminiKey ? 1 : 3,
          }));
        }
      })
      .catch(() => {
        setServerAvailable(false);
      });
  }, []);

  // Reset segment index & default destination when line or direction switches
  useEffect(() => {
    setSegmentIndex(0);
    setFactCursor(0);
    setLiveSentences([]);
    setIsClosingActive(false);
    closingFiredForSegRef.current = null;
    hopStartAtRef.current = Date.now();
    const stations = getLineStations(lineId, direction);
    if (stations.length > 0) {
      setDestinationId(stations[stations.length - 1].id);
    }
  }, [lineId, direction]);

  // Reset countdown when segment changes
  useEffect(() => {
    setEtaSeconds(targetSegSec);
    setFactCursor(0);
    setLiveSentences([]);
    setLiveSentenceIdx(0);
    setLiveClosingLine(null);
    setIsClosingActive(false);
    closingFiredForSegRef.current = null;
    hopStartAtRef.current = Date.now();
  }, [activeSegment.id, targetSegSec]);

  const handleWpsMeasured = useCallback((lang: Language, wps: number) => {
    setTelemetry((prev) => ({
      ...prev,
      observedWps: { ...prev.observedWps, [lang]: wps },
    }));
  }, []);

  const handleTtsMetrics = useCallback(
    (model: string, latencyMs: number, usingServerTts: boolean) => {
      setTelemetry((prev) => ({
        ...prev,
        activeTtsModel: model,
        lastTtsMs: latencyMs,
        fallbackLevel: usingServerTts
          ? 1
          : prev.fallbackLevel < 2
          ? 2
          : prev.fallbackLevel,
      }));
    },
    []
  );

  const audioQueue = useAudioQueue({
    muted,
    paused,
    etaSeconds,
    forceOffline: telemetry.forceOffline,
    forceSlowNetwork: telemetry.forceSlowNetwork,
    onWpsMeasured: handleWpsMeasured,
    onTtsMetrics: handleTtsMetrics,
    onActiveIndexChange: (idx) => {
      if (liveSentences.length > 0) {
        setLiveSentenceIdx(idx);
      }
    },
  });

  // Pre-fetch closingLine audio at segment start
  useEffect(() => {
    if (showIntro || mode !== 'in-train' || !activePack) return;
    const closing = liveClosingLine || activePack.closingLine[language];
    audioQueue.prefetchText(closing, language);
  }, [activePack, audioQueue, language, liveClosingLine, mode, showIntro]);

  // Call live Gemini /api/narrate for runtime ETA-paced narration
  const triggerLiveNarration = useCallback(async () => {
    if (
      narrateInFlightRef.current ||
      telemetry.forceOffline ||
      !serverAvailable ||
      etaSeconds < 8
    ) {
      // Offline / fallback caption pacing
      if (activeFact) {
        setLiveSentences([]);
        setTelemetry((prev) => ({
          ...prev,
          fallbackLevel: mode === 'station' ? 4 : 3,
          fallbackLabel: 'Cached Verified Pack',
        }));
        if (!paused) {
          audioQueue.speakSingle(activeFact.text[language], language, false);
        }
      }
      return;
    }

    narrateInFlightRef.current = true;
    const controller = new AbortController();
    const timeoutMs = telemetry.forceSlowNetwork ? 1200 : 7500;
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetch('/api/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          segmentId: activeSegment.id,
          fromStation: fromStation.name.en,
          toStation: toStation.name.en,
          passThroughLandmarks: passThroughStations.map((s) => s.name.en),
          direction,
          language,
          etaSeconds,
          observedWps: telemetry.observedWps[language],
          lat: geo.lat ?? fromStation.lat,
          lng: geo.lng ?? fromStation.lng,
          commuterMode,
          recentFactIds,
          factPack: activePack?.facts ?? [],
          frameBase64: attachedFrame ?? undefined,
        }),
      });

      if (!resp.ok) throw new Error('Narrate HTTP error');
      const data = (await resp.json()) as NarrateResponse;
      setLiveSentences(data.sentences);
      setLiveSentenceIdx(0);
      setLiveClosingLine(data.closingLine);
      setRecentFactIds((prev) => [
        ...prev.slice(-8),
        ...data.sentences.map((s) => s.factId),
      ]);

      setTelemetry((prev) => ({
        ...prev,
        fallbackLevel: 1,
        fallbackLabel: 'Live Grounded + Gemini TTS',
        activeModel: data.modelUsed,
        lastNarrateMs: data.latencyMs,
        budgetBreakdown: data.budgetBreakdown,
        groundingChunkCount: data.groundingSources.length,
      }));

      if (!paused && data.sentences.length > 0) {
        audioQueue.enqueueAndPlay(
          data.sentences.map((s) => ({
            id: s.factId,
            text: s.text,
            language,
          }))
        );
      }
    } catch {
      // Clean fallback to Level 3 Cached Verified Pack
      setLiveSentences([]);
      setTelemetry((prev) => ({
        ...prev,
        fallbackLevel: 3 as FallbackLevel,
        fallbackLabel: 'Cached Verified Pack (5s Fallback)',
      }));
      if (activeFact && !paused) {
        audioQueue.speakSingle(activeFact.text[language], language, false);
      }
    } finally {
      window.clearTimeout(timer);
      narrateInFlightRef.current = false;
    }
  }, [
    activeFact,
    activePack,
    activeSegment.id,
    attachedFrame,
    audioQueue,
    commuterMode,
    direction,
    etaSeconds,
    fromStation.lat,
    fromStation.lng,
    fromStation.name.en,
    geo.lat,
    geo.lng,
    language,
    mode,
    passThroughStations,
    paused,
    recentFactIds,
    serverAvailable,
    telemetry.forceOffline,
    telemetry.forceSlowNetwork,
    telemetry.observedWps,
    toStation.name.en,
  ]);

  // Countdown tick for Simulator or Timetable Clock + Arrival Closing Line trigger
  useEffect(() => {
    if (showIntro || mode !== 'in-train') return;
    if (!demoPlaying && !geo.isStale && geo.speedMs !== null && geo.speedMs < 1.5) return;

    const tick = window.setInterval(() => {
      setEtaSeconds((prev) => {
        const step = demoPlaying ? demoSpeed : 1;
        const next = Math.max(0, prev - step);

        if (next <= 7 && next > 0 && closingFiredForSegRef.current !== activeSegment.id) {
          closingFiredForSegRef.current = activeSegment.id;
          setIsClosingActive(true);
          const closing = liveClosingLine || activePack?.closingLine[language] || '';
          if (closing && !paused) {
            audioQueue.speakSingle(closing, language, true);
          }
        }

        if (next === 0) {
          if (safeSegmentIdx < lineSegments.length - 1) {
            setSegmentIndex((i) => i + 1);
          } else {
            setDemoPlaying(false);
            if (autoDetect) setMode('exit');
          }
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [
    activePack,
    activeSegment.id,
    audioQueue,
    autoDetect,
    demoPlaying,
    demoSpeed,
    geo.isStale,
    geo.speedMs,
    language,
    lineSegments.length,
    liveClosingLine,
    mode,
    paused,
    safeSegmentIdx,
    showIntro,
  ]);

  // Offline auto-advance through cached facts based on word duration
  useEffect(() => {
    if (
      showIntro ||
      mode !== 'in-train' ||
      paused ||
      liveSentences.length > 0 ||
      isClosingActive ||
      !activeFact
    ) {
      return;
    }
    const sec = offlineFactDisplaySeconds(activeFact.text[language]);
    const timer = window.setTimeout(() => {
      setFactCursor((c) => c + 1);
    }, sec * 1000);
    return () => window.clearTimeout(timer);
  }, [activeFact, isClosingActive, language, liveSentences.length, mode, paused, showIntro]);

  // Live GPS segment snapping + Outbound Stop-Time Logger + Auto State Machine
  useEffect(() => {
    if (showIntro || demoPlaying || geo.lat === null || geo.lng === null || geo.isStale) {
      return;
    }

    const match = findNearestSegmentMatch(geo.lat, geo.lng, lineSegments);
    if (match.segmentIndex !== safeSegmentIdx && match.distanceToNearestM < 300) {
      if (direction === 'outbound') {
        const elapsed = Math.round((Date.now() - hopStartAtRef.current) / 1000);
        if (elapsed >= 35 && elapsed <= 450) {
          setObservedTimings(saveObservedTiming(activeSegment.id, elapsed));
        }
      }
      setSegmentIndex(match.segmentIndex);
    }

    if (geo.speedMs && geo.speedMs > 2) {
      const estimatedEta = Math.round(match.distanceToNextM / geo.speedMs);
      setEtaSeconds(Math.max(1, Math.min(600, estimatedEta)));
    }

    if (autoDetect) {
      const destStation = STATION_BY_ID[destinationId];
      const distToDest = destStation
        ? haversineMeters(geo.lat, geo.lng, destStation.lat, destStation.lng)
        : Infinity;

      if (distToDest <= 150 && (geo.speedMs ?? 0) < 2) {
        setMode('exit');
      } else if ((geo.speedMs ?? 0) >= 6) {
        setMode('in-train');
      } else if (match.distanceToNearestM <= 120 && (geo.speedMs ?? 0) < 2 && mode === 'station') {
        setMode('station');
      }
    }
  }, [
    activeSegment.id,
    autoDetect,
    demoPlaying,
    destinationId,
    direction,
    geo.isStale,
    geo.lat,
    geo.lng,
    geo.speedMs,
    lineSegments,
    mode,
    safeSegmentIdx,
    showIntro,
  ]);

  const handleManualStopSelect = (stationId: string) => {
    const segIdx = lineSegments.findIndex((s) => s.fromId === stationId);
    if (segIdx !== -1) {
      setSegmentIndex(segIdx);
    } else {
      const endIdx = lineSegments.findIndex((s) => s.toId === stationId);
      if (endIdx !== -1) setSegmentIndex(endIdx);
    }
  };

  const handleLogHopNow = () => {
    const elapsed = Math.max(40, Math.round((Date.now() - hopStartAtRef.current) / 1000));
    setObservedTimings(saveObservedTiming(activeSegment.id, elapsed));
    hopStartAtRef.current = Date.now();
  };

  const handleAskSubmit = async (question: string) => {
    audioQueue.unlockAudio();
    if (telemetry.forceOffline) {
      setAskError('Offline mode active — reconnect to query Gemini Search & Maps.');
      return;
    }

    setAskLoading(true);
    setAskError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);

    try {
      const resp = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question,
          segmentId: activeSegment.id,
          stationName: toStation.name.en,
          lat: geo.lat ?? toStation.lat,
          lng: geo.lng ?? toStation.lng,
          language,
          frameBase64: attachedFrame ?? undefined,
          receiptsMode,
          factPack: activePack?.facts ?? [],
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({}));
        throw new Error(errBody.error || 'Ask endpoint unavailable');
      }
      const data = (await resp.json()) as AskResponse;
      setAskResult(data);
    } catch (err) {
      setAskError(
        err instanceof Error
          ? `${err.message} (Set GEMINI_API_KEY on server for live grounded Q&A)`
          : 'Live Gemini query unavailable; offline verified pack active.'
      );
    } finally {
      window.clearTimeout(timer);
      setAskLoading(false);
    }
  };

  const activeLiveSentence = liveSentences[liveSentenceIdx] || null;
  const captionText = activeLiveSentence
    ? activeLiveSentence.text
    : activeFact?.text[language] || '';
  const closingText = liveClosingLine || activePack?.closingLine[language] || '';
  const distanceToNextM =
    geo.lat !== null && geo.lng !== null && !geo.isStale
      ? haversineMeters(geo.lat, geo.lng, toStation.lat, toStation.lng)
      : Math.round(activeSegment.distanceKm * 1000 * (etaSeconds / Math.max(1, targetSegSec)));

  const currentStationForView = mode === 'exit' ? STATION_BY_ID[destinationId] || toStation : fromStation;
  const observedCount = Object.keys(observedTimings).length;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100">
      {showIntro && (
        <OpeningIntro
          language={language}
          lineColor={activeLine.color}
          landmarks={LANDMARKS}
          onDone={() => {
            audioQueue.unlockAudio();
            setShowIntro(false);
          }}
        />
      )}

      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0F17]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Custom Geometric PETH Emblem (Zero official Metro/PMC logos) */}
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-slate-900 shadow"
                style={{ borderColor: activeLine.color }}
              >
                <TrainFront className="h-5 w-5" style={{ color: activeLine.color }} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-extrabold tracking-wide text-white">
                    {copy.appTitle}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                    {serverAvailable && !telemetry.forceOffline ? (
                      <>
                        <Sparkles className="h-2.5 w-2.5 text-emerald-400" />
                        <span>Live Gemini</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-2.5 w-2.5 text-amber-300" />
                        <span>Offline: Text Mode</span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{copy.subtitle}</p>
              </div>
            </div>

            {/* Right Controls: Language + Accessibility + Depth + Desktop Frame */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-full border border-white/15 bg-slate-900 p-0.5">
                {(['en', 'hi', 'mr'] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => {
                      audioQueue.unlockAudio();
                      setLanguage(l);
                    }}
                    className={`min-h-[34px] rounded-full px-2.5 text-xs font-bold transition cursor-pointer ${
                      language === l ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    style={language === l ? { backgroundColor: activeLine.color } : undefined}
                  >
                    {l === 'en' ? 'EN' : l === 'hi' ? 'हिं' : 'मरा'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAudioFirst((v) => !v)}
                className={`flex min-h-[36px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold cursor-pointer ${
                  audioFirst
                    ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                    : 'border-white/15 bg-slate-900 text-slate-300'
                }`}
                title="Large text, high-contrast captions & screen-reader live mode"
              >
                <Accessibility className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{copy.audioFirst}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setCommuterMode((m) => (m === 'daily' ? 'newcomer' : 'daily'))
                }
                className="min-h-[36px] rounded-full border border-white/15 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {commuterMode === 'daily' ? copy.quickCommuter : copy.explorer}
              </button>

              <button
                type="button"
                onClick={() =>
                  setDesktopLayout((d) =>
                    d === 'mobile-frame' ? 'expanded' : 'mobile-frame'
                  )
                }
                className="hidden lg:inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/15 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {desktopLayout === 'mobile-frame' ? (
                  <>
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Mobile Frame</span>
                  </>
                ) : (
                  <>
                    <Monitor className="h-3.5 w-3.5" />
                    <span>Expanded</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Line Selector + Direction + 3-Mode Override Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {LINES.map((line) => {
                const selected = line.id === lineId;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => setLineId(line.id)}
                    className={`flex min-h-[34px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'bg-slate-800 text-white'
                        : 'border-white/15 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                    style={selected ? { borderColor: line.color } : undefined}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: line.color }}
                    />
                    <span>{line.shortName}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setDirection((d) => (d === 'outbound' ? 'inbound' : 'outbound'))
                }
                className="flex min-h-[34px] items-center gap-1 rounded-full border border-white/15 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeftRight className="h-3 w-3" style={{ color: activeLine.color }} />
                <span>
                  {lineId === 'pink'
                    ? direction === 'outbound'
                      ? copy.toMaan
                      : copy.toDistrictCourt
                    : direction === 'outbound'
                    ? copy.outbound
                    : copy.inbound}
                </span>
              </button>
            </div>

            <nav aria-label="Journey Mode Tabs" className="inline-flex rounded-full border border-white/15 bg-slate-900 p-0.5">
              {(
                [
                  { id: 'station', label: copy.modeStation },
                  { id: 'in-train', label: copy.modeInTrain },
                  { id: 'exit', label: copy.modeExit },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    audioQueue.unlockAudio();
                    setAutoDetect(false);
                    setMode(tab.id);
                  }}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-bold transition cursor-pointer ${
                    mode === tab.id ? 'text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                  style={mode === tab.id ? { backgroundColor: activeLine.color } : undefined}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content: Responsive Mobile or Desktop Projector Split */}
      <main
        className={`mx-auto px-3 py-4 ${
          desktopLayout === 'mobile-frame'
            ? 'max-w-6xl lg:grid lg:grid-cols-[410px_1fr] lg:items-start lg:gap-6'
            : 'max-w-3xl'
        }`}
      >
        {/* Primary Phone View Column */}
        <div
          className={`space-y-3 ${
            desktopLayout === 'mobile-frame'
              ? 'mx-auto w-full max-w-[410px] lg:rounded-[32px] lg:border lg:border-white/15 lg:bg-[#0D1320] lg:p-3.5 lg:shadow-2xl'
              : ''
          }`}
        >
          {mode === 'station' && (
            <StationView
              language={language}
              line={activeLine}
              station={fromStation}
              nextStation={toStation}
              pack={activePack}
              etaToDepartureSec={etaSeconds}
              onSelectLine={(lid) => setLineId(lid)}
              onBoardTrain={() => {
                audioQueue.unlockAudio();
                setMode('in-train');
                void triggerLiveNarration();
              }}
              onExploreAround={() => {
                setDestinationId(fromStation.id);
                setMode('exit');
              }}
            />
          )}

          {mode === 'in-train' && (
            <>
              <MetroWindow
                language={language}
                line={activeLine}
                segment={activeSegment}
                fromStation={fromStation}
                toStation={toStation}
                passThroughStations={passThroughStations}
                etaSeconds={etaSeconds}
                isTunnel={isTunnel}
                isLiveMode={liveSentences.length > 0}
                audioFirst={audioFirst}
                muted={muted}
                paused={paused}
                showCaptions={showCaptions}
                isSpeaking={audioQueue.isSpeaking}
                captionText={captionText}
                activeFact={activeFact}
                activeLiveSentence={activeLiveSentence}
                isClosingActive={isClosingActive}
                closingText={closingText}
                eraView={eraView}
                onEraViewChange={setEraView}
                onToggleMuted={() => {
                  audioQueue.unlockAudio();
                  setMuted((m) => !m);
                }}
                onTogglePaused={() => {
                  audioQueue.unlockAudio();
                  setPaused((p) => !p);
                }}
                onToggleCaptions={() => setShowCaptions((c) => !c)}
                onNextFact={() => {
                  audioQueue.unlockAudio();
                  setIsClosingActive(false);
                  if (liveSentences.length > 0 && liveSentenceIdx < liveSentences.length - 1) {
                    setLiveSentenceIdx((i) => i + 1);
                  } else {
                    setLiveSentences([]);
                    setFactCursor((c) => c + 1);
                  }
                }}
                onNarrateLiveNow={() => {
                  audioQueue.unlockAudio();
                  void triggerLiveNarration();
                }}
                onCaptureFrameForAsk={(frame) => {
                  setAttachedFrame(frame);
                  void handleAskSubmit("What's outside the metro window right here?");
                }}
              />

              <JourneyTelemetryBar
                language={language}
                line={activeLine}
                stations={lineStations}
                currentStation={fromStation}
                nextStation={toStation}
                destinationId={destinationId}
                etaSeconds={etaSeconds}
                totalSegmentSeconds={targetSegSec}
                distanceToNextM={distanceToNextM}
                speedKmh={geo.speedKmh}
                isObservedTiming={isObservedTiming}
                observedCount={observedCount}
                demoPlaying={demoPlaying}
                demoSpeed={demoSpeed}
                autoDetect={autoDetect}
                onChangeDestination={(id) => setDestinationId(id)}
                onManualStopSelect={handleManualStopSelect}
                onToggleDemo={() => {
                  audioQueue.unlockAudio();
                  setDemoPlaying((d) => !d);
                }}
                onToggleDemoSpeed={() => setDemoSpeed((s) => (s === 1 ? 4 : 1))}
                onToggleAutoDetect={() => setAutoDetect((a) => !a)}
                onLogHopNow={handleLogHopNow}
                onResetObserved={() => {
                  clearObservedTimings();
                  setObservedTimings({});
                }}
              />

              <button
                type="button"
                onClick={() => {
                  setAutoDetect(false);
                  setMode('exit');
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-slate-900 px-4 text-xs font-bold text-slate-100 hover:bg-slate-800 cursor-pointer"
              >
                <Compass className="h-4 w-4" style={{ color: activeLine.color }} />
                <span>{copy.gotOffCta}</span>
              </button>
            </>
          )}

          {mode === 'exit' && (
            <ExitView
              language={language}
              line={activeLine}
              station={currentStationForView}
              pack={activePack}
              forceOffline={telemetry.forceOffline}
              onSpeakSummary={(txt) => {
                audioQueue.unlockAudio();
                audioQueue.speakSingle(txt, language, false);
              }}
            />
          )}

          {/* In mobile/expanded layout, render Ask/Receipts + Telemetry right below */}
          <div className={desktopLayout === 'mobile-frame' ? 'lg:hidden space-y-3' : 'space-y-3'}>
            <ReceiptsAndAsk
              language={language}
              line={activeLine}
              attachedFrame={attachedFrame}
              receiptsMode={receiptsMode}
              askLoading={askLoading}
              askResult={askResult}
              askError={askError}
              onToggleReceipts={() => setReceiptsMode((r) => !r)}
              onClearFrame={() => setAttachedFrame(null)}
              onSubmitQuestion={handleAskSubmit}
              onSpeakGrounded={(txt) => {
                audioQueue.unlockAudio();
                audioQueue.speakSingle(txt, language, false);
              }}
            />

            <TelemetryDrawer
              language={language}
              lineColor={activeLine.color}
              telemetry={telemetry}
              landmarks={LANDMARKS}
              onToggleForceOffline={() =>
                setTelemetry((t) => ({
                  ...t,
                  forceOffline: !t.forceOffline,
                  fallbackLevel: !t.forceOffline ? 3 : serverAvailable ? 1 : 3,
                }))
              }
              onToggleForceSlow={() =>
                setTelemetry((t) => ({ ...t, forceSlowNetwork: !t.forceSlowNetwork }))
              }
              onReplayIntro={() => setShowIntro(true)}
            />
          </div>
        </div>

        {/* Desktop Projector Companion Panel (Receipts + Route + Telemetry side-by-side) */}
        {desktopLayout === 'mobile-frame' && (
          <aside className="hidden lg:block space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[#141B29] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Judge Companion Panel · {activeLine.name[language]}
                  </span>
                  <h2 className="text-lg font-extrabold text-white">
                    Live Receipts, Grounding &amp; Corridor Map
                  </h2>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: activeLine.color }}
                >
                  {activeLine.tier === 1 ? 'Tier 1 · Verified Pack' : `Tier ${activeLine.tier} Preview`}
                </span>
              </div>

              {/* Station Dots Mini-Strip */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {lineStations.map((st, idx) => {
                  const isCurrent = st.id === fromStation.id;
                  const isNext = st.id === toStation.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleManualStopSelect(st.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        isCurrent
                          ? 'text-white shadow'
                          : isNext
                          ? 'border-sky-400/60 bg-sky-950/40 text-sky-200'
                          : st.status === 'closed_passthrough'
                          ? 'border-dashed border-amber-400/40 bg-slate-900/50 text-amber-300'
                          : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                      }`}
                      style={
                        isCurrent
                          ? { backgroundColor: activeLine.color, borderColor: activeLine.color }
                          : undefined
                      }
                    >
                      {idx + 1}. {st.name[language]}
                    </button>
                  );
                })}
              </div>
            </div>

            <ReceiptsAndAsk
              language={language}
              line={activeLine}
              attachedFrame={attachedFrame}
              receiptsMode={receiptsMode}
              askLoading={askLoading}
              askResult={askResult}
              askError={askError}
              onToggleReceipts={() => setReceiptsMode((r) => !r)}
              onClearFrame={() => setAttachedFrame(null)}
              onSubmitQuestion={handleAskSubmit}
              onSpeakGrounded={(txt) => {
                audioQueue.unlockAudio();
                audioQueue.speakSingle(txt, language, false);
              }}
            />

            <TelemetryDrawer
              language={language}
              lineColor={activeLine.color}
              telemetry={telemetry}
              landmarks={LANDMARKS}
              onToggleForceOffline={() =>
                setTelemetry((t) => ({
                  ...t,
                  forceOffline: !t.forceOffline,
                  fallbackLevel: !t.forceOffline ? 3 : serverAvailable ? 1 : 3,
                }))
              }
              onToggleForceSlow={() =>
                setTelemetry((t) => ({ ...t, forceSlowNetwork: !t.forceSlowNetwork }))
              }
              onReplayIntro={() => setShowIntro(true)}
            />
          </aside>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-[11px] text-slate-400">
        <p>{copy.footerCredit}</p>
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowIntro(true)}
            className="underline hover:text-slate-200 cursor-pointer"
          >
            {copy.replayIntro}
          </button>
          <span>·</span>
          <span>Zero GPS coordinates stored on server</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
