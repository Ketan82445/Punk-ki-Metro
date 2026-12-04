import rawLandmarks from '../data/landmarks.json';
import rawLines from '../data/lines.json';
import rawPacks from '../data/packs.json';
import rawSegments from '../data/segments.json';
import rawStations from '../data/stations.json';
import {
  Direction,
  LandmarkItem,
  LineId,
  MetroLine,
  MetroSegment,
  MetroStation,
  SegmentPack,
} from '../types/peth';

export const LINES = rawLines as MetroLine[];
export const STATIONS = rawStations as MetroStation[];
export const SEGMENTS = rawSegments as MetroSegment[];
export const PACKS = rawPacks as SegmentPack[];
export const LANDMARKS = rawLandmarks as LandmarkItem[];

export const OBSERVED_TIMINGS_KEY = 'peth_observed_timings';

export const LINE_BY_ID: Record<LineId, MetroLine> = Object.fromEntries(
  LINES.map((l) => [l.id, l])
) as Record<LineId, MetroLine>;

export const STATION_BY_ID: Record<string, MetroStation> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s])
);

export const PACK_BY_SEGMENT_ID: Record<string, SegmentPack> = Object.fromEntries(
  PACKS.map((p) => [p.segmentId, p])
);

export function getLineStations(lineId: LineId, direction: Direction): MetroStation[] {
  const filtered = STATIONS.filter((s) => s.lineIds.includes(lineId)).sort(
    (a, b) => (a.orderByLine[lineId] ?? 999) - (b.orderByLine[lineId] ?? 999)
  );
  // Pink line geographical data runs Maan (1) -> District Court (23).
  // Hackathon outbound ride starts at District Court (23) -> Maan (1).
  if (lineId === 'pink') {
    return direction === 'outbound' ? [...filtered].reverse() : filtered;
  }
  return direction === 'inbound' ? [...filtered].reverse() : filtered;
}

export function getLineSegments(lineId: LineId, direction: Direction): MetroSegment[] {
  const base = SEGMENTS.filter((seg) => seg.lineId === lineId);
  const needsReverse = lineId === 'pink' ? direction === 'outbound' : direction === 'inbound';
  if (!needsReverse) return base;
  return [...base].reverse().map((seg) => ({
    ...seg,
    fromId: seg.toId,
    toId: seg.fromId,
  }));
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function loadObservedTimings(): Record<string, number> {
  try {
    const raw = localStorage.getItem(OBSERVED_TIMINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveObservedTiming(segmentId: string, seconds: number): Record<string, number> {
  const current = loadObservedTimings();
  const clamped = Math.max(30, Math.min(600, Math.round(seconds)));
  const updated = { ...current, [segmentId]: clamped };
  try {
    localStorage.setItem(OBSERVED_TIMINGS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearObservedTimings(): void {
  try {
    localStorage.removeItem(OBSERVED_TIMINGS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getSegmentTargetSeconds(
  segment: MetroSegment,
  observed: Record<string, number>
): { seconds: number; isObserved: boolean } {
  if (typeof observed[segment.id] === 'number' && observed[segment.id] > 0) {
    return { seconds: observed[segment.id], isObserved: true };
  }
  return { seconds: segment.scheduledSeconds, isObserved: false };
}

export function findNearestSegmentMatch(
  lat: number,
  lng: number,
  segments: MetroSegment[]
): {
  segmentIndex: number;
  nearestStation: MetroStation;
  distanceToNearestM: number;
  distanceToNextM: number;
  progress: number;
} {
  let bestIdx = 0;
  let bestScore = Infinity;
  let bestProgress = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const from = STATION_BY_ID[seg.fromId];
    const to = STATION_BY_ID[seg.toId];
    if (!from || !to) continue;

    const dFrom = haversineMeters(lat, lng, from.lat, from.lng);
    const dTo = haversineMeters(lat, lng, to.lat, to.lng);
    const total = Math.max(50, haversineMeters(from.lat, from.lng, to.lat, to.lng));
    const score = dFrom + dTo - total * 0.4;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
      bestProgress = Math.max(0, Math.min(1, dFrom / (dFrom + dTo + 1)));
    }
  }

  const chosen = segments[bestIdx];
  const fromSt = STATION_BY_ID[chosen.fromId];
  const toSt = STATION_BY_ID[chosen.toId];
  const dFrom = haversineMeters(lat, lng, fromSt.lat, fromSt.lng);
  const dTo = haversineMeters(lat, lng, toSt.lat, toSt.lng);

  return {
    segmentIndex: bestIdx,
    nearestStation: dFrom <= dTo ? fromSt : toSt,
    distanceToNearestM: Math.min(dFrom, dTo),
    distanceToNextM: dTo,
    progress: bestProgress,
  };
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function offlineFactDisplaySeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(4, Math.ceil(words / 3));
}
