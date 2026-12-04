# PETH — Place Explainer for Transit & Heritage (Pune Metro)

**PETH** ("Window Seat Time Machine") turns any Pune Metro journey into a citation-backed, multilingual (`EN` / `HI` / `MR`) urban heritage and mobility companion built with **React 19 + TypeScript + Express + `@google/genai`**, ready for **Google Cloud Run**.

## Key Features
- **All 4 Pune Metro Corridors:** Pink Line (19 operational + 4 pass-through stops across 18 segments with 54 verified EN/HI/MR facts), Purple Line (with underground Tunnel Mode between Shivajinagar & Swargate), Aqua Line, and Orange Line preview.
- **3-Mode Journey State Machine:** Automatic GPS + timetable transitions & manual overrides across **Station**, **In-Train**, and **Exit ("Around [Station]")** modes.
- **ETA-Paced Grounded Narration + Gemini TTS:** Computes dynamic language-calibrated word budgets (`en: 2.5`, `hi: 2.2`, `mr: 2.1` wps), pipelines sentence-by-sentence Gemini TTS audio with 24 kHz PCM → RIFF/WAV normalization, pre-fetches arrival closing lines, and cascades cleanly across a **4-step Fallback Ladder**.
- **Camera "Ask What You See" & Receipts Mode:** Runs real parallel Gemini calls (`Promise.all`) comparing **Ungrounded** vs **Google Search + Google Maps Grounded** responses side-by-side with clickable source chips.
- **4s Skippable SVG Opening Intro & Accessibility:** Layered tappable Pune heritage skyline, `Audio-First` large high-contrast mode, `Quick Commuter` vs `Explorer` depth toggle, and Desktop Projector `Mobile Frame` split view.

## Run Locally / Google AI Studio Build
```bash
npm install
cp .env.example .env   # Add GEMINI_API_KEY (or set API_KEY in AI Studio Secrets)
npm run dev            # Unified Express API + Vite dev server on http://localhost:3000 (or $PORT)
```

In Google AI Studio Build (`ai.studio`), click **`+` → Import from GitHub** and select `Ketan82445/Punk-ki-Metro`. Set `GEMINI_API_KEY` in AI Studio Secrets, then click **Publish** to deploy straight to Google Cloud Run.

## Production Build & Cloud Run Deploy
```bash
npm run build
npm start              # Serves dist/ + /api/* on 0.0.0.0:8080

gcloud run deploy peth-app \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="YOUR_KEY"
```

*Data & route references: Maha-Metro, PMC · Independent Build with Gemini hackathon project.*
