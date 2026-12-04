# PETH — 2-Hour Google AI Studio Build Sprint Guide

**Event Window:** Saturday, 5 Dec 2026 | **Build Sprint:** 11:00 AM – 01:00 PM IST (2 hours on Pink Line)  
**Submission Cutoff:** Before **02:00 PM IST** at Metro Bhavan  
**Tool:** Google AI Studio Build (`https://ai.studio/build`) → One-Click Publish to **Google Cloud Run**

---

## Why Exactly 3 Prompts?

On a moving train with patchy mobile hotspot, each AI Studio Build generation + preview + Cloud Run deploy takes several minutes.  
- **1 giant prompt** risks truncated files, mocked AI endpoints, or broken builds with nothing deployable if time runs out.  
- **3 phased prompts** is the **minimum possible split** where **every single phase leaves you with a working, deployable Cloud Run app**:
  - **Phase 1 (`0:00 – 0:35`):** Full-stack React + Express shell, all 4 Metro lines & Pink Line data (`19 open + 4 pass-through`), Metro Window UI, GPS + Timetable ETA + Outbound Hop Logger, Simulator mode, and Offline EN/HI/MR Text Mode → **DEPLOY #1**.
  - **Phase 2 (`0:35 – 1:15`):** Real Gemini backend (`@google/genai`) — ETA-paced narration (`googleSearch` + `googleMaps` grounding, structured JSON), sentence-pipelined Gemini TTS in EN/HI/MR with PCM/WAV normalization, pre-cached closing line, secondary Camera Q&A, real parallel **Receipts** comparison, Fallback Ladder & Debug Inspector → **DEPLOY #2**.
  - **Phase 3 (`1:15 – 1:50`):** Full Journey State Machine (`Station` ↔ `In-Train` ↔ `Exit`), Station Mode (interchanges & timetable), Exit Mode ("Around [Station]" with `googleMaps` grounding, radius/category filters, walking directions, spoken summary), 4s skippable SVG Opening Animation (tappable Pune skyline, zero official logos), Audio-First Accessibility & Commuter/Explorer modes, and Desktop Projector + Mobile polish → **DEPLOY #3 (FINAL)**.

> **Golden Rule:** Click **Publish → Cloud Run** at the end of **every phase**. If connectivity drops at 12:30 PM, you already have a live, non-faked app URL to submit before 2:00 PM!

---

## Pre-11:00 AM Setup (Do Before Boarding / Right at Check-in)

1. **Open Google AI Studio Build:** Go to `https://ai.studio/build` and start a blank full-stack app (do not generate app code until the 11:00 AM build clock starts).
2. **Configure Secrets in AI Studio (Settings → Secrets / Env Vars):**
   - `GEMINI_API_KEY` = your Google AI Studio / hackathon project API key.
   - `GEMINI_MODEL` = `gemini-3.8-flash` *(or whichever fast Flash model supporting `googleSearch` + `googleMaps` grounding you verified in AI Studio)*.
   - `GEMINI_TTS_MODEL` = `gemini-3.8-flash-tts` *(fallback: `gemini-3.8-flash-lite-tts`)*.
   - *(Optional)* `GOOGLE_MAPS_API_KEY` = only needed if you also want Google Places API details; Phase 3 works out of the box using Gemini's built-in `googleMaps` grounding tool without needing an extra Places key!
3. **Team Roles During the 2-Hour Ride:**
   - **Nilesh (Driver / AI Studio & Cloud Run):** Pastes Phase 1–3 prompts into AI Studio Build, watches server logs, sets secrets, triggers Cloud Run Publish after each phase, tests API responses.
   - **Rajwardhan (UI & Phone QA):** Opens the live Cloud Run URL on a phone over cellular/hotspot after every deploy; tests Window UI, colour switching, opening animation, captions, Receipts side-by-side layout, and mobile viewport fit (`390px`).
   - **Ketan (GPS, Coordinates & Data Injection):** Drops verified `data/stations.json`, `data/segments.json`, `data/lines.json`, `data/landmarks.json` into `src/data/`, tests live GPS speed/ETA accuracy inside the coach, logs outbound stop-to-stop durations, tests EN/HI/MR TTS audibility with earphones.
   - **Ayush (Facts, Marathi/Hindi Verification & Submission Pack):** Drops verified `packs/all_facts.json` facts & source URLs into `src/data/packs.json`, checks Marathi/Hindi phrasing during live tests, captures real mobile screenshots on the train for slides, finalizes `<250`-word description & pitch.

---

## Minute-by-Minute Train Schedule (11:00 AM – 01:00 PM)

| Time | Action | Owner | Deliverable / Checkpoint |
| :--- | :--- | :--- | :--- |
| **11:00 – 11:25** | Run **Phase 1 Prompt** in AI Studio Build. Drop in verified `data/*.json` & `packs/all_facts.json`. | Nilesh + Ketan + Ayush | App compiles cleanly; Simulator & Offline EN/HI/MR facts work. |
| **11:25 – 11:35** | **Publish #1 to Cloud Run** (allow unauthenticated access). Test URL on phones in moving train. | Nilesh + Rajwardhan | Live Cloud Run URL #1 verified over cellular data. |
| **11:35 – 12:05** | Run **Phase 2 Prompt**. Verify `/api/narrate`, `/api/tts` (EN/HI/MR), `/api/ask` (Camera + Receipts). | Nilesh + Ketan | Live grounded narration, spoken audio, and real Receipts diff working. |
| **12:05 – 12:15** | **Publish #2 to Cloud Run**. Record real outbound stop times & test live GPS/TTS on mobile. | All | Live Cloud Run URL #2 verified on moving Pink Line! |
| **12:15 – 12:40** | Run **Phase 3 Prompt** (Station/Exit modes, SVG opening animation, accessibility & desktop frame). | Nilesh + Rajwardhan | All 3 modes + opening animation working seamlessly. |
| **12:40 – 12:55** | **Publish #3 (Final) to Cloud Run** + Push/Sync to **Public GitHub Repo**. Capture real screenshots for slides. | Nilesh + Ayush | Final Cloud Run URL + Public Repo ready before deboarding! |
| **12:55 – 01:00** | Pack laptops safely before pulling into Civil Court. | All | Ready to deboard at 1:00 PM! |

---

## Phase 1 Prompt (`0:00 – 0:35` → DEPLOY #1)

> **Paste this at 11:00 AM.** Produces a deployable full-stack React + Express Cloud Run app with all 4 Pune Metro lines, Pink Line route data (`19 open + 4 pass-through`), Metro Window UI, GPS + Timetable ETA + Outbound Hop Logger, Simulator Mode, and Offline EN/HI/MR Text Mode.

```text
Build Phase 1 of **PETH (Place Explainer for Transit & Heritage)** — a full-stack mobile-first transit & heritage companion web app for Pune Metro commuters, ready for immediate one-click Cloud Run deployment.

### 1. Full-Stack Architecture (Strict Client/Server Split)
- Frontend: React 18+, TypeScript, Vite, Tailwind CSS, Lucide icons. Mobile portrait first (`390px` base layout centered cleanly on larger screens).
- Backend (`server/index.ts` or `server/index.js`): Node.js + Express serving `/api/*` endpoints first, `GET /api/health` returning `{ ok: true, phase: 1, model: process.env.GEMINI_MODEL || 'gemini-3.8-flash', ttsModel: process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts' }`, and serving the built Vite `dist/` static files with SPA fallback (`* -> dist/index.html`) on `Number(process.env.PORT) || 8080` bound to `'0.0.0.0'`.
- Keep `@google/genai` and `process.env.GEMINI_API_KEY` strictly on the Express backend only (never expose any API key in `VITE_*` or client code). Update `package.json` with clean `dev`, `build`, and `start` scripts plus `Dockerfile` for Cloud Run (`PORT=8080`).

### 2. Multi-Line & Pink Line Data Layer (`src/data/`)
Create strongly typed JSON data files in `src/data/` (designed so our team can also drop in updated JSON files right after Phase 1 builds):
- `src/data/lines.json`: All 4 Pune Metro lines with exact official sampled hex colors:
  - `pink` (`Pink Line (Line 3 / Puneri Metro)`, `#BC2C78`, elevated, Maan ↔ District Court, 19 operational + 4 closed pass-throughs = 23 stations, 18 segments, badge: `"Tier 1 · Verified Pack"`).
  - `purple` (`Purple Line (Line 1)`, `#C864A4`, PCMC ↔ Swargate, elevated & underground, interchanges at `district_court` & `shivaji_nagar`, badge: `"Tier 2/3 · Live Preview"`).
  - `aqua` (`Aqua Line (Line 2)`, `#4EC8F2`, Vanaz ↔ Ramwadi, elevated, interchange at `district_court`, badge: `"Tier 2/3 · Live Preview"`).
  - `orange` (`Orange Line`, `#F48430`, proposed/under construction, badge: `"Tier 3 · Preview"`).
- `src/data/stations.json`: All 23 Pink Line stations (`order` 1..23, `operational_order` 1..19 or `null` for the 4 closed pass-through stations: `baner_gaon`, `baner_pashan_link_road`, `bhosalenagar_rbi`, `shivaji_nagar`), `names: { en, hi, mr }`, `lat`, `lng`, `operational`, `interchanges`, `exits[]`, `nearby_landmark`.
- `src/data/segments.json`: All 18 operational bidirectional segments (`seg-01` through `seg-18`) between consecutive operational stops, with `from_id`, `to_id`, `approx_sec`, `distance_km`, `elevated`, `pass_through_ids[]`.
- `src/data/landmarks.json`: 6 Pune skyline landmarks (`Shaniwar Wada`, `Dagdusheth Ganpati`, `SPPU Main Building`, `Aga Khan Palace`, `Sinhagad Fort`, `District Court / Civil Court`) with `{ id, name, fact, source_url }`.
- `src/data/packs.json`: Verified Pink Line facts per segment (`seg-01`..`seg-18`) containing `{ id, text: { en, hi, mr }, then_vs_now, source_title, source_url, place_id, verified }`. Include a loader adapter (`src/utils/factAdapter.ts`) that seamlessly accepts both `{ line, segments: [...] }` (`all_facts.json` format) and `{ [segment_id]: [...] }` map format.

### 3. Metro Window UI & Dynamic Line Theme
- Top bar: Line Selector Pills (`Pink`, `Purple`, `Aqua`, `Orange`) that dynamically theme accent colors across the UI. Switching to Purple/Aqua/Orange shows that corridor's route strip, underground/elevated preview, and honest `"Live Preview (Tier 2/3)"` indicator without faking verified facts.
- Language Switcher (`EN` / `HI` / `MR`) immediately switching station names, UI chrome, and all fact texts into English, Hindi (Devanagari), or Marathi (Devanagari).
- Trip Bar: Choose Direction (`Outbound: District Court → Maan` or `Return: Maan → District Court`), Origin, and Destination (`"Where are you getting off?"`).
- **Metro Window Strip**: High-contrast dark transit frame (`#0B1020`) styled like a metro window looking out at Pune, showing:
  - Live Route Progress Strip (`from → next stop`, highlighting any closed pass-through station being passed non-stop like `Baner Gaon`, `Baner Pashan Link Road`, `Bhosalenagar-RBI`, or `Shivaji Nagar`).
  - Circular Countdown Timer + remaining seconds/distance to next stop.
  - Daylight-legible Caption Card showing the current fact in EN/HI/MR, `"Then vs Now"` badge, and clickable `source_title` chip (`target="_blank" rel="noopener noreferrer"`).

### 4. GPS + Timetable ETA + Outbound Hop Logger + Simulator Mode
- Read `navigator.geolocation.watchPosition` (never store/send coordinates persistently). Map position & speed to the nearest Pink Line segment and progress percentage.
- If GPS is unavailable, denied, or poor accuracy for >15 seconds (e.g., underground or desktop), seamlessly fall back to the segment timetable clock (`approx_sec`).
- **Outbound Hop Logger**: On the outbound trip (`District Court → Maan`), provide a 1-tap `"Mark Stop Passed"` button (plus auto-geofence detection) saving actual stop-to-stop elapsed seconds in `localStorage`; automatically apply calibrated durations on the return leg (`Maan → District Court`), with a `"Reset Timings"` option.
- **Simulator Mode**: Toggleable control bar allowing instant simulation of any segment (`seg-18`..`seg-01`), direction, and scrubbed ETA countdown (`120s` down to `5s`), plus Next/Previous cached fact buttons for **Offline EN/HI/MR Text Mode**.

Ensure zero TypeScript errors, clean responsive UI, and working `npm run build` + `npm start` for Cloud Run Deploy #1.
```

---

## Dropping In Tonight's Prepared JSON Data (Right After Phase 1 Builds)

Right after Phase 1 compiles, open AI Studio Build's file sidebar (or send a quick 30-second data swap prompt) and replace the starter files in `src/data/` with our exact pre-verified files from this folder:
- `data/lines.json` → `src/data/lines.json`
- `data/stations.json` → `src/data/stations.json`
- `data/segments.json` → `src/data/segments.json`
- `data/landmarks.json` → `src/data/landmarks.json`
- `packs/all_facts.json` → `src/data/packs.json`

Verify in Preview that all 18 segments and all 54 verified EN/HI/MR facts render, then click **Publish → Cloud Run (DEPLOY #1)**!

---

## Phase 2 Prompt (`0:35 – 1:15` → DEPLOY #2)

> **Paste this immediately after Deploy #1.** Wires real `@google/genai` endpoints in Express (`server/`): ETA-paced `googleSearch` + `googleMaps` grounded narration, sentence-pipelined Gemini TTS (`EN`/`HI`/`MR`) with PCM/WAV header normalization, pre-cached 10s closing line, Camera Q&A, real parallel **Receipts** comparison, and the Fallback Ladder + Debug Inspector.

```text
Upgrade PETH with **Phase 2: Real Gemini Grounded Narration, Sentence-Pipelined Multilingual TTS, Camera Q&A, Parallel Receipts Mode, and Fallback Ladder**. Keep all Phase 1 UI, data files, and offline text mode intact.

### 1. Real Gemini Backend (`server/` using `@google/genai` & `process.env.GEMINI_API_KEY`)
Use `const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash'` and `const ttsModel = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts'`. Never mock or hardcode AI responses.

Add these Express API routes:

1. **`POST /api/narrate` — ETA-Paced Grounded Narration**:
   - Body: `{ segmentId, fromStation, toStation, passThroughs, direction, language ('en'|'hi'|'mr'), secondsRemaining, usedFactIds, frameBase64? }`.
   - Compute a strict **word budget** from `secondsRemaining`:
     - Reserve the final `10` seconds for the pre-cached closing line (`usableSec = Math.max(0, secondsRemaining - 10)`).
     - `wordBudget = Math.floor(usableSec * 2.4 * 0.8)` (never start a new call when `secondsRemaining < 8`).
   - Pass the current segment's verified facts from `packs.json`, coordinates, optional camera JPEG frame, and `wordBudget` to Gemini with `tools: [{ googleSearch: {} }, { googleMaps: {} }]` (if `googleMaps` returns a tool error on the active key/tier, automatically retry once with `tools: [{ googleSearch: {} }]`).
   - Require strict JSON response:
     `{ "narration": "...", "sentences": ["..."], "usedFactIds": ["..."], "thenVsNow": "...", "sources": [{ "title": "...", "url": "..." }], "confidence": 0.0 }`.
   - Merge any `response.candidates?.[0]?.groundingMetadata?.groundingChunks` web/maps titles & URIs into `sources[]`. Enforce zero uncited claims: if `sources` is empty and no `usedFactIds` matched, reject/fallback cleanly.

2. **`POST /api/tts` — Sentence-Pipelined Gemini TTS + PCM/WAV Normalization**:
   - Body: `{ text, language ('en'|'hi'|'mr') }`.
   - Call Gemini TTS using `ttsModel` (`'gemini-3.8-flash-tts'`, automatically falling back on 404/unsupported error to `'gemini-3.8-flash-lite-tts'`, then `'gemini-3.1-flash-tts'`) with `responseModalities: ['AUDIO']` and language-appropriate natural voice direction for English (Indian), Hindi, or Marathi.
   - **PCM/WAV Header Normalization**: Inspect `part.inlineData.mimeType` and the first 4 bytes of the decoded Buffer. If it does NOT start with `"RIFF"`, prepend a valid 44-byte RIFF/WAV header (`24000 Hz`, 16-bit signed little-endian mono PCM) and return `Content-Type: audio/wav` (otherwise pass through the valid audio MIME type).

3. **`POST /api/ask` — Secondary Camera Q&A & Real Parallel Receipts Mode**:
   - Body: `{ question, segmentId, lat, lng, language, frameBase64?, receiptsMode: boolean }`.
   - When `receiptsMode` is `false`: call Gemini once with `googleSearch` + `googleMaps` grounding (with `googleSearch`-only retry fallback) + segment pack context and return `{ answer, sources }`.
   - When `receiptsMode` is `true`: execute **two real parallel Gemini API calls (`Promise.all`)** for the exact same input (`question`, `frameBase64`, coordinates):
     - `grounded`: WITH `googleSearch` (+ `googleMaps`) + verified segment facts + extracted `sources[]`.
     - `ungrounded`: WITH ZERO tools and ZERO fact pack context.
     Return `{ grounded: { answer, sources }, ungrounded: { answer, sources: [] } }`. Never fake either side.

### 2. Frontend Playback, Camera Window, Receipts UI & Fallback Ladder
1. **Sentence-Pipelined Audio Player + Mobile Unlock**:
   - Unlock `AudioContext` / `<audio>` cleanly on the user's first tap (`"Start Audio Guide"` or language/play toggle) so mobile iOS/Android Chrome never blocks playback.
   - Split `sentences[]` from `/api/narrate` and **pipeline `/api/tts` requests**: immediately play sentence `0` as soon as its audio returns while prefetching sentences `1..N` in parallel for minimum time-to-first-audio.
   - Include Mute/Unmute, Pause/Resume, and Show/Hide Captions controls, plus automatic fallback to browser `window.speechSynthesis` (or silent text caption mode) if `/api/tts` fails.
2. **Pre-Cached Arrival Closing Line (`secondsRemaining <= 10`)**:
   - As soon as countdown reaches `10s`, stop scheduling new AI calls, cleanly finish or duck current audio, and display/speak a pre-cached zero-latency arrival callout in EN/HI/MR naming the approaching stop, exits, and interchanges.
3. **Camera Window + Ask What You See + Receipts Toggle**:
   - Add rear camera toggle (`getUserMedia({ video: { facingMode: 'environment' } })`) inside the Metro Window frame (with graceful scenic/sample-photo fallback indoors or if denied). Capture periodic frames (`8–10s`) when enabled, plus a `"Ask What You See"` prompt box + quick chips (`"What's outside?"`, `"History here?"`).
   - Add prominent **Receipts Mode** toggle (`"Compare: Grounded vs Ungrounded"`), rendering a clear side-by-side diff card showing `"With Grounding & Receipts"` (with clickable citation chips) vs `"Ungrounded Raw Model"`.
4. **3-Tier Fallback Ladder & Debug Inspector**:
   - Enforce a `5000ms` timeout on `/api/narrate`. Automatically cascade cleanly:
     - **Tier 1 (`LIVE`)**: Gemini Grounded Narration + Gemini TTS.
     - **Tier 2 (`CACHED`)**: Offline verified fact pack (`packs.json`) in EN/HI/MR + Local TTS / Captions.
     - **Tier 3 (`STATION`)**: Static Station Card + Exits/Landmarks.
   - Add a collapsible **Debug Inspector** panel displaying: active Fallback Tier badge, `/api/narrate` & `/api/tts` latency (ms), `wordBudget` math, grounding chunk count, active models, and `"Simulate Offline"` / `"Simulate Slow Network"` switches so judges can verify real resilience live.

Verify `npm run build` passes cleanly and `GEMINI_API_KEY` stays strictly server-side for Cloud Run Deploy #2.
```

---

## Phase 3 Prompt (`1:15 – 1:50` → DEPLOY #3 FINAL)

> **Paste this immediately after Deploy #2.** Completes the full **Station ↔ In-Train ↔ Exit** journey state machine, **Exit Mode ("Around [Station]")** with `googleMaps` grounding, **4s skippable SVG opening animation** (zero official logos), **Audio-First Accessibility** & **Commuter / Explorer** modes, and **Desktop Projector + Mobile polish**.

```text
Complete Phase 3 (Final Polish & Full Journey Experience) for **PETH**, preserving all Phase 1 & Phase 2 features and keeping `GEMINI_API_KEY` strictly on the Express backend.

### 1. Full Journey State Machine (`STATION` ↔ `IN_TRAIN` ↔ `EXIT`)
- Automatically transition modes from live GPS + speed + selected destination (with timetable fallback if GPS drops):
  - `STATION`: within `~120m` of a station and speed `< 2 m/s`.
  - `IN_TRAIN`: speed `>= 6 m/s` or actively traversing between origin and destination.
  - `EXIT`: train reaches chosen destination stop and rider slows/walks away.
- Always keep instant manual 1-tap mode pills visible (`Station` | `In-Train` | `Exit`) plus `"I'm at Stop X"` quick-override so live demos work effortlessly inside an auditorium or on a moving train.

### 2. Station Mode (`StationView`)
- Displays an authoritative, daylight-readable Station Card in EN/HI/MR:
  - Station name, Pink Line `#BC2C78` pill (or Purple/Aqua/Orange preview badge), operational vs pass-through status.
  - Prominent **Interchange Hub Badges** (especially **District Court**: 3-line Pink + Purple + Aqua interchange; **Shivaji Nagar**: Purple interchange).
  - Listed Station Exits (`exits[]`), `nearby_landmark`, next-train timetable departure countdown, first segment heritage preview, and `"Board Train →"` CTA.

### 3. Exit Mode — "Around [Station]" (`ExitView` + `POST /api/nearby`)
- Express backend endpoint `POST /api/nearby`:
  - Body: `{ stationId, stationName, lat, lng, radiusMeters (200|500|1000|2000), category ('Food'|'ATM'|'Hospital'|'Bus/Auto'|'Heritage'|'Parks'|'Shopping'), customQuery?, language ('en'|'hi'|'mr') }`.
  - Calls Gemini with `tools: [{ googleMaps: {} }, { googleSearch: {} }]` (automatically falling back to `[{ googleSearch: {} }]` if `googleMaps` errors on the active tier) to find real nearby places around `(lat, lng)` within `radiusMeters`, returning strict JSON:
    `{ "summary": "...", "places": [{ "name": "...", "category": "...", "distanceText": "...", "walkMinutes": 5, "note": "...", "mapsUrl": "...", "sourceTitle": "...", "sourceUrl": "..." }] }`.
  - Fallback if offline/timeout: return cached `exits[]` & `nearby_landmark` from `stations.json` labeled `"Offline Station Fallback"`.
- Frontend `ExitView`:
  - Radius chips (`200m`, `500m` default, `1km`, `2km` — auto-select `1km` at sparse Maan stops) & Category filter chips (`Food`, `ATM`, `Hospital`, `Bus/Auto`, `Heritage`, `Parks`, `Shopping`) + custom query box (e.g., `"vegetarian lunch near me"` or `"walk to Metro Bhavan"`).
  - Renders **Place Cards** with distance, walk time, clickable **"Walk"** button (`https://www.google.com/maps/dir/?api=1&...&travelmode=walking`), and clickable **Source Chip**.
  - Always pins 1 verified **"Then vs Now" Heritage Card** for the station area from `packs.json` / `landmarks.json`.
  - Automatically generates/plays a spoken 1–2 sentence orientation summary in EN/HI/MR via `/api/tts`.

### 4. 4-Second Skippable SVG Opening Animation (Zero Official Logos)
- On initial load, play a crisp, fast (`<= 4s`) animated SVG intro:
  - Stylized Pink Line metro train arrives at District Court; sliding doors open smoothly to reveal a **tappable layered Pune skyline** featuring interactive pins for the 6 landmarks in `landmarks.json` (`Shaniwar Wada`, `Dagdusheth Ganpati`, `SPPU Main Building`, `Aga Khan Palace`, `Sinhagad Fort`, `District Court`).
  - Tapping any skyline landmark pauses briefly to show its verified fact card + source URL; tapping `"Enter PETH"` or `"Skip"` (always visible) takes the rider straight into the app (`<= 2` taps total).
  - **CRITICAL COMPLIANCE**: Do **NOT** render any official Pune Metro, Maha Metro, PMRDA, or PMC logos or crests. Use clean text-only civic attribution (`"Built for Pune Metro riders · Credits: Maha Metro / PMRDA / PMC"`).

### 5. Audio-First Accessibility & Commuter / Explorer Modes
- **Audio-First Accessibility Toggle**: Enlarges primary play/pause/repeat/next-stop buttons (`>= 48x48px` touch targets), adds ARIA `aria-live="polite"` caption announcements, high-contrast WCAG AA text, and hands-free auto-narration across mode transitions.
- **Commuter vs Explorer Mode Toggle**:
  - `Commuter`: concise operational focus (tight ETA countdown, exit guidance, interchange alerts, fast walking summary).
  - `Explorer`: rich `"Then vs Now"` historical storytelling, landmark facts, and Camera Q&A prompts.

### 6. Desktop Projector + Mobile Polish
- On mobile (`<= 480px`): edge-to-edge portrait app with zero horizontal scroll, sticky bottom mode navigation, and crisp daylight contrast.
- On desktop/projector (`lg:` screens during Metro Bhavan judging): present the live interactive `390px` mobile simulator cleanly on the left beside a live **Judge Companion Panel** on the right showing the full Pink Line + 4-line route strip, live **Receipts / Grounding Sources**, and the **Fallback Ladder Inspector** — all synchronized in real time!

Verify `npm run build` succeeds with zero TypeScript errors and zero hardcoded keys, ready for Final Cloud Run Deploy #3.
```

---

## Emergency Quick-Fix Prompts (Only Use If Needed)

### Fix A — If Gemini TTS model name or audio playback errors on mobile
```text
In the Express backend `/api/tts` handler, add resilient model fallback and audio header normalization:
1. Try `process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts'`, and on 404/unsupported error automatically fall back to `'gemini-3.8-flash-lite-tts'`, then `'gemini-3.1-flash-tts'`.
2. Inspect `part.inlineData.mimeType` and the first 4 bytes of the Buffer. If it does NOT start with `"RIFF"`, prepend a valid 44-byte RIFF/WAV header for 24000Hz, 16-bit signed little-endian mono PCM and return `Content-Type: audio/wav`.
3. On the frontend, ensure `AudioContext` / `<audio>` unlocks cleanly on the user's first tap ("Enable Audio" or language/play button) so iOS/Android mobile browsers never block playback.
```

### Fix B — If `googleMaps` grounding throws a tool-support error on your API key/model
```text
In the Express backend (`/api/narrate`, `/api/ask`, `/api/nearby`), wrap the Gemini call so if passing both `{ googleMaps: {} }` and `{ googleSearch: {} }` returns a tool configuration error on the active API key/tier, automatically retry the call with `tools: [{ googleSearch: {} }]` while keeping the `lat/lng` coordinates in the prompt context, and preserve `groundingMetadata.groundingChunks` source extraction. Never crash or return 500 to the UI — fall back cleanly to cached packs if all live calls fail.
```

### Fix C — If AI Studio Build puts `GEMINI_API_KEY` in client code or fails Cloud Run health check
```text
Verify strict separation between client and server:
1. Move all `@google/genai` imports and `process.env.GEMINI_API_KEY` usage strictly into the Express server (`server/`). Remove any `VITE_GEMINI_API_KEY` or client-side API key usage.
2. Ensure Express serves `/api/*` routes first, includes `GET /api/health` returning `{ ok: true, models: ... }`, serves the built Vite `dist/` static folder with a SPA fallback (`*` -> `dist/index.html`), and listens on `Number(process.env.PORT) || 8080` bound to `'0.0.0.0'`.
```

---

## Pre-2:00 PM Submission Pack (Fill & Verify at Metro Bhavan 1:15–1:55 PM)

### Required Links & Assets
- [ ] **Public Cloud Run URL** tested in an Incognito browser on mobile data (no Google login prompt).
- [ ] **Public GitHub Repo** synced from AI Studio Build with `README.md` (architecture, how to run, data sources attribution).
- [ ] **Description (< 250 words)** — Draft ready to tweak below (**~185 words**):

> **PETH (Place Explainer for Transit & Heritage)** turns any Pune Metro window into a real-time, citation-backed urban history & mobility guide. Commuters passing Hinjawadi's IT towers, Savitribai Phule Pune University, or District Court rarely know the heritage standing outside their window—or have to stare down at maps to orient themselves at the next stop.
>
> Built end-to-end on Gemini and deployed on Cloud Run, PETH pairs live GPS speed and Pink Line station geometry (19 operational stops + 4 upcoming pass-through landmarks, plus District Court's 3-line interchange with Purple and Aqua lines) with runtime Gemini generation. Knowing the seconds remaining until the next stop, PETH computes a dynamic language-specific word budget and streams sentence-by-sentence narration in **English, Hindi, and Marathi** via Gemini TTS—timed to finish cleanly as the train arrives, complete with exit and interchange context.
>
> To prevent AI hallucinations about local heritage, PETH combines verified fact packs with **Google Search and Google Maps grounding**, displaying clickable source chips and a live **Receipts** toggle that compares ungrounded vs. grounded answers side by side. If cellular signal drops or trains enter underground tunnels, PETH seamlessly falls back to cached multilingual text captions and Station/Exit orientation cards ("Around [Station]").

- [ ] **3-Minute Live Demo Script for Judges:**
  1. **0:00–0:25 (Hook + Opening):** Open live Cloud Run URL on phone (and mirrored on laptop). Show 4-sec SVG Metro arrival + tappable Pune skyline (note: zero official Metro/PMC logos, independent project). Switch line chip (`Pink` → `Purple` tunnel mode preview → back to `Pink`).
  2. **0:25–1:15 (Core In-Train + ETA + Multilingual Voice):** Tap "Demo Ride" (or live GPS), select **Marathi** or **Hindi** then **English**. Show runtime narration playing over the Metro Window Strip, countdown ring ticking down, source chips clickable without stopping audio, **Then vs Now** swipe on Hinjawadi farmland→IT park, and pre-cached **Closing Line** landing right as ETA hits 0.
  3. **1:15–2:10 (Technical Depth — Receipts + Camera + Fallback):** Toggle **Receipts Mode** and ask `"What is the history of Savitribai Phule Pune University main building?"` (or snap a window/landmark frame with **Ask What You See**). Show side-by-side **Ungrounded vs. Grounded (Search + Maps)** with real citations. Open the **Debug Fallback Ladder** (`Live` → `Cached Text` → `Station Card`) and turn off network/simulate offline to prove graceful text fallback.
  4. **2:10–2:50 (Impact — Station & Exit Modes):** Switch to **Station Mode** at District Court (3-line interchange hub) and then **Exit Mode ("Around District Court / Metro Bhavan")** showing 500m radius chips, walking time to Metro Bhavan, and spoken orientation summary.
  5. **2:50–3:00 (Close):** Public-good vision for Pune commuters, accessibility Audio-First mode, and all 4 Pune Metro corridors data-driven.
