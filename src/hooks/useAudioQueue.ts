import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Language } from '../types/peth';

interface QueueItem {
  id: string;
  text: string;
  language: Language;
  isClosing?: boolean;
}

interface UseAudioQueueOptions {
  muted: boolean;
  paused: boolean;
  etaSeconds: number;
  forceOffline: boolean;
  useServerTts: boolean;
  onWpsMeasured?: (lang: Language, wps: number) => void;
  onActiveIndexChange?: (index: number) => void;
  onQueueExhausted?: () => void;
}

const SPEECH_LANG_TAGS: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

export function useAudioQueue(options: UseAudioQueueOptions) {
  const {
    muted,
    paused,
    etaSeconds,
    forceOffline,
    useServerTts,
    onWpsMeasured,
    onActiveIndexChange,
    onQueueExhausted,
  } = options;

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const inflightRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const queueRef = useRef<QueueItem[]>([]);
  const cursorRef = useRef<number>(0);
  const playbackTokenRef = useRef<number>(0);
  const etaRef = useRef<number>(etaSeconds);
  const mutedRef = useRef<boolean>(muted);
  const pausedRef = useRef<boolean>(paused);
  const forceOfflineRef = useRef<boolean>(forceOffline);
  const useServerTtsRef = useRef<boolean>(useServerTts);
  const fallbackTimerRef = useRef<number | null>(null);
  const onWpsMeasuredRef = useRef(onWpsMeasured);
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  const onQueueExhaustedRef = useRef(onQueueExhausted);

  etaRef.current = etaSeconds;
  mutedRef.current = muted;
  pausedRef.current = paused;
  forceOfflineRef.current = forceOffline;
  useServerTtsRef.current = useServerTts;
  onWpsMeasuredRef.current = onWpsMeasured;
  onActiveIndexChangeRef.current = onActiveIndexChange;
  onQueueExhaustedRef.current = onQueueExhausted;

  const unlockAudio = useCallback(() => {
    try {
      if (!audioCtxRef.current && typeof window !== 'undefined' && 'AudioContext' in window) {
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      if (!audioElRef.current) {
        const el = new Audio();
        el.preload = 'auto';
        audioElRef.current = el;
      }
      setAudioUnlocked(true);
    } catch {
      setAudioUnlocked(true);
    }
  }, []);

  const stopPlayback = useCallback(() => {
    playbackTokenRef.current += 1;
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onloadedmetadata = null;
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.removeAttribute('src');
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    queueRef.current = [];
    cursorRef.current = 0;
    setIsSpeaking(false);
  }, []);

  const fetchTtsBlobUrl = useCallback(
    async (text: string, language: Language): Promise<string | null> => {
      const clean = text.trim();
      if (!clean || forceOfflineRef.current || !useServerTtsRef.current) return null;

      const cacheKey = `${language}::${clean}`;
      const cached = blobCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const existing = inflightRef.current.get(cacheKey);
      if (existing) return existing;

      const promise = (async () => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 9000);

        try {
          const resp = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clean, language }),
            signal: controller.signal,
          });
          if (!resp.ok) {
            return null;
          }
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          blobCacheRef.current.set(cacheKey, url);
          return url;
        } catch {
          return null;
        } finally {
          window.clearTimeout(timer);
          inflightRef.current.delete(cacheKey);
        }
      })();

      inflightRef.current.set(cacheKey, promise);
      return promise;
    },
    []
  );

  const prefetchText = useCallback(
    (text: string, language: Language) => {
      if (!text.trim() || forceOfflineRef.current || mutedRef.current || !useServerTtsRef.current) {
        return;
      }
      void fetchTtsBlobUrl(text, language);
    },
    [fetchTtsBlobUrl]
  );

  const playNextItem = useCallback(
    async (token: number) => {
      if (token !== playbackTokenRef.current || pausedRef.current) return;

      const idx = cursorRef.current;
      const item = queueRef.current[idx];
      if (!item) {
        setIsSpeaking(false);
        onQueueExhaustedRef.current?.();
        return;
      }

      onActiveIndexChangeRef.current?.(idx);
      setIsSpeaking(true);

      const nextItem = queueRef.current[idx + 1];
      if (nextItem) {
        prefetchText(nextItem.text, nextItem.language);
      }

      const advance = () => {
        if (token !== playbackTokenRef.current) return;
        cursorRef.current = idx + 1;
        void playNextItem(token);
      };

      const words = item.text.trim().split(/\s+/).filter(Boolean).length;
      const estimatedDurationSec = Math.max(4, Math.ceil(words / 2.6));

      if (mutedRef.current) {
        fallbackTimerRef.current = window.setTimeout(advance, estimatedDurationSec * 1000);
        return;
      }

      const wavUrl = await fetchTtsBlobUrl(item.text, item.language);
      if (token !== playbackTokenRef.current || pausedRef.current) return;

      if (wavUrl) {
        const audio = audioElRef.current ?? new Audio();
        audioElRef.current = audio;
        audio.src = wavUrl;

        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            audio.onloadedmetadata = null;
            audio.onended = null;
            audio.onerror = null;
            resolve();
          };

          audio.onloadedmetadata = () => {
            const dur = audio.duration;
            if (Number.isFinite(dur) && dur > 0.4) {
              if (!item.isClosing && etaRef.current - dur < 7 && etaRef.current > 0) {
                audio.pause();
                finish();
                return;
              }
              if (words > 2) {
                onWpsMeasuredRef.current?.(item.language, Number((words / dur).toFixed(2)));
              }
            }
          };

          audio.onended = finish;
          audio.onerror = finish;

          audio.play().catch(() => {
            finish();
          });
        });

        if (token === playbackTokenRef.current && !pausedRef.current) {
          advance();
        }
        return;
      }

      // Fallback to browser SpeechSynthesis or timed captions
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && !mutedRef.current) {
        const utterance = new SpeechSynthesisUtterance(item.text);
        utterance.lang = SPEECH_LANG_TAGS[item.language];
        const voices = window.speechSynthesis.getVoices();
        const exactVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith(item.language)
        );
        if (exactVoice) utterance.voice = exactVoice;

        utterance.onend = advance;
        utterance.onerror = () => {
          fallbackTimerRef.current = window.setTimeout(advance, estimatedDurationSec * 1000);
        };
        window.speechSynthesis.speak(utterance);
      } else {
        fallbackTimerRef.current = window.setTimeout(advance, estimatedDurationSec * 1000);
      }
    },
    [fetchTtsBlobUrl, prefetchText]
  );

  const enqueueAndPlay = useCallback(
    (items: QueueItem[]) => {
      stopPlayback();
      queueRef.current = items;
      cursorRef.current = 0;
      if (items.length === 0) return;
      const token = playbackTokenRef.current;
      void playNextItem(token);
    },
    [playNextItem, stopPlayback]
  );

  const speakSingle = useCallback(
    (text: string, language: Language, isClosing = false) => {
      enqueueAndPlay([
        {
          id: `${Date.now()}`,
          text,
          language,
          isClosing,
        },
      ]);
    },
    [enqueueAndPlay]
  );

  useEffect(() => {
    if (paused) {
      if (audioElRef.current) audioElRef.current.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.pause();
      }
    } else {
      if (audioElRef.current && audioElRef.current.paused && audioElRef.current.src) {
        void audioElRef.current.play().catch(() => {});
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  }, [paused]);

  useEffect(() => {
    if (muted) {
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.muted = true;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else if (audioElRef.current) {
      audioElRef.current.muted = false;
    }
  }, [muted]);

  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      stopPlayback();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [stopPlayback]);

  return useMemo(
    () => ({
      audioUnlocked,
      isSpeaking,
      unlockAudio,
      prefetchText,
      enqueueAndPlay,
      speakSingle,
      stopPlayback,
    }),
    [
      audioUnlocked,
      isSpeaking,
      unlockAudio,
      prefetchText,
      enqueueAndPlay,
      speakSingle,
      stopPlayback,
    ]
  );
}
