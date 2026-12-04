import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type Language = 'en' | 'hi' | 'mr';

export interface GroundingSource {
  title: string;
  url: string;
  placeId?: string;
  kind?: 'web' | 'maps' | 'pack';
}

export interface BudgetBreakdown {
  etaSeconds: number;
  expectedLatencySec: number;
  closingReserveSec: number;
  wps: number;
  wordBudget: number;
}

const DEFAULT_WPS: Record<Language, number> = {
  en: 2.5,
  hi: 2.2,
  mr: 2.1,
};

const TTS_STYLE_BY_LANG: Record<Language, string> = {
  en: 'Warm, clear Indian English transit guide narrator',
  hi: 'Warm, conversational Hindi transit guide narrator',
  mr: 'Warm, authentic Pune Marathi transit guide narrator',
};

let cachedClientKey = '';
let cachedClient: GoogleGenAI | null = null;
let cachedTtsClientKey = '';
let cachedTtsClient: GoogleGenAI | null = null;

const UNSUPPORTED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
]);

export function getModelChain(): string[] {
  const envModel = process.env.GEMINI_MODEL?.trim();
  const validEnvModel = envModel && !UNSUPPORTED_MODELS.has(envModel) ? envModel : null;
  return Array.from(
    new Set([
      ...(validEnvModel ? [validEnvModel] : []),
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
    ])
  );
}

export function getTtsModelChain(): string[] {
  const primary = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-lite-tts';
  return Array.from(new Set([primary, 'gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']));
}

export function getApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || process.env.API_KEY?.trim() || '';
}

export function getClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (cachedClient && cachedClientKey === apiKey) {
    return cachedClient;
  }
  cachedClientKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedClient;
}

export function getTtsClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (cachedTtsClient && cachedTtsClientKey === apiKey) {
    return cachedTtsClient;
  }
  cachedTtsClientKey = apiKey;
  // speechMetadata and speechConfig require v1beta in @google/genai >= 3.0.0
  cachedTtsClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedTtsClient;
}

function isGemini4Model(model: string): boolean {
  return model.startsWith('gemini-4-');
}

export function computeWordBudget(
  etaSeconds: number,
  language: Language,
  observedWps?: number
): BudgetBreakdown {
  const defaultRate = DEFAULT_WPS[language] ?? 2.3;
  const wps =
    typeof observedWps === 'number' && observedWps >= 1.2 && observedWps <= 4.2
      ? Number(observedWps.toFixed(2))
      : defaultRate;
  const expectedLatencySec = 3.5;
  const closingReserveSec = 7.0;
  const safetyMargin = 0.85;
  const raw = (etaSeconds - expectedLatencySec - closingReserveSec) * wps * safetyMargin;
  const wordBudget = Math.max(12, Math.floor(raw));
  return {
    etaSeconds,
    expectedLatencySec,
    closingReserveSec,
    wps,
    wordBudget,
  };
}

export function extractJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      return JSON.parse(cleaned.slice(first, last + 1)) as T;
    }
    throw new Error('Failed to parse JSON from Gemini response');
  }
}

export function extractGroundingSources(response: unknown): GroundingSource[] {
  const candidates = (response as { candidates?: unknown[] })?.candidates ?? [];
  if (!candidates.length) return [];
  const metadata = (
    candidates[0] as {
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { title?: string; uri?: string };
          maps?: {
            title?: string;
            uri?: string;
            placeId?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{ uri?: string; title?: string }>;
            };
          };
        }>;
      };
    }
  )?.groundingMetadata;

  const chunks = metadata?.groundingChunks ?? [];
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  for (const chunk of chunks) {
    if (chunk.web?.uri && !seen.has(chunk.web.uri)) {
      seen.add(chunk.web.uri);
      sources.push({
        title: chunk.web.title || 'Google Search Source',
        url: chunk.web.uri,
        kind: 'web',
      });
    }
    if (chunk.maps?.uri && !seen.has(chunk.maps.uri)) {
      seen.add(chunk.maps.uri);
      sources.push({
        title: chunk.maps.title || 'Google Maps Place',
        url: chunk.maps.uri,
        placeId: chunk.maps.placeId || undefined,
        kind: 'maps',
      });
    }
    const snippets = chunk.maps?.placeAnswerSources?.reviewSnippets ?? [];
    for (const snippet of snippets) {
      if (snippet.uri && !seen.has(snippet.uri)) {
        seen.add(snippet.uri);
        sources.push({
          title: snippet.title || chunk.maps?.title || 'Google Maps Review',
          url: snippet.uri,
          placeId: chunk.maps?.placeId || undefined,
          kind: 'maps',
        });
      }
    }
  }
  return sources;
}

export function normalizePcmToWav(rawBuffer: Buffer, sampleRate = 24000): Buffer {
  if (rawBuffer.length >= 4 && rawBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuffer;
  }
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawBuffer]);
}

export function isQuotaError(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message || err || '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota')
  );
}

export async function generatePlain(
  ai: GoogleGenAI,
  contents: unknown,
  options?: { jsonSchema?: Record<string, unknown>; preferJsonMime?: boolean }
): Promise<{ text: string; modelUsed: string }> {
  const models = getModelChain();
  let lastError: unknown = null;

  for (const model of models) {
    try {
      const config: Record<string, unknown> = {};
      if (isGemini4Model(model)) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (options?.preferJsonMime) {
        config.responseMimeType = 'application/json';
      }
      if (options?.jsonSchema && options?.preferJsonMime) {
        config.responseSchema = options.jsonSchema;
      }

      const response = await ai.models.generateContent({
        model,
        contents: contents as never,
        config: Object.keys(config).length > 0 ? (config as never) : undefined,
      });
      const text = response.text ?? '';
      if (!text.trim()) throw new Error('Empty response text from Gemini');
      return { text, modelUsed: model };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Plain Gemini generation failed');
}

export async function generateGrounded(
  ai: GoogleGenAI,
  contents: unknown,
  options: {
    lat?: number;
    lng?: number;
    toolMode?: 'search' | 'maps';
    jsonSchema?: Record<string, unknown>;
    preferJsonMime?: boolean;
  }
): Promise<{ text: string; sources: GroundingSource[]; modelUsed: string }> {
  const models = getModelChain();
  const hasCoords = typeof options.lat === 'number' && typeof options.lng === 'number';
  const mode = options.toolMode ?? 'search';

  const attempts: Array<{
    model: string;
    tool: 'maps' | 'search';
    useCoords: boolean;
    useJsonMime: boolean;
    useSchema: boolean;
  }> = [];

  for (const model of models) {
    if (mode === 'maps') {
      // googleMaps MUST NOT be combined with googleSearch or responseMimeType/responseSchema
      attempts.push({
        model,
        tool: 'maps',
        useCoords: hasCoords,
        useJsonMime: false,
        useSchema: false,
      });
      attempts.push({
        model,
        tool: 'search',
        useCoords: false,
        useJsonMime: false,
        useSchema: false,
      });
    } else {
      if (options.preferJsonMime) {
        attempts.push({
          model,
          tool: 'search',
          useCoords: false,
          useJsonMime: true,
          useSchema: Boolean(options.jsonSchema),
        });
      }
      attempts.push({
        model,
        tool: 'search',
        useCoords: false,
        useJsonMime: false,
        useSchema: false,
      });
    }
  }

  let lastError: unknown = null;

  for (const attempt of attempts) {
    try {
      const config: Record<string, unknown> = {
        tools: attempt.tool === 'maps' ? [{ googleMaps: {} }] : [{ googleSearch: {} }],
      };
      if (isGemini4Model(attempt.model)) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (attempt.tool === 'maps' && attempt.useCoords && hasCoords) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: options.lat,
              longitude: options.lng,
            },
          },
        };
      }
      if (attempt.tool === 'search' && attempt.useJsonMime) {
        config.responseMimeType = 'application/json';
        if (attempt.useSchema && options.jsonSchema) {
          config.responseSchema = options.jsonSchema;
        }
      }

      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: contents as never,
        config: config as never,
      });

      const text = response.text ?? '';
      if (!text.trim()) {
        throw new Error('Empty response text from Gemini');
      }
      return {
        text,
        sources: extractGroundingSources(response),
        modelUsed: attempt.model,
      };
    } catch (err) {
      lastError = err;
      if (isQuotaError(err) && attempt.tool === 'search') {
        break;
      }
    }
  }

  throw lastError ?? new Error('All grounded Gemini attempts failed');
}

export async function generateTtsAudio(
  ttsAi: GoogleGenAI,
  text: string,
  language: Language,
  voiceName = 'Kore'
): Promise<{ wavBuffer: Buffer; modelUsed: string }> {
  const models = getTtsModelChain();
  const style = TTS_STYLE_BY_LANG[language] ?? TTS_STYLE_BY_LANG.en;

  let lastError: unknown = null;

  for (const model of models) {
    try {
      const response = await ttsAi.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style,
                },
              } as never,
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        } as never,
      });

      const parts =
        (
          response.candidates?.[0]?.content?.parts as Array<{
            inlineData?: { data?: string; mimeType?: string };
          }>
        ) ?? [];

      for (const part of parts) {
        const b64 = part.inlineData?.data;
        if (b64) {
          const decoded = Buffer.from(b64, 'base64');
          const wavBuffer = normalizePcmToWav(decoded, 24000);
          return { wavBuffer, modelUsed: model };
        }
      }
      throw new Error(`No inline audio data returned from ${model}`);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error('All Gemini TTS models failed');
}

export function buildImageParts(question: string, frameBase64?: string): unknown {
  if (!frameBase64) return question;
  const cleaned = frameBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
  if (!cleaned) return question;
  return {
    parts: [
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: cleaned,
        },
      },
      { text: question },
    ],
  };
}
