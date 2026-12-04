import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeftRight,
  Compass,
  MapPin,
  Mountain,
  TrainFront,
  WifiOff,
} from 'lucide-react';
import { CorridorAndLandmarks } from './components/CorridorAndLandmarks';
import { ExitView } from './components/ExitView';
import { JourneyTelemetryBar } from './components/JourneyTelemetryBar';
import { MetroWindow } from './components/MetroWindow';
import { OpeningIntro } from './components/OpeningIntro';
import { ReceiptsAndAsk } from './components/ReceiptsAndAsk';
import { StationView } from './components/StationView';
import { useAudioQueue } from './hooks/useAudioQueue';
import { useGeolocation } from './hooks/useGeolocation';
import {
  AskResponse,
  CommuterMode,
  Direction,
  JourneyMode,
  Language,
  LineId,
  NarrateResponse,
  NarrateSentence,
} from './types/peth';
import { UI_COPY } from './utils/i18n';
import {
  LANDMARKS,
  LINES,
  LINE_BY_ID,
  PACK_BY_SEGMENT_ID,
  STATION_BY_ID,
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
  const [showIntro, setShowIntro] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [lineId, setLineId] = useState<LineId>('pink');
  const [direction, setDirection] = useState<Direction>('outbound');
  const [mode, setMode] = useState<JourneyMode>('in-train');
  const [audioFirst, setAudioFirst] = useState(false);
  const [commuterMode, setCommuterMode] = useState<CommuterMode>('newcomer');
  const [forceOffline, setForceOffline] = useState(false);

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
  const [isNarratingLive, setIsNarratingLive] = useState(false);
  const [recentFactIds, setRecentFactIds] = useState<string[]>([]);
  const [observedWps, setObservedWps] = useState<Record<Language, number>>({
    en: 2.5,
    hi: 2.2,
    mr: 2.1,
  });

  const [attachedFrame, setAttachedFrame] = useState<string | null>(null);
  const [receiptsMode, setReceiptsMode] = useState(false);
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [serverAvailable, setServerAvailable] = useState(false);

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

  const { seconds: targetSegSec } = getSegmentTargetSeconds(activeSegment, observedTimings);
  const [etaSeconds, setEtaSeconds] = useState(targetSegSec);

  const activePack = PACK_BY_SEGMENT_ID[activeSegment.id] || null;
  const activeFact = activePack?.facts?.[factCursor % Math.max(1, activePack.facts.length)] || null;
  const isTunnel = !activeSegment.elevated;

  const hopStartAtRef = useRef<number>(Date.now());
  const closingFiredForSegRef = useRef<string | null>(null);
  const narrateInFlightRef = useRef<boolean>(false);

  const geo = useGeolocation(!showIntro);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setServerAvailable(Boolean(data.hasGeminiKey));
        }
      })
      .catch(() => {
        setServerAvailable(false);
      });
  }, []);

  const handleWpsMeasured = useCallback((lang: Language, wps: number) => {
    setObservedWps((prev) => ({ ...prev, [lang]: wps }));
  }, []);

  const {
    audioUnlocked,
    isSpeaking,
    unlockAudio,
    prefetchText,
    enqueueAndPlay,
    speakSingle,
    stopPlayback,
  } = useAudioQueue({
    muted,
    paused,
    etaSeconds,
    forceOffline,
    useServerTts: serverAvailable && !forceOffline,
    onWpsMeasured: handleWpsMeasured,
    onActiveIndexChange: (idx) => {
      if (liveSentences.length > 0) {
        setLiveSentenceIdx(idx);
      }
    },
  });

  // Reset route state & stop audio when line or direction switches
  useEffect(() => {
    stopPlayback();
    setSegmentIndex(0);
    setFactCursor(0);
    setLiveSentences([]);
    setIsClosingActive(false);
    setAskResult(null);
    setAskError(null);
    closingFiredForSegRef.current = null;
    hopStartAtRef.current = Date.now();
    const stations = getLineStations(lineId, direction);
    if (stations.length > 0) {
      setDestinationId(stations[stations.length - 1].id);
    }
  }, [lineId, direction, stopPlayback]);

  // Reset countdown & stop stale audio when segment changes
  useEffect(() => {
    stopPlayback();
    setEtaSeconds(targetSegSec);
    setFactCursor(0);
    setLiveSentences([]);
    setLiveSentenceIdx(0);
    setLiveClosingLine(null);
    setIsClosingActive(false);
    closingFiredForSegRef.current = null;
    hopStartAtRef.current = Date.now();
  }, [activeSegment.id, targetSegSec, stopPlayback]);

  // Stop simulation & audio cleanly when leaving in-train mode
  useEffect(() => {
    if (mode !== 'in-train') {
      setDemoPlaying(false);
      stopPlayback();
    }
  }, [mode, stopPlayback]);

  // Pre-fetch closing announcement only when audio has been unlocked and active
  useEffect(() => {
    if (
      showIntro ||
      mode !== 'in-train' ||
      !activePack ||
      muted ||
      paused ||
      !audioUnlocked ||
      !serverAvailable ||
      forceOffline
    ) {
      return;
    }
    const closing = liveClosingLine || activePack.closingLine[language];
    prefetchText(closing, language);
  }, [
    activePack,
    audioUnlocked,
    forceOffline,
    language,
    liveClosingLine,
    mode,
    muted,
    paused,
    prefetchText,
    serverAvailable,
    showIntro,
  ]);

  const triggerLiveNarration = useCallback(async () => {
    if (narrateInFlightRef.current) return;

    if (forceOffline || !serverAvailable || etaSeconds < 8) {
      if (activeFact) {
        setLiveSentences([]);
        setPaused(false);
        speakSingle(activeFact.text[language], language, false);
      }
      return;
    }

    narrateInFlightRef.current = true;
    setIsNarratingLive(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);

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
          observedWps: observedWps[language],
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

      if (!paused && data.sentences.length > 0) {
        enqueueAndPlay(
          data.sentences.map((s) => ({
            id: s.factId,
            text: s.text,
            language,
          }))
        );
      }
    } catch {
      setLiveSentences([]);
      if (activeFact && !paused) {
        speakSingle(activeFact.text[language], language, false);
      }
    } finally {
      window.clearTimeout(timer);
      narrateInFlightRef.current = false;
      setIsNarratingLive(false);
    }
  }, [
    activeFact,
    activePack,
    activeSegment.id,
    attachedFrame,
    commuterMode,
    direction,
    enqueueAndPlay,
    etaSeconds,
    forceOffline,
    fromStation.lat,
    fromStation.lng,
    fromStation.name.en,
    geo.lat,
    geo.lng,
    language,
    observedWps,
    passThroughStations,
    paused,
    recentFactIds,
    serverAvailable,
    speakSingle,
    toStation.name.en,
  ]);

  // Countdown tick ONLY during Demo Ride or active live GPS movement
  useEffect(() => {
    if (showIntro || mode !== 'in-train') return;
    const isMovingLive = !geo.isStale && geo.speedMs !== null && geo.speedMs >= 1.5;
    if (!demoPlaying && !isMovingLive) return;

    const tick = window.setInterval(() => {
      setEtaSeconds((prev) => {
        const step = demoPlaying ? demoSpeed : 1;
        const next = Math.max(0, prev - step);

        if (next <= 7 && next > 0 && closingFiredForSegRef.current !== activeSegment.id) {
          closingFiredForSegRef.current = activeSegment.id;
          setIsClosingActive(true);
          const closing = liveClosingLine || activePack?.closingLine[language] || '';
          if (closing && !paused) {
            speakSingle(closing, language, true);
          }
        }

        if (next === 0) {
          if (safeSegmentIdx < lineSegments.length - 1) {
            setSegmentIndex((i) => i + 1);
          } else {
            setDemoPlaying(false);
          }
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [
    activePack,
    activeSegment.id,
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
    speakSingle,
  ]);

  // Cycle cached facts gently during Demo Ride
  useEffect(() => {
    if (
      showIntro ||
      mode !== 'in-train' ||
      paused ||
      !demoPlaying ||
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
  }, [
    activeFact,
    demoPlaying,
    isClosingActive,
    language,
    liveSentences.length,
    mode,
    paused,
    showIntro,
  ]);

  // Live GPS segment snapping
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
  }, [
    activeSegment.id,
    demoPlaying,
    direction,
    geo.isStale,
    geo.lat,
    geo.lng,
    geo.speedMs,
    lineSegments,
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
    if (mode === 'exit') {
      setDestinationId(stationId);
    }
  };

  const handleAskSubmit = async (question: string) => {
    unlockAudio();
    if (forceOffline) {
      setAskError('Offline mode is enabled. Turn off Offline Mode to ask live questions.');
      return;
    }

    setAskLoading(true);
    setAskError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14000);

    try {
      const resp = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question,
          segmentId: activeSegment.id,
          stationName: mode === 'exit' ? currentStationForView.name.en : toStation.name.en,
          lat: geo.lat ?? (mode === 'exit' ? currentStationForView.lat : toStation.lat),
          lng: geo.lng ?? (mode === 'exit' ? currentStationForView.lng : toStation.lng),
          language,
          frameBase64: attachedFrame ?? undefined,
          receiptsMode,
          factPack: activePack?.facts ?? [],
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({}));
        if (resp.status === 503) {
          throw new Error(
            'Live Q&A needs a Gemini API key. Select one in Settings > Secrets to enable live answers.'
          );
        }
        throw new Error(errBody.error || 'Could not reach the guide service.');
      }
      const data = (await resp.json()) as AskResponse;
      setServerAvailable(true);
      setAskResult(data);
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch a live answer right now. Please try again.'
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

  const currentStationForView =
    mode === 'exit' ? STATION_BY_ID[destinationId] || fromStation : fromStation;

  const navItems: Array<{ id: JourneyMode; label: string; icon: typeof TrainFront }> = [
    { id: 'station', label: copy.modeStation, icon: MapPin },
    { id: 'in-train', label: copy.modeInTrain, icon: TrainFront },
    { id: 'exit', label: copy.modeExit, icon: Compass },
  ];

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 pb-20 md:pb-8">
      {showIntro && (
        <OpeningIntro
          language={language}
          lineColor={activeLine.color}
          landmarks={LANDMARKS}
          onDone={() => {
            unlockAudio();
            setShowIntro(false);
          }}
        />
      )}

      {/* Minimalist 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-white/[0.08] bg-[#090D16]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-6 px-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <TrainFront className="h-5 w-5" style={{ color: activeLine.color }} />
            <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
              {copy.appTitle}
            </span>
          </div>

          {/* Zone 2: Primary Journey Mode Navigation (Desktop) */}
          <nav aria-label="Journey views" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    setMode(item.id);
                  }}
                  className={`relative flex h-14 items-center text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
                      style={{ backgroundColor: activeLine.color }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher */}
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#101624] p-0.5 shrink-0">
            {(['en', 'hi', 'mr'] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  unlockAudio();
                  setLanguage(l);
                }}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  language === l ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
                style={language === l ? { backgroundColor: activeLine.color } : undefined}
              >
                {l === 'en' ? 'EN' : l === 'hi' ? 'हिं' : 'मरा'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Route Context Toolbar (Non-Sticky) */}
      <div className="border-b border-white/[0.06] bg-[#0B101C]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Line Selector + Direction */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#101624] p-1">
              {LINES.map((line) => {
                const selected = line.id === lineId;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => setLineId(line.id)}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: line.color }}
                    />
                    <span>{line.shortName}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setDirection((d) => (d === 'outbound' ? 'inbound' : 'outbound'))
              }
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#101624] px-3.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" style={{ color: activeLine.color }} />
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

          {/* Rider Display & Depth Preferences */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCommuterMode((m) => (m === 'daily' ? 'newcomer' : 'daily'))
              }
              className="min-h-[40px] rounded-xl border border-white/10 bg-[#101624] px-3 text-xs font-medium text-slate-300 transition hover:text-white cursor-pointer whitespace-nowrap"
            >
              {commuterMode === 'daily' ? copy.quickCommuter : copy.explorer}
            </button>
            <button
              type="button"
              onClick={() => setAudioFirst((v) => !v)}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                audioFirst
                  ? 'border-amber-400/50 bg-amber-950/30 text-amber-200'
                  : 'border-white/10 bg-[#101624] text-slate-300 hover:text-white'
              }`}
              title="Increase text size for easy reading"
            >
              <Accessibility className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copy.audioFirst}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="hidden sm:flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#101624] px-3 text-xs font-medium text-slate-300 transition hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Mountain className="h-3.5 w-3.5" style={{ color: activeLine.color }} />
              <span>{copy.replayIntro}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Journey Column */}
          <div className="space-y-4 lg:col-span-7">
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
                  unlockAudio();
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
                  fromStation={fromStation}
                  toStation={toStation}
                  passThroughStations={passThroughStations}
                  etaSeconds={etaSeconds}
                  totalSegmentSeconds={targetSegSec}
                  isTunnel={isTunnel}
                  isLiveMode={liveSentences.length > 0}
                  isNarratingLive={isNarratingLive}
                  audioFirst={audioFirst}
                  muted={muted}
                  paused={paused}
                  showCaptions={showCaptions}
                  isSpeaking={isSpeaking}
                  captionText={captionText}
                  activeFact={activeFact}
                  activeLiveSentence={activeLiveSentence}
                  isClosingActive={isClosingActive}
                  closingText={closingText}
                  eraView={eraView}
                  onEraViewChange={setEraView}
                  onToggleMuted={() => {
                    unlockAudio();
                    setMuted((m) => !m);
                  }}
                  onTogglePaused={() => {
                    unlockAudio();
                    if (!isSpeaking && !paused) {
                      const textToSpeak = isClosingActive ? closingText : captionText;
                      if (textToSpeak) {
                        speakSingle(textToSpeak, language, isClosingActive);
                      }
                    } else {
                      setPaused((p) => !p);
                    }
                  }}
                  onToggleCaptions={() => setShowCaptions((c) => !c)}
                  onNextFact={() => {
                    unlockAudio();
                    setIsClosingActive(false);
                    if (liveSentences.length > 0 && liveSentenceIdx < liveSentences.length - 1) {
                      setLiveSentenceIdx((i) => i + 1);
                    } else {
                      setLiveSentences([]);
                      setFactCursor((c) => c + 1);
                    }
                  }}
                  onNarrateLiveNow={() => {
                    unlockAudio();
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
                  demoPlaying={demoPlaying}
                  demoSpeed={demoSpeed}
                  canPrevSegment={safeSegmentIdx > 0}
                  canNextSegment={safeSegmentIdx < lineSegments.length - 1}
                  onPrevSegment={() => setSegmentIndex((i) => Math.max(0, i - 1))}
                  onNextSegment={() =>
                    setSegmentIndex((i) => Math.min(lineSegments.length - 1, i + 1))
                  }
                  onChangeDestination={(id) => setDestinationId(id)}
                  onManualStopSelect={handleManualStopSelect}
                  onToggleDemo={() => {
                    unlockAudio();
                    setDemoPlaying((d) => !d);
                  }}
                  onToggleDemoSpeed={() => setDemoSpeed((s) => (s === 1 ? 4 : 1))}
                />

                <button
                  type="button"
                  onClick={() => {
                    setDestinationId(toStation.id);
                    setMode('exit');
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#101624] px-4 text-sm font-medium text-slate-200 transition hover:bg-slate-800/80 cursor-pointer"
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
                forceOffline={forceOffline}
                serverAvailable={serverAvailable}
                onSpeakSummary={(txt) => {
                  unlockAudio();
                  speakSingle(txt, language, false);
                }}
              />
            )}
          </div>

          {/* Companion Column: Ask + Route Stops + Landmarks */}
          <aside className="space-y-4 lg:col-span-5">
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
                unlockAudio();
                speakSingle(txt, language, false);
              }}
            />

            <CorridorAndLandmarks
              language={language}
              line={activeLine}
              stations={lineStations}
              currentStationId={mode === 'exit' ? currentStationForView.id : fromStation.id}
              nextStationId={toStation.id}
              landmarks={LANDMARKS}
              onSelectStation={handleManualStopSelect}
              onOpenSkyline={() => setShowIntro(true)}
            />
          </aside>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-6 text-xs text-slate-500">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{copy.footerCredit}</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setForceOffline((v) => !v)}
              className={`inline-flex items-center gap-1.5 transition cursor-pointer ${
                forceOffline ? 'text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span>{forceOffline ? 'Offline Mode Active' : 'Use Offline Mode'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 grid h-14 grid-cols-3 border-t border-white/10 bg-[#090D16]/95 backdrop-blur-md md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                unlockAudio();
                setMode(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition cursor-pointer ${
                active ? 'text-white' : 'text-slate-400'
              }`}
            >
              <Icon
                className="h-5 w-5"
                style={active ? { color: activeLine.color } : undefined}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
