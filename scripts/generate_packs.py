#!/usr/bin/env python3
"""Generate grounded Pink Line fact packs and a Markdown verification sheet.

Intended to run inside a ``python:3.11-slim`` Docker container with
``google-genai`` installed and ``GEMINI_API_KEY`` provided via environment.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

DEFAULT_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
FACTS_PER_SEGMENT = 3


def load_json(path: Path) -> dict[str, Any]:
    """Read and parse a UTF-8 JSON file."""
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_station_lookup(stations_path: Path) -> dict[str, dict[str, Any]]:
    """Build a mapping from station_id to station metadata if available."""
    if not stations_path.exists():
        return {}
    payload = load_json(stations_path)
    return {
        station["id"]: station
        for station in payload.get("stations", [])
        if isinstance(station, dict) and "id" in station
    }


def format_station_label(station_id: str, stations: dict[str, dict[str, Any]]) -> str:
    """Return human-readable English station name and landmark context."""
    station = stations.get(station_id)
    if not station:
        return station_id.replace("_", " ").title()
    name = station.get("names", {}).get("en") or station_id
    landmark = station.get("nearby_landmark")
    return f"{name} (landmark: {landmark})" if landmark else name


def build_prompt(segment: dict[str, Any], stations: dict[str, dict[str, Any]]) -> str:
    """Build the grounded Gemini prompt for a single Pink Line segment."""
    seg_id = segment["id"]
    from_label = format_station_label(segment["from_id"], stations)
    to_label = format_station_label(segment["to_id"], stations)
    pass_through_ids = segment.get("pass_through_ids") or []
    pass_through_labels = [
        format_station_label(pid, stations) for pid in pass_through_ids
    ]
    pass_through_text = (
        ", ".join(pass_through_labels) if pass_through_labels else "None"
    )
    approx_sec = segment.get("approx_sec", "unknown")
    distance_km = segment.get("distance_km", "unknown")

    return f"""You are preparing verified transit-heritage and locality fact packs for PETH (Place Explainer for Transit & Heritage) along the Pune Metro Pink Line (Line 3: Maan to District Court, 19 operational stops, 18 segments).

Segment ID: {seg_id}
From Operational Stop: {from_label}
To Operational Stop: {to_label}
Closed Non-Stop Pass-Through Stations in Between: {pass_through_text}
Segment Distance: {distance_km} km (approx {approx_sec} seconds, elevated)

Task:
Use Google Search grounding to generate EXACTLY {FACTS_PER_SEGMENT} verified facts relevant to what a metro rider sees or passes on this segment between {from_label} and {to_label} (including any closed pass-through stations if listed).

Rules:
1. Every fact must be directly supported by Google Search results. Never invent dates, statistics, history, or URLs.
2. Prefer "then vs now" heritage/transformation contrasts (e.g., rural village/farmland to IT corridor, river/lake/hill ecology, historic institutions, or closed pass-through station notes). Set "then_vs_now" to true when the fact contrasts past vs present, or false otherwise.
3. Keep "en" concise and engaging for commuters (1-2 sentences, ~25-45 words).
4. Provide natural, accurate Devanagari translations in "hi" (Hindi) and "mr" (Marathi) preserving the exact factual meaning.
5. Set "source_title" and "source_url" to the real web page title and URL from your Google Search results.
6. Always set "place_id" to "" and "verified" to false.
7. Output STRICT JSON matching this exact schema and nothing else:
{{
  "segment_id": "{seg_id}",
  "facts": [
    {{
      "fact_id": "{seg_id}-f1",
      "then_vs_now": true,
      "en": "...",
      "hi": "...",
      "mr": "...",
      "source_title": "...",
      "source_url": "https://...",
      "place_id": "",
      "verified": false
    }}
  ]
}}"""


def extract_json_payload(raw_text: str) -> dict[str, Any]:
    """Parse JSON from model text, tolerating optional markdown code fences."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end > start:
            return json.loads(cleaned[start : end + 1])
        raise


def resolve_redirect_url(url: str, timeout: float = 5.0) -> str:
    """Resolve Grounding API redirect URLs to their canonical destination URL."""
    if not url or "vertexaisearch.cloud.google.com/grounding-api-redirect/" not in url:
        return url
    req = urllib.request.Request(
        url,
        method="HEAD",
        headers={"User-Agent": "PETH-FactPack-Builder/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.geturl() or url
    except (urllib.error.URLError, TimeoutError, ValueError):
        return url


def extract_grounding_sources(response: Any) -> list[tuple[str, str]]:
    """Collect (title, url) pairs from Gemini Search grounding metadata."""
    sources: list[tuple[str, str]] = []
    candidates = getattr(response, "candidates", None) or []
    if not candidates:
        return sources
    metadata = getattr(candidates[0], "grounding_metadata", None)
    chunks = getattr(metadata, "grounding_chunks", None) or []
    for chunk in chunks:
        web = getattr(chunk, "web", None)
        if web and getattr(web, "uri", None):
            title = getattr(web, "title", None) or ""
            uri = resolve_redirect_url(web.uri)
            sources.append((title, uri))
    return sources


def normalize_pack(
    seg_id: str,
    raw_pack: dict[str, Any],
    grounding_sources: list[tuple[str, str]],
) -> dict[str, Any]:
    """Validate and coerce the model output to the exact PETH pack schema."""
    raw_facts = raw_pack.get("facts")
    if not isinstance(raw_facts, list) or len(raw_facts) != FACTS_PER_SEGMENT:
        count = len(raw_facts) if isinstance(raw_facts, list) else 0
        raise ValueError(
            f"{seg_id}: expected {FACTS_PER_SEGMENT} facts, received {count}"
        )

    normalized_facts: list[dict[str, Any]] = []
    for idx, item in enumerate(raw_facts, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"{seg_id}: fact {idx} is not a JSON object")

        en = str(item.get("en", "")).strip()
        hi = str(item.get("hi", "")).strip()
        mr = str(item.get("mr", "")).strip()
        if not en or not hi or not mr:
            raise ValueError(f"{seg_id}-f{idx}: missing en/hi/mr text")

        source_url = str(item.get("source_url", "")).strip()
        source_title = str(item.get("source_title", "")).strip()
        if not source_url.startswith(("http://", "https://")) and grounding_sources:
            fallback_idx = min(idx - 1, len(grounding_sources) - 1)
            fallback_title, fallback_url = grounding_sources[fallback_idx]
            source_url = fallback_url
            if not source_title:
                source_title = fallback_title
        elif source_url:
            source_url = resolve_redirect_url(source_url)

        if not source_url.startswith(("http://", "https://")):
            raise ValueError(f"{seg_id}-f{idx}: missing valid http(s) source_url")

        then_vs_now_val = item.get("then_vs_now", True)
        if isinstance(then_vs_now_val, str):
            then_vs_now = then_vs_now_val.strip().lower() not in {"false", "0", "no", ""}
        else:
            then_vs_now = bool(then_vs_now_val)

        place_id_raw = item.get("place_id")
        place_id = "" if place_id_raw is None else str(place_id_raw)

        normalized_facts.append(
            {
                "fact_id": f"{seg_id}-f{idx}",
                "then_vs_now": then_vs_now,
                "en": en,
                "hi": hi,
                "mr": mr,
                "source_title": source_title or "Grounded Web Source",
                "source_url": source_url,
                "place_id": place_id,
                "verified": False,
            }
        )

    return {
        "segment_id": seg_id,
        "facts": normalized_facts,
    }


def call_gemini_grounded(
    client: Any,
    types_mod: Any,
    model: str,
    prompt: str,
    seg_id: str,
    max_attempts: int = 3,
) -> dict[str, Any]:
    """Call Gemini with Google Search grounding and return a normalized pack."""
    search_tool = types_mod.Tool(google_search=types_mod.GoogleSearch())
    use_json_mime = True
    last_error: Exception | None = None

    for attempt in range(1, max_attempts + 1):
        config_kwargs: dict[str, Any] = {
            "tools": [search_tool],
            "temperature": 0.2,
        }
        if use_json_mime:
            config_kwargs["response_mime_type"] = "application/json"

        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
                config=types_mod.GenerateContentConfig(**config_kwargs),
            )
            if not response.text:
                raise ValueError(f"{seg_id}: empty response text from Gemini")
            grounding_sources = extract_grounding_sources(response)
            raw_pack = extract_json_payload(response.text)
            return normalize_pack(seg_id, raw_pack, grounding_sources)
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            msg = str(exc)
            if use_json_mime and "response_mime_type" in msg.lower():
                use_json_mime = False
            if attempt < max_attempts:
                sleep_sec = 2**attempt
                print(
                    f"[WARN] {seg_id} attempt {attempt}/{max_attempts} failed ({exc}); "
                    f"retrying in {sleep_sec}s...",
                    file=sys.stderr,
                )
                time.sleep(sleep_sec)

    raise RuntimeError(f"{seg_id}: failed after {max_attempts} attempts: {last_error}")


def md_escape(value: str) -> str:
    """Escape pipe characters and collapse newlines for Markdown table cells."""
    return " ".join(str(value).replace("|", "\\|").splitlines()).strip()


def build_verification_sheet(
    segments: list[dict[str, Any]],
    packs_dir: Path,
    output_path: Path,
) -> int:
    """Generate data/verification_sheet.md from existing data/packs/*.json files."""
    rows: list[str] = []
    fact_count = 0

    for segment in segments:
        seg_id = segment["id"]
        pack_path = packs_dir / f"{seg_id}.json"
        if not pack_path.exists():
            continue
        pack = load_json(pack_path)
        for fact in pack.get("facts", []):
            fact_id = fact.get("fact_id", "")
            en = md_escape(fact.get("en", ""))
            hi = md_escape(fact.get("hi", ""))
            mr = md_escape(fact.get("mr", ""))
            source_url = md_escape(fact.get("source_url", ""))
            checkbox = "[x] Verified" if fact.get("verified") else "[ ] Verified"
            rows.append(
                f"| `{md_escape(fact_id)}` | `{md_escape(seg_id)}` | "
                f"{en} | {hi} | {mr} | {source_url} | {checkbox} |"
            )
            fact_count += 1

    lines = [
        "# PETH Pink Line — Fact Pack Verification Sheet",
        "",
        "Human review checklist for all generated segment fact packs (`data/packs/<segment_id>.json`).",
        "",
        "## Review Instructions",
        "1. Open each `source_url` and confirm the claim in `en` matches the live source.",
        "2. Confirm `hi` (Hindi) and `mr` (Marathi) read naturally in Devanagari and preserve the same facts.",
        "3. Mark `[x] Verified` below and flip `\"verified\": true` in the corresponding `data/packs/<segment_id>.json`.",
        "",
        f"Total facts listed: **{fact_count}**",
        "",
        "| fact_id | segment_id | en | hi | mr | source_url | Verified |",
        "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
        *rows,
        "",
    ]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(lines), encoding="utf-8")
    return fact_count


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate grounded PETH Pink Line fact packs using Gemini + Google Search."
    )
    parser.add_argument(
        "--segments",
        type=Path,
        default=Path("data/segments.json"),
        help="Path to segments.json (default: data/segments.json)",
    )
    parser.add_argument(
        "--stations",
        type=Path,
        default=Path("data/stations.json"),
        help="Path to stations.json for station name enrichment (default: data/stations.json)",
    )
    parser.add_argument(
        "--packs-dir",
        type=Path,
        default=Path("data/packs"),
        help="Output directory for <segment_id>.json files (default: data/packs)",
    )
    parser.add_argument(
        "--sheet",
        type=Path,
        default=Path("data/verification_sheet.md"),
        help="Output path for Markdown verification sheet (default: data/verification_sheet.md)",
    )
    parser.add_argument(
        "--model",
        default=DEFAULT_MODEL,
        help=f"Gemini model name (default: {DEFAULT_MODEL})",
    )
    parser.add_argument(
        "--segment",
        dest="only_segment",
        default=None,
        help="Optional single segment ID to generate (e.g. seg-01)",
    )
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        help="Skip segments whose output file already exists",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=1.0,
        help="Seconds to sleep between segment API calls (default: 1.0)",
    )
    parser.add_argument(
        "--sheet-only",
        action="store_true",
        help="Only rebuild data/verification_sheet.md from existing data/packs/*.json",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    segments_data = load_json(args.segments)
    segments = segments_data.get("segments", [])
    if not segments:
        print(f"[ERROR] No segments found in {args.segments}", file=sys.stderr)
        return 1

    if args.sheet_only:
        count = build_verification_sheet(segments, args.packs_dir, args.sheet)
        print(f"Wrote {args.sheet} with {count} facts.")
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print(
            "[ERROR] GEMINI_API_KEY environment variable is required.",
            file=sys.stderr,
        )
        return 1

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    stations = load_station_lookup(args.stations)
    args.packs_dir.mkdir(parents=True, exist_ok=True)

    target_segments = (
        [s for s in segments if s["id"] == args.only_segment]
        if args.only_segment
        else segments
    )
    if not target_segments:
        print(f"[ERROR] Segment '{args.only_segment}' not found.", file=sys.stderr)
        return 1

    for idx, segment in enumerate(target_segments):
        seg_id = segment["id"]
        out_path = args.packs_dir / f"{seg_id}.json"
        if args.skip_existing and out_path.exists():
            print(f"[SKIP] {out_path} already exists")
            continue

        print(f"[{idx + 1}/{len(target_segments)}] Generating grounded facts for {seg_id}...")
        prompt = build_prompt(segment, stations)
        pack = call_gemini_grounded(client, types, args.model, prompt, seg_id)
        out_path.write_text(
            json.dumps(pack, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"  -> Wrote {out_path} ({len(pack['facts'])} facts)")

        if idx < len(target_segments) - 1 and args.delay > 0:
            time.sleep(args.delay)

    count = build_verification_sheet(segments, args.packs_dir, args.sheet)
    print(f"[DONE] Verification sheet updated at {args.sheet} ({count} facts).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
