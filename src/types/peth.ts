export type Language = 'en' | 'hi' | 'mr';
export type LineId = 'pink' | 'purple' | 'aqua' | 'orange';
export type Direction = 'outbound' | 'inbound';
export type JourneyMode = 'station' | 'in-train' | 'exit';
export type CommuterMode = 'daily' | 'newcomer';
export type FallbackLevel = 1 | 2 | 3 | 4;

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface MetroLine {
  id: LineId;
  name: LocalizedText;
  shortName: string;
  corridor: LocalizedText;
  color: string;
  status: 'operational' | 'operational_partial' | 'proposed';
  tier: 1 | 2 | 3;
  operator: string;
}

export interface MetroStation {
  id: string;
  lineIds: LineId[];
  orderByLine: Partial<Record<LineId, number>>;
  name: LocalizedText;
  lat: number;
  lng: number;
  status: 'open' | 'closed_passthrough' | 'proposed';
  elevated: boolean;
  interchangeLines: LineId[];
  exits: string[];
  nearbyLandmark: LocalizedText;
  tier: 1 | 2 | 3;
}

export interface MetroSegment {
  id: string;
  lineId: LineId;
  fromId: string;
  toId: string;
  scheduledSeconds: number;
  distanceKm: number;
  elevated: boolean;
  passThroughIds: string[];
  tier: 1 | 2 | 3;
}

export interface FactEntry {
  id: string;
  eraTag: 'then' | 'now' | 'both';
  text: LocalizedText;
  thenText: LocalizedText;
  nowText: LocalizedText;
  sourceTitle: string;
  sourceUrl: string;
  placeId: string;
  verified: boolean;
}

export interface SegmentPack {
  segmentId: string;
  tier: 1 | 2 | 3;
  verified: boolean;
  facts: FactEntry[];
  closingLine: LocalizedText;
}

export interface LandmarkItem {
  id: string;
  name: LocalizedText;
  eraYear: string;
  summary: LocalizedText;
  thenText: LocalizedText;
  nowText: LocalizedText;
  sourceTitle: string;
  sourceUrl: string;
}

export interface GroundingSource {
  title: string;
  url: string;
  placeId?: string;
  kind?: 'web' | 'maps' | 'pack';
}

export interface NarrateSentence {
  text: string;
  factId: string;
  eraTag: 'then' | 'now' | 'both';
  thenSummary: string;
  nowSummary: string;
  sourceTitle: string;
  sourceUrl: string;
  verified: boolean;
}

export interface BudgetBreakdown {
  etaSeconds: number;
  expectedLatencySec: number;
  closingReserveSec: number;
  wps: number;
  wordBudget: number;
}

export interface NarrateResponse {
  sentences: NarrateSentence[];
  closingLine: string;
  confidence: 'high' | 'medium';
  groundingSources: GroundingSource[];
  budgetBreakdown: BudgetBreakdown;
  modelUsed: string;
  latencyMs: number;
  fallbackLevel: 'live' | 'cached';
}

export interface AskResponse {
  receiptsMode: boolean;
  grounded: {
    answer: string;
    sources: GroundingSource[];
    confidence: 'high' | 'medium';
    latencyMs: number;
  };
  ungrounded?: {
    answer: string;
    sources: GroundingSource[];
    latencyMs: number;
  };
  modelUsed: string;
}

export interface NearbyPlace {
  name: string;
  category: string;
  distanceText: string;
  walkMinutes: number;
  openStatus: string;
  whyRelevant: string;
  mapsUrl: string;
  placeId: string;
}

export interface NearbyResponse {
  summary: string;
  places: NearbyPlace[];
  groundingSources: GroundingSource[];
  modelUsed: string;
  latencyMs: number;
  cached?: boolean;
}

export interface TelemetryLog {
  fallbackLevel: FallbackLevel;
  fallbackLabel: string;
  activeModel: string;
  activeTtsModel: string;
  lastNarrateMs: number | null;
  lastTtsMs: number | null;
  budgetBreakdown: BudgetBreakdown | null;
  observedWps: Record<Language, number>;
  groundingChunkCount: number;
  forceOffline: boolean;
  forceSlowNetwork: boolean;
}
