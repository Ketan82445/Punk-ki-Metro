import { useEffect, useState } from 'react';

export interface GeoState {
  lat: number | null;
  lng: number | null;
  speedMs: number | null;
  speedKmh: number | null;
  accuracy: number | null;
  lastFixAt: number | null;
  permissionError: string | null;
  isStale: boolean;
}

export function useGeolocation(enabled: boolean): GeoState {
  const [state, setState] = useState<GeoState>({
    lat: null,
    lng: null,
    speedMs: null,
    speedKmh: null,
    accuracy: null,
    lastFixAt: null,
    permissionError: null,
    isStale: true,
  });

  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState((prev) => ({
        ...prev,
        permissionError: 'Geolocation unavailable in this browser; using timetable.',
        isStale: true,
      }));
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const speedMs = typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
          ? pos.coords.speed
          : null;
        setState({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speedMs,
          speedKmh: speedMs !== null ? Math.round(speedMs * 3.6) : null,
          accuracy: Math.round(pos.coords.accuracy),
          lastFixAt: Date.now(),
          permissionError: null,
          isStale: false,
        });
      },
      (err) => {
        setState((prev) => ({
          ...prev,
          permissionError: err.message || 'Location access declined; using timetable.',
          isStale: true,
        }));
      },
      {
        enableHighAccuracy: true,
        maximumAge: 4000,
        timeout: 12000,
      }
    );

    const staleTimer = window.setInterval(() => {
      setState((prev) => {
        if (!prev.lastFixAt) return prev;
        const stale = Date.now() - prev.lastFixAt > 15000 || (prev.accuracy ?? 0) > 250;
        return stale === prev.isStale ? prev : { ...prev, isStale: stale };
      });
    }, 3000);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(staleTimer);
    };
  }, [enabled]);

  return state;
}
