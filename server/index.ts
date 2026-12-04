import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Language,
  buildImageParts,
  computeWordBudget,
  extractGroundingSources,
  extractJson,
  generateGrounded,
  generatePlain,
  generateTtsAudio,
  getApiKey,
  getClient,
  getModelChain,
  getTtsModelChain,
  isQuotaError,
} from './gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function loadLocalEnv(): void {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

const app = express();
app.use(express.json({ limit: '4mb' }));

const NARRATE_SCHEMA: Record<string, unknown> = {
  type: 'OBJECT',
  properties: {
    sentences: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          text: { type: 'STRING' },
          factId: { type: 'STRING' },
          eraTag: { type: 'STRING' },
          thenSummary: { type: 'STRING' },
          nowSummary: { type: 'STRING' },
          sourceTitle: { type: 'STRING' },
          sourceUrl: { type: 'STRING' },
          verified: { type: 'BOOLEAN' },
        },
        required: ['text', 'factId', 'eraTag', 'sourceTitle', 'sourceUrl', 'verified'],
      },
    },
    closingLine: { type: 'STRING' },
    confidence: { type: 'STRING' },
  },
  required: ['sentences', 'closingLine', 'confidence'],
};

const NEARBY_SCHEMA: Record<string, unknown> = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    places: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          category: { type: 'STRING' },
          distanceText: { type: 'STRING' },
          walkMinutes: { type: 'NUMBER' },
          openStatus: { type: 'STRING' },
          whyRelevant: { type: 'STRING' },
          mapsUrl: { type: 'STRING' },
          placeId: { type: 'STRING' },
        },
        required: ['name', 'category', 'distanceText', 'walkMinutes', 'whyRelevant', 'mapsUrl'],
      },
    },
  },
  required: ['summary', 'places'],
};

const LANG_NAME: Record<Language, string> = {
  en: 'English (clear Indian English)',
  hi: 'Hindi (conversational Devanagari script)',
  mr: 'Marathi (natural, authentic Pune Devanagari script)',
};

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'peth',
    hasGeminiKey: Boolean(getApiKey()),
    models: getModelChain(),
    ttsModels: getTtsModelChain(),
    hasMapsPlacesKey: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/narrate', async (req: Request, res: Response) => {
  const startedAt = Date.now();
  const ai = getClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      fallback: true,
    });
    return;
  }

  try {
    const {
      segmentId = 'seg-18',
      fromStation = 'Agriculture College',
      toStation = 'District Court',
      passThroughLandmarks = [],
      direction = 'outbound',
      language = 'en',
      etaSeconds = 90,
      observedWps,
      lat,
      lng,
      commuterMode = 'newcomer',
      recentFactIds = [],
      factPack = [],
      frameBase64,
    } = req.body ?? {};

    const lang: Language = language === 'hi' || language === 'mr' ? language : 'en';
    const budgetBreakdown = computeWordBudget(Number(etaSeconds) || 45, lang, observedWps);
    const depthInstruction =
      commuterMode === 'daily'
        ? 'Commuter Depth: Quick Commuter — crisp 1-2 quick highlights, practical exit & landmark orientation, strictly under word budget.'
        : 'Commuter Depth: Explorer — vivid "Then vs Now" storytelling contrasting historic Pune with modern transit.';

    const prompt = `You are PETH (Place Explainer for Transit & Heritage), an accurate Pune Metro window-seat guide.

Route Context:
- Segment: ${segmentId} (${direction})
- From Station: ${fromStation}
- Approaching Next Stop: ${toStation}
- Closed Pass-Through Landmarks Passed Non-Stop: ${JSON.stringify(passThroughLandmarks)}
- Coordinates near train: ${typeof lat === 'number' && typeof lng === 'number' ? `${lat}, ${lng}` : 'Pune Metro Corridor'}
- Target Language: ${LANG_NAME[lang]}
- ${depthInstruction}
- Recently spoken fact IDs (DO NOT REPEAT these): ${JSON.stringify(recentFactIds)}
- Strictly obey total WORD BUDGET across ALL sentences combined: <= ${budgetBreakdown.wordBudget} words.

Verified Fact Pack for this segment (use as primary factual truth, preserving their exact sourceTitle and sourceUrl):
${JSON.stringify(factPack)}

Rules:
1. Speak in ${LANG_NAME[lang]}. Every sentence must be self-contained and natural to hear aloud.
2. NEVER invent historical dates, names, or URLs. Every factual claim must cite a verified fact from the pack OR a real Google Search / Google Maps grounding source.
3. If an image frame is attached and blurry/reflective, describe uncertain outside visuals generically rather than guessing.
4. Keep the combined word count of all "sentences[].text" <= ${budgetBreakdown.wordBudget} words.
5. Output ONLY valid JSON matching:
{
  "sentences": [
    {
      "text": "...",
      "factId": "seg-xx-f1",
      "eraTag": "then" | "now" | "both",
      "thenSummary": "short historical phrase",
      "nowSummary": "short present phrase",
      "sourceTitle": "...",
      "sourceUrl": "https://...",
      "verified": true
    }
  ],
  "closingLine": "1 short arrival sentence naming ${toStation} in ${LANG_NAME[lang]}",
  "confidence": "high" | "medium"
}`;

    const contents = buildImageParts(prompt, frameBase64);
    let result: { text: string; sources: ReturnType<typeof extractGroundingSources>; modelUsed: string };
    let usedVerifiedPackOnly = false;

    try {
      result = await generateGrounded(ai, contents, {
        lat: typeof lat === 'number' ? lat : undefined,
        lng: typeof lng === 'number' ? lng : undefined,
        useMaps: true,
        jsonSchema: NARRATE_SCHEMA,
        preferJsonMime: true,
      });
    } catch (groundErr) {
      if (isQuotaError(groundErr) && Array.isArray(factPack) && factPack.length > 0) {
        usedVerifiedPackOnly = true;
        const packOnlyPrompt = `${prompt}\n\nIMPORTANT: Live Web Search quota is unavailable; use ONLY the Verified Fact Pack provided above and preserve its exact sourceTitle and sourceUrl. Do NOT add external unverified claims.`;
        const plainRes = await generatePlain(ai, buildImageParts(packOnlyPrompt, frameBase64), {
          jsonSchema: NARRATE_SCHEMA,
          preferJsonMime: true,
          temperature: 0.15,
        });
        const packSources = (
          factPack as Array<{ sourceTitle?: string; sourceUrl?: string }>
        )
          .filter((f) => f.sourceUrl?.startsWith('http'))
          .map((f) => ({
            title: f.sourceTitle || 'Verified Fact Pack',
            url: f.sourceUrl as string,
            kind: 'pack' as const,
          }));
        result = { ...plainRes, sources: packSources };
      } else {
        throw groundErr;
      }
    }

    const parsed = extractJson<{
      sentences?: Array<{
        text: string;
        factId?: string;
        eraTag?: 'then' | 'now' | 'both';
        thenSummary?: string;
        nowSummary?: string;
        sourceTitle?: string;
        sourceUrl?: string;
        verified?: boolean;
      }>;
      closingLine?: string;
      confidence?: 'high' | 'medium';
    }>(result.text);

    const rawSentences = Array.isArray(parsed.sentences) ? parsed.sentences : [];
    const fallbackSource = result.sources[0];

    const filteredSentences = rawSentences
      .map((s, idx) => {
        const cleanUrl = s.sourceUrl?.trim().startsWith('http')
          ? s.sourceUrl.trim()
          : fallbackSource?.url || '';
        const cleanTitle =
          s.sourceTitle?.trim() || fallbackSource?.title || (cleanUrl ? 'Grounded Web Source' : '');
        return {
          text: String(s.text || '').trim(),
          factId: String(s.factId || `${segmentId}-live-${idx + 1}`),
          eraTag: (s.eraTag === 'then' || s.eraTag === 'now' ? s.eraTag : 'both') as
            | 'then'
            | 'now'
            | 'both',
          thenSummary: String(s.thenSummary || ''),
          nowSummary: String(s.nowSummary || ''),
          sourceTitle: cleanTitle,
          sourceUrl: cleanUrl,
          verified: Boolean(s.verified),
        };
      })
      .filter((s) => s.text.length > 0 && s.sourceUrl.startsWith('http'));

    if (filteredSentences.length === 0) {
      throw new Error('Zero cited sentences produced; falling back to verified local pack');
    }

    res.json({
      sentences: filteredSentences,
      closingLine: parsed.closingLine || `Approaching ${toStation}.`,
      confidence: parsed.confidence === 'medium' ? 'medium' : 'high',
      groundingSources: result.sources,
      budgetBreakdown,
      modelUsed: result.modelUsed,
      latencyMs: Date.now() - startedAt,
      fallbackLevel: usedVerifiedPackOnly ? 'cached' : 'live',
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Narrate failed',
      fallback: true,
      latencyMs: Date.now() - startedAt,
    });
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  const startedAt = Date.now();
  const ai = getClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured for TTS.',
      fallback: true,
    });
    return;
  }

  try {
    const { text, language = 'en', voiceName = 'Kore' } = req.body ?? {};
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'text is required' });
      return;
    }
    const lang: Language = language === 'hi' || language === 'mr' ? language : 'en';

    const { wavBuffer, modelUsed } = await generateTtsAudio(ai, cleanText, lang, String(voiceName));
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('X-TTS-Model', modelUsed);
    res.setHeader('X-Latency-Ms', String(Date.now() - startedAt));
    res.send(wavBuffer);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'TTS generation failed',
      fallback: true,
      latencyMs: Date.now() - startedAt,
    });
  }
});

app.post('/api/ask', async (req: Request, res: Response) => {
  const ai = getClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured.',
      fallback: true,
    });
    return;
  }

  try {
    const {
      question = 'What landmark or history lies outside the train right here?',
      segmentId = 'seg-18',
      stationName = 'District Court',
      lat = 18.5284,
      lng = 73.856,
      language = 'en',
      frameBase64,
      receiptsMode = false,
      factPack = [],
    } = req.body ?? {};

    const lang: Language = language === 'hi' || language === 'mr' ? language : 'en';
    const groundedPrompt = `You are PETH, a grounded Pune Metro transit & heritage assistant.
Rider Location Context: near ${stationName} (Segment ${segmentId}), coordinates (${lat}, ${lng}).
Relevant verified pack notes: ${JSON.stringify(factPack).slice(0, 1800)}
Answer in ${LANG_NAME[lang]} clearly in 2-4 concise sentences, citing only verified facts or Google Search/Maps grounding results. If an image frame is attached and shows glass glare or unclear details, say what is uncertain rather than guessing.
Rider Question: ${question}`;

    const ungroundedPrompt = `Answer concisely in ${LANG_NAME[lang]} (2-4 sentences) about Pune near ${stationName} (${lat}, ${lng}): ${question}`;

    const groundedContents = buildImageParts(groundedPrompt, frameBase64);
    const ungroundedContents = buildImageParts(ungroundedPrompt, frameBase64);

    if (receiptsMode) {
      const groundedStart = Date.now();
      const ungroundedStart = Date.now();
      const primaryModel = getModelChain()[0];

      const packSources = Array.isArray(factPack)
        ? (factPack as Array<{ sourceTitle?: string; sourceUrl?: string }>)
            .filter((f) => f.sourceUrl?.startsWith('http'))
            .map((f) => ({
              title: f.sourceTitle || 'Verified Fact Pack',
              url: f.sourceUrl as string,
              kind: 'pack' as const,
            }))
        : [];

      const groundedPromise = generateGrounded(ai, groundedContents, {
        lat: Number(lat),
        lng: Number(lng),
        useMaps: true,
        preferJsonMime: false,
      })
        .catch(async (err) => {
          if (isQuotaError(err)) {
            const packPrompt =
              packSources.length > 0
                ? `${groundedPrompt}\n\nNote: Live Web Search quota returned 429 on the active free-tier key. Answer ONLY from the Verified Pack notes above and clearly mention the Verified Pack citations.`
                : `Live Google Search/Maps grounding quota returned 429 on this free-tier API key; no live web sources could be retrieved. Briefly answer using verified Pune Metro route context for ${stationName} and note that live Search billing is not enabled.`;
            const plain = await generatePlain(ai, buildImageParts(packPrompt, frameBase64), {
              temperature: 0.2,
            });
            return {
              text: `${plain.text}${packSources.length === 0 ? ' (Note: Live Search/Maps quota 429 on free-tier key.)' : ''}`,
              sources: packSources,
              modelUsed: `${plain.modelUsed} (pack-grounded)`,
            };
          }
          throw err;
        })
        .then((r) => ({ ...r, latencyMs: Date.now() - groundedStart }));

      const [groundedRes, ungroundedRes] = await Promise.all([
        groundedPromise,
        ai.models
          .generateContent({
            model: primaryModel,
            contents: ungroundedContents as never,
            config: { temperature: 0.7 },
          })
          .catch(() =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash',
              contents: ungroundedContents as never,
              config: { temperature: 0.7 },
            })
          )
          .then((r) => ({
            text: r.text ?? 'No ungrounded output returned.',
            latencyMs: Date.now() - ungroundedStart,
          })),
      ]);

      res.json({
        receiptsMode: true,
        grounded: {
          answer: groundedRes.text,
          sources: groundedRes.sources,
          confidence: groundedRes.sources.length > 0 ? 'high' : 'medium',
          latencyMs: groundedRes.latencyMs,
        },
        ungrounded: {
          answer: ungroundedRes.text,
          sources: extractGroundingSources({}),
          latencyMs: ungroundedRes.latencyMs,
        },
        modelUsed: groundedRes.modelUsed,
      });
      return;
    }

    const startedAt = Date.now();
    let groundedRes: { text: string; sources: ReturnType<typeof extractGroundingSources>; modelUsed: string };
    try {
      groundedRes = await generateGrounded(ai, groundedContents, {
        lat: Number(lat),
        lng: Number(lng),
        useMaps: true,
        preferJsonMime: false,
      });
    } catch (err) {
      if (isQuotaError(err) && Array.isArray(factPack) && factPack.length > 0) {
        const plain = await generatePlain(
          ai,
          buildImageParts(
            `${groundedPrompt}\n\nNote: Live Search quota 429; constrain strictly to Verified Pack notes above.`,
            frameBase64
          ),
          { temperature: 0.2 }
        );
        const packSources = (factPack as Array<{ sourceTitle?: string; sourceUrl?: string }>)
          .filter((f) => f.sourceUrl?.startsWith('http'))
          .map((f) => ({
            title: f.sourceTitle || 'Verified Fact Pack',
            url: f.sourceUrl as string,
            kind: 'pack' as const,
          }));
        groundedRes = { ...plain, sources: packSources };
      } else {
        throw err;
      }
    }

    res.json({
      receiptsMode: false,
      grounded: {
        answer: groundedRes.text,
        sources: groundedRes.sources,
        confidence: groundedRes.sources.length > 0 ? 'high' : 'medium',
        latencyMs: Date.now() - startedAt,
      },
      modelUsed: groundedRes.modelUsed,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Ask query failed',
      fallback: true,
    });
  }
});

app.post('/api/nearby', async (req: Request, res: Response) => {
  const startedAt = Date.now();
  const ai = getClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured.',
      fallback: true,
    });
    return;
  }

  try {
    const {
      stationId = 'district_court',
      stationName = 'District Court',
      lat = 18.5284,
      lng = 73.856,
      radiusMeters = 500,
      category = 'Heritage',
      language = 'en',
      customQuery = '',
    } = req.body ?? {};

    const lang: Language = language === 'hi' || language === 'mr' ? language : 'en';
    let placesEnrichment = '';

    // Optional Google Places API (New) enrichment when GOOGLE_MAPS_API_KEY is supplied
    const mapsKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (mapsKey && typeof lat === 'number' && typeof lng === 'number') {
      try {
        const placesResp = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.currentOpeningHours.openNow',
          },
          body: JSON.stringify({
            maxResultCount: 6,
            locationRestriction: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius: Number(radiusMeters) || 500,
              },
            },
          }),
        });
        if (placesResp.ok) {
          placesEnrichment = `\nVerified Places API nearby candidates:\n${await placesResp.text()}`;
        }
      } catch {
        // Ignore optional Places error; Gemini Maps grounding handles discovery
      }
    }

    const prompt = `You are PETH Exit Guide helping a Pune Metro rider who just exited ${stationName} (${stationId}) at (${lat}, ${lng}).
Find 4-6 real, verified places within ~${radiusMeters} meters matching:
- Category: ${category}
- Custom request: ${customQuery || 'Best nearby commuter & heritage options'}
- Target Language: ${LANG_NAME[lang]}
${placesEnrichment}

Rules:
1. Only include real places grounded by Google Maps / Google Search results. Never invent place names, distances, or URLs.
2. Provide a 1-2 sentence spoken orientation "summary" in ${LANG_NAME[lang]}.
3. For each place, estimate realistic walking minutes (~80m/min) and include a valid Google Maps URL ("https://www.google.com/maps/search/?api=1&query=..." or place URI).
4. Return ONLY valid JSON:
{
  "summary": "...",
  "places": [
    {
      "name": "...",
      "category": "${category}",
      "distanceText": "e.g. 350 m",
      "walkMinutes": 5,
      "openStatus": "Open now / Check hours",
      "whyRelevant": "...",
      "mapsUrl": "https://...",
      "placeId": ""
    }
  ]
}`;

    const result = await generateGrounded(ai, prompt, {
      lat: Number(lat),
      lng: Number(lng),
      useMaps: true,
      jsonSchema: NEARBY_SCHEMA,
      preferJsonMime: true,
    });

    const parsed = extractJson<{
      summary?: string;
      places?: Array<{
        name?: string;
        category?: string;
        distanceText?: string;
        walkMinutes?: number;
        openStatus?: string;
        whyRelevant?: string;
        mapsUrl?: string;
        placeId?: string;
      }>;
    }>(result.text);

    const places = (parsed.places ?? [])
      .filter((p) => p.name)
      .map((p) => ({
        name: String(p.name),
        category: String(p.category || category),
        distanceText: String(p.distanceText || `Within ${radiusMeters}m`),
        walkMinutes: Math.max(1, Math.round(Number(p.walkMinutes) || 5)),
        openStatus: String(p.openStatus || 'Check live hours'),
        whyRelevant: String(p.whyRelevant || ''),
        mapsUrl:
          p.mapsUrl && p.mapsUrl.startsWith('http')
            ? p.mapsUrl
            : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.name}, Pune`)}&travelmode=walking`,
        placeId: String(p.placeId || ''),
      }));

    res.json({
      summary: parsed.summary || `Exploring ${category} within ${radiusMeters}m of ${stationName}.`,
      places,
      groundingSources: result.sources,
      modelUsed: result.modelUsed,
      latencyMs: Date.now() - startedAt,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Nearby lookup failed',
      fallback: true,
      latencyMs: Date.now() - startedAt,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || (isProd ? 8080 : 3000);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PETH server (${isProd ? 'production' : 'dev'}) listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
