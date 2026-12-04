#!/usr/bin/env python3
"""Build unified src/data JSON files from verified workspace data + network specs."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data"


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def split_then_now(raw_text: str) -> tuple[str, str]:
    """Split a 'then; now' sentence cleanly into historical and modern fragments."""
    cleaned = (raw_text or "").strip()
    if ";" in cleaned:
        left, right = cleaned.split(";", 1)
        return left.strip().rstrip("."), right.strip()
    return cleaned, "Active metro transit and civic corridor along Pune's modern skyline."


def build_lines() -> list[dict[str, Any]]:
    return [
        {
            "id": "pink",
            "name": {
                "en": "Pink Line (Line 3)",
                "hi": "पिंक लाइन (लाइन 3)",
                "mr": "पिंक लाईन (मार्गिका ३)",
            },
            "shortName": "Pink",
            "corridor": {
                "en": "Maan (Hinjawadi) ↔ District Court",
                "hi": "मान (हिंजवडी) ↔ डिस्ट्रिक्ट कोर्ट",
                "mr": "मान (हिंजवडी) ↔ जिल्हा न्यायालय",
            },
            "color": "#F91C91",
            "status": "operational",
            "tier": 1,
            "operator": "PMRDA / Pune IT City Metro Rail Ltd",
        },
        {
            "id": "purple",
            "name": {
                "en": "Purple Line (Line 1)",
                "hi": "पर्पल लाइन (लाइन 1)",
                "mr": "पर्पल लाईन (मार्गिका १)",
            },
            "shortName": "Purple",
            "corridor": {
                "en": "PCMC Bhavan ↔ Swargate",
                "hi": "पीसीएमसी भवन ↔ स्वारगेट",
                "mr": "पीसीएमसी भवन ↔ स्वारगेट",
            },
            "color": "#903373",
            "status": "operational",
            "tier": 2,
            "operator": "Maha Metro",
        },
        {
            "id": "aqua",
            "name": {
                "en": "Aqua Line (Line 2)",
                "hi": "एक्वा लाइन (लाइन 2)",
                "mr": "अ‍ॅक्वा लाईन (मार्गिका २)",
            },
            "shortName": "Aqua",
            "corridor": {
                "en": "Vanaz ↔ Ramwadi",
                "hi": "वनाज़ ↔ रामवाडी",
                "mr": "वनाझ ↔ रामवाडी",
            },
            "color": "#007cb0",
            "status": "operational",
            "tier": 2,
            "operator": "Maha Metro",
        },
        {
            "id": "orange",
            "name": {
                "en": "Orange Line (Preview)",
                "hi": "ऑरेंज लाइन (प्रीव्यू)",
                "mr": "ऑरेंज लाईन (प्रिव्ह्यू)",
            },
            "shortName": "Orange",
            "corridor": {
                "en": "Khadakwasla ↔ Kharadi Bypass",
                "hi": "खड़कवासला ↔ खराडी बायपास",
                "mr": "खडकवासला ↔ खराडी बायपास",
            },
            "color": "#F97316",
            "status": "proposed",
            "tier": 3,
            "operator": "Maha Metro / Proposed Corridor",
        },
    ]


def build_stations() -> list[dict[str, Any]]:
    raw_pink = load_json(ROOT / "data" / "stations.json")["stations"]
    stations_by_id: dict[str, dict[str, Any]] = {}

    for idx, st in enumerate(raw_pink, start=1):
        sid = st["id"]
        interchanges = list(dict.fromkeys(["pink", *(st.get("interchanges") or [])]))
        landmark_en = st.get("nearby_landmark") or st["names"]["en"]
        stations_by_id[sid] = {
            "id": sid,
            "lineIds": interchanges if sid in {"district_court", "shivaji_nagar"} else ["pink"],
            "orderByLine": {"pink": idx},
            "name": st["names"],
            "lat": st["lat"],
            "lng": st["lng"],
            "status": "open" if st.get("operational", True) else "closed_passthrough",
            "elevated": True,
            "interchangeLines": interchanges if len(interchanges) > 1 else [],
            "exits": st.get("exits") or ["Main Station Exit"],
            "nearbyLandmark": {
                "en": landmark_en,
                "hi": landmark_en,
                "mr": landmark_en,
            },
            "tier": 1,
        }

    # Purple Line (14 operational stations, PCMC Bhavan -> Swargate)
    purple_specs = [
        ("pcmc_bhavan", "PCMC Bhavan", "पीसीएमसी भवन", "पीसीएमसी भवन", 18.6298, 73.7997, True, "Pimpri-Chinchwad Municipal HQ"),
        ("sant_tukaram_nagar", "Sant Tukaram Nagar", "संत तुकाराम नगर", "संत तुकाराम नगर", 18.6221, 73.8054, True, "YCM Hospital & Vallabhnagar"),
        ("bhosari_nashik_phata", "Bhosari (Nashik Phata)", "भोसरी (नासिक फाटा)", "भोसरी (नाशिक फाटा)", 18.6095, 73.8205, True, "Nashik Phata Flyover"),
        ("kasarwadi", "Kasarwadi", "कासारवाड़ी", "कासारवाडी", 18.5993, 73.8240, True, "Kasarwadi Suburban Rail"),
        ("phugewadi", "Phugewadi", "फुगेवाड़ी", "फुगेवाडी", 18.5907, 73.8286, True, "Old Pune-Mumbai Highway"),
        ("dapodi", "Dapodi", "दापोडी", "दापोडी", 18.5815, 73.8316, True, "Pavna River Bridge"),
        ("bopodi", "Bopodi", "बोपोडी", "बोपोडी", 18.5718, 73.8373, True, "Mula River Crossing"),
        ("khadki", "Khadki", "खड़की", "खडकी", 18.5630, 73.8442, True, "Khadki Cantonment & Rail"),
        ("range_hill", "Range Hill", "रेंज हिल", "रेंज हिल", 18.5501, 73.8434, True, "Range Hill Metro Depot"),
        ("shivaji_nagar", "Shivaji Nagar", "शिवाजीनगर", "शिवाजीनगर", 18.532591, 73.851311, False, "Shivajinagar Railway Station & Pataleshwar Caves"),
        ("district_court", "District Court", "डिस्ट्रिक्ट कोर्ट (जिला न्यायालय)", "जिल्हा न्यायालय", 18.528422, 73.855984, False, "Pune District Court Heritage Building & Metro Bhavan"),
        ("kasba_peth", "Kasba Peth - Budhwar Peth", "कसबा पेठ - बुधवार पेठ", "कसबा पेठ - बुधवार पेठ", 18.5194, 73.8576, False, "Shaniwar Wada & Kasba Ganpati"),
        ("mahatma_phule_mandai", "Mahatma Phule Mandai", "महात्मा फुले मंडई", "महात्मा फुले मंडई", 18.5117, 73.8559, False, "Historic Gothic Mandai Market & Dagdusheth"),
        ("swargate", "Swargate", "स्वारगेट", "स्वारगेट", 18.5018, 73.8636, False, "Swargate Multimodal Bus & Metro Hub"),
    ]

    for idx, (sid, en, hi, mr, lat, lng, elev, lm) in enumerate(purple_specs, start=1):
        if sid in stations_by_id:
            existing = stations_by_id[sid]
            if "purple" not in existing["lineIds"]:
                existing["lineIds"].append("purple")
            existing["orderByLine"]["purple"] = idx
            if not elev:
                existing["elevated"] = False
            if sid == "shivaji_nagar":
                existing["status"] = "open"  # Open on Purple, pass-through on Pink
        else:
            stations_by_id[sid] = {
                "id": sid,
                "lineIds": ["purple"],
                "orderByLine": {"purple": idx},
                "name": {"en": en, "hi": hi, "mr": mr},
                "lat": lat,
                "lng": lng,
                "status": "open",
                "elevated": elev,
                "interchangeLines": ["purple", "orange"] if sid == "swargate" else [],
                "exits": [f"Exit A - {lm}", "Exit B - Main Road"],
                "nearbyLandmark": {"en": lm, "hi": lm, "mr": lm},
                "tier": 2,
            }

    # Aqua Line (16 operational stations, Vanaz -> Ramwadi)
    aqua_specs = [
        ("vanaz", "Vanaz", "वनाज़", "वनाझ", 18.5105, 73.8065, "Kothrud Paud Road & Hill View Depot"),
        ("anand_nagar", "Anand Nagar", "आनंद नगर", "आनंद नगर", 18.5085, 73.8165, "Anand Nagar Residential Hub"),
        ("ideal_colony", "Ideal Colony", "आइडियल कॉलोनी", "आयडियल कॉलनी", 18.5078, 73.8243, "MIT / Paud Road"),
        ("nal_stop", "Nal Stop", "नल स्टॉप", "नल स्टॉप", 18.5084, 73.8329, "Karve Road & Upcoming Orange Interchange"),
        ("garware_college", "Garware College", "गरवारे कॉलेज", "गरवारे कॉलेज", 18.5112, 73.8398, "MES Garware College Campus"),
        ("deccan_gymkhana", "Deccan Gymkhana", "डेक्कन जिमखाना", "डेक्कन जिमखाना", 18.5159, 73.8437, "Fergusson College & Goodluck Chowk"),
        ("sambhaji_udyan", "Chhatrapati Sambhaji Udyan", "छत्रपति संभाजी उद्यान", "छत्रपती संभाजी उद्यान", 18.5193, 73.8473, "Jangli Maharaj Road & Mutha Riverbank"),
        ("pmc_bhavan", "PMC Bhavan", "पीएमसी भवन", "पीएमसी भवन", 18.5236, 73.8529, "Pune Municipal Corporation & Congress Bhavan"),
        ("district_court", "District Court", "डिस्ट्रिक्ट कोर्ट (जिला न्यायालय)", "जिल्हा न्यायालय", 18.528422, 73.855984, "Pune District Court Heritage Building & Metro Bhavan"),
        ("mangalwar_peth", "Mangalwar Peth", "मंगलवार पेठ", "मंगळवार पेठ", 18.5290, 73.8655, "RTO Pune & Mutha River Crossing"),
        ("pune_railway_station", "Pune Railway Station", "पुणे रेलवे स्टेशन", "पुणे रेल्वे स्टेशन", 18.5289, 73.8745, "Pune Junction Main Railway Terminal"),
        ("ruby_hall_clinic", "Ruby Hall Clinic", "रूबी हॉल क्लिनिक", "रुबी हॉल क्लिनिक", 18.5335, 73.8777, "Sassoon Road Medical Corridor"),
        ("bund_garden", "Bund Garden", "बंड गार्डन", "बंड गार्डन", 18.5403, 73.8825, "Mahatma Gandhi Udyan & Mula-Mutha Dam"),
        ("yerawada", "Yerawada", "येरवडा", "येरवडा", 18.5476, 73.8884, "Aga Khan Palace & Mula-Mutha Bridge"),
        ("kalyani_nagar", "Kalyani Nagar", "कल्याणी नगर", "कल्याणी नगर", 18.5488, 73.9035, "Kalyani Nagar & Jogger's Park"),
        ("ramwadi", "Ramwadi", "रामवाडी", "रामवाडी", 18.5529, 73.9163, "Nagar Road & Pune Airport Feeder"),
    ]

    for idx, (sid, en, hi, mr, lat, lng, lm) in enumerate(aqua_specs, start=1):
        if sid in stations_by_id:
            existing = stations_by_id[sid]
            if "aqua" not in existing["lineIds"]:
                existing["lineIds"].append("aqua")
            existing["orderByLine"]["aqua"] = idx
        else:
            stations_by_id[sid] = {
                "id": sid,
                "lineIds": ["aqua"],
                "orderByLine": {"aqua": idx},
                "name": {"en": en, "hi": hi, "mr": mr},
                "lat": lat,
                "lng": lng,
                "status": "open",
                "elevated": True,
                "interchangeLines": ["aqua", "orange"] if sid == "nal_stop" else [],
                "exits": [f"Exit A - {lm}", "Exit B - Station Promenade"],
                "nearbyLandmark": {"en": lm, "hi": lm, "mr": lm},
                "tier": 2,
            }

    # Orange Line (5 representative preview stations, Tier 3 proposed)
    orange_specs = [
        ("khadakwasla", "Khadakwasla", "खड़कवासला", "खडकवासला", 18.4422, 73.7676, "Khadakwasla Dam & NDA Foothills"),
        ("manik_baug", "Manik Baug", "माणिक बाग", "माणिक बाग", 18.4748, 73.8165, "Sinhagad Road & Nal Stop Spur"),
        ("swargate_orange", "Swargate (Orange Hub)", "स्वारगेट (ऑरेंज हब)", "स्वारगेट (ऑरेंज हब)", 18.5018, 73.8636, "Swargate Purple-Orange Interchange"),
        ("hadapsar", "Hadapsar", "हडपसर", "हडपसर", 18.5018, 73.9278, "Magarpatta & Saswad/Loni Junction"),
        ("kharadi_bypass", "Kharadi Bypass", "खराडी बायपास", "खराडी बायपास", 18.5523, 73.9378, "EON IT Park & Aqua Interchange"),
    ]
    for idx, (sid, en, hi, mr, lat, lng, lm) in enumerate(orange_specs, start=1):
        stations_by_id[sid] = {
            "id": sid,
            "lineIds": ["orange"],
            "orderByLine": {"orange": idx},
            "name": {"en": en, "hi": hi, "mr": mr},
            "lat": lat,
            "lng": lng,
            "status": "proposed",
            "elevated": True,
            "interchangeLines": ["orange", "purple"] if "swargate" in sid else (["orange", "aqua"] if sid == "kharadi_bypass" else []),
            "exits": [f"Proposed Exit - {lm}"],
            "nearbyLandmark": {"en": lm, "hi": lm, "mr": lm},
            "tier": 3,
        }

    return list(stations_by_id.values())


def build_segments(stations_by_id: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    raw_pink_segs = load_json(ROOT / "data" / "segments.json")["segments"]
    segments: list[dict[str, Any]] = []

    for seg in raw_pink_segs:
        segments.append(
            {
                "id": seg["id"],
                "lineId": "pink",
                "fromId": seg["from_id"],
                "toId": seg["to_id"],
                "scheduledSeconds": seg["approx_sec"],
                "distanceKm": seg["distance_km"],
                "elevated": seg.get("elevated", True),
                "passThroughIds": seg.get("pass_through_ids") or [],
                "tier": 1,
            }
        )

    def add_line_segments(line_id: str, ordered_ids: list[str], ug_ids: set[str], tier: int, sec: int = 115) -> None:
        for idx in range(len(ordered_ids) - 1):
            a = ordered_ids[idx]
            b = ordered_ids[idx + 1]
            elev = not (a in ug_ids or b in ug_ids)
            segments.append(
                {
                    "id": f"{line_id}-seg-{idx + 1:02d}",
                    "lineId": line_id,
                    "fromId": a,
                    "toId": b,
                    "scheduledSeconds": sec,
                    "distanceKm": 1.15,
                    "elevated": elev,
                    "passThroughIds": [],
                    "tier": tier,
                }
            )

    purple_ids = [
        "pcmc_bhavan", "sant_tukaram_nagar", "bhosari_nashik_phata", "kasarwadi",
        "phugewadi", "dapodi", "bopodi", "khadki", "range_hill",
        "shivaji_nagar", "district_court", "kasba_peth", "mahatma_phule_mandai", "swargate",
    ]
    add_line_segments("purple", purple_ids, {"shivaji_nagar", "district_court", "kasba_peth", "mahatma_phule_mandai", "swargate"}, tier=2, sec=110)

    aqua_ids = [
        "vanaz", "anand_nagar", "ideal_colony", "nal_stop", "garware_college",
        "deccan_gymkhana", "sambhaji_udyan", "pmc_bhavan", "district_court",
        "mangalwar_peth", "pune_railway_station", "ruby_hall_clinic",
        "bund_garden", "yerawada", "kalyani_nagar", "ramwadi",
    ]
    add_line_segments("aqua", aqua_ids, set(), tier=2, sec=105)

    orange_ids = ["khadakwasla", "manik_baug", "swargate_orange", "hadapsar", "kharadi_bypass"]
    add_line_segments("orange", orange_ids, set(), tier=3, sec=180)

    return segments


def build_packs(stations_by_id: dict[str, dict[str, Any]], segments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    raw_packs = load_json(ROOT / "packs" / "all_facts.json")["segments"]
    packs_by_seg: dict[str, dict[str, Any]] = {}

    seg_lookup = {s["id"]: s for s in segments}

    for seg_pack in raw_packs:
        sid = seg_pack["segment_id"]
        seg_meta = seg_lookup.get(sid, {})
        to_station = stations_by_id.get(seg_meta.get("toId", ""), {})
        to_name = to_station.get("name", {"en": seg_pack["to"], "hi": seg_pack["to"], "mr": seg_pack["to"]})
        to_lm = to_station.get("nearbyLandmark", {"en": seg_pack["to"], "hi": seg_pack["to"], "mr": seg_pack["to"]})

        facts = []
        for fact in seg_pack["facts"]:
            then_en, now_en = split_then_now(fact.get("then_vs_now", ""))
            facts.append(
                {
                    "id": fact["id"],
                    "eraTag": "both",
                    "text": fact["text"],
                    "thenText": {
                        "en": then_en,
                        "hi": f"ऐतिहासिक पृष्ठभूमि: {fact['text']['hi']}",
                        "mr": f"ऐतिहासिक पार्श्वभूमी: {fact['text']['mr']}",
                    },
                    "nowText": {
                        "en": now_en,
                        "hi": f"वर्तमान स्वरूप: {fact['text']['hi']}",
                        "mr": f"सध्याचे स्वरूप: {fact['text']['mr']}",
                    },
                    "sourceTitle": fact["source_title"],
                    "sourceUrl": fact["source_url"],
                    "placeId": fact.get("place_id") or "",
                    "verified": bool(fact.get("verified", True)),
                }
            )

        interchange_note_en = (
            " Transfer here for Purple and Aqua lines."
            if seg_meta.get("toId") == "district_court"
            else ""
        )
        interchange_note_hi = (
            " यहाँ से पर्पल और एक्वा लाइन के लिए इंटरचेंज उपलब्ध है।"
            if seg_meta.get("toId") == "district_court"
            else ""
        )
        interchange_note_mr = (
            " येथे पर्पल आणि अ‍ॅक्वा लाईनसाठी इंटरचेंज उपलब्ध आहे."
            if seg_meta.get("toId") == "district_court"
            else ""
        )

        packs_by_seg[sid] = {
            "segmentId": sid,
            "tier": 1,
            "verified": True,
            "facts": facts,
            "closingLine": {
                "en": f"Approaching {to_name['en']}. Watch for {to_lm['en']}.{interchange_note_en}",
                "hi": f"अगला स्टेशन {to_name['hi']} आ रहा है। पास में {to_lm['hi']} स्थित है।{interchange_note_hi}",
                "mr": f"पुढील स्थानक {to_name['mr']} येत आहे. जवळच {to_lm['mr']} आहे.{interchange_note_mr}",
            },
        }

    # Tier 2 core packs for Purple & Aqua core stations
    tier2_facts_by_station = {
        "shivaji_nagar": (
            "Shivajinagar evolved from historic Bhamburde village into Pune's transport and judicial hub alongside the 8th-century rock-cut Pataleshwar Caves.",
            "शिवाजीनगर ऐतिहासिक भांबुर्डे गांव से विकसित होकर 8वीं सदी की पातालेश्वर गुफाओं के पास पुणे का प्रमुख परिवहन केंद्र बना।",
            "शिवाजीनगर हे ऐतिहासिक भांबुर्डे गावातून विकसित होऊन ८व्या शतकातील पाताळेश्वर लेण्यांजवळ पुण्याचे प्रमुख वाहतूक केंद्र बनले.",
            "Shivajinagar, Pune - Wikipedia",
            "https://en.wikipedia.org/wiki/Shivajinagar,_Pune",
        ),
        "district_court": (
            "District Court is Pune Metro's tri-line hub connecting Purple, Aqua, and Pink lines beside the 1928 neoclassical court complex.",
            "डिस्ट्रिक्ट कोर्ट पुणे मेट्रो का त्रि-लाइन हब है जो 1928 के ऐतिहासिक न्यायालय परिसर के पास पर्पल, एक्वा और पिंक लाइनों को जोड़ता है।",
            "जिल्हा न्यायालय हे पुणे मेट्रोचे त्रिमार्गी इंटरचेंज केंद्र असून १९२८ च्या ऐतिहासिक न्यायालयाजवळ पर्पल, अ‍ॅक्वा आणि पिंक मार्गिका जोडते.",
            "District Court metro station - Wikipedia",
            "https://en.wikipedia.org/wiki/District_Court_metro_station_(Pune)",
        ),
        "deccan_gymkhana": (
            "Established in 1906, Deccan Gymkhana anchors Pune's academic and cultural heart near Fergusson College and the Mutha riverbank.",
            "1906 में स्थापित डेक्कन जिमखाना फर्ग्यूसन कॉलेज और मुठा नदी के किनारे पुणे का प्रमुख सांस्कृतिक केंद्र है।",
            "१९०६ मध्ये स्थापन झालेला डेक्कन जिमखाना परिसर फर्ग्युसन कॉलेज आणि मुठा नदीकाठच्या सांस्कृतिक वारशाचे केंद्र आहे.",
            "Deccan Gymkhana - Wikipedia",
            "https://en.wikipedia.org/wiki/Deccan_Gymkhana",
        ),
        "pmc_bhavan": (
            "PMC Bhavan sits opposite the Pune Municipal Corporation headquarters overlooking the historic Mutha Riverfront and Congress Bhavan.",
            "पीएमसी भवन ऐतिहासिक मुठा नदी किनारे स्थित पुणे नगर निगम मुख्यालय के सामने प्रमुख नागरिक केंद्र है।",
            "पीएमसी भवन हे मुठा नदीकाठच्या पुणे महानगरपालिका मुख्यालयासमोरील महत्त्वाचे नागरी केंद्र आहे.",
            "Pune Municipal Corporation - Wikipedia",
            "https://en.wikipedia.org/wiki/Pune_Municipal_Corporation",
        ),
        "pune_railway_station": (
            "Opened in 1858 by the Great Indian Peninsula Railway, Pune Junction links Deccan rail travel directly to the elevated Aqua Line.",
            "1858 में ग्रेट इंडियन पेनिनसुला रेलवे द्वारा शुरू पुणे जंक्शन आज सीधे एलिवेटेड एक्वा लाइन से जुड़ा है।",
            "१८५८ मध्ये ग्रेट इंडियन पेनिन्सुला रेल्वेने सुरू केलेले पुणे जंक्शन आज थेट एलिव्हेटेड अ‍ॅक्वा लाईनशी जोडलेले आहे.",
            "Pune Junction railway station - Wikipedia",
            "https://en.wikipedia.org/wiki/Pune_Junction_railway_station",
        ),
        "swargate": (
            "Historically an 18th-century Peshwa-era southern guard post ('Sawar Gate'), Swargate is now Pune's deep underground multimodal interchange.",
            "18वीं सदी में पेशवा कालीन दक्षिणी चौकी रहा स्वारगेट आज पुणे का प्रमुख भूमिगत मल्टीमॉडल ट्रांजिट हब है।",
            "१८व्या शतकातील पेशवेकालीन दक्षिणेकडील चौकी असलेले स्वारगेट आज पुण्याचे प्रमुख भूमिगत बहुविध वाहतूक केंद्र आहे.",
            "Swargate - Wikipedia",
            "https://en.wikipedia.org/wiki/Swargate",
        ),
    }

    for seg in segments:
        sid = seg["id"]
        if sid in packs_by_seg:
            continue
        to_st = stations_by_id[seg["toId"]]
        from_st = stations_by_id[seg["fromId"]]
        is_tier2 = seg["tier"] == 2
        fact_source = tier2_facts_by_station.get(seg["toId"]) or tier2_facts_by_station.get(seg["fromId"])
        facts = []
        if is_tier2 and fact_source:
            en, hi, mr, stitle, surl = fact_source
            facts.append(
                {
                    "id": f"{sid}-f1",
                    "eraTag": "both",
                    "text": {"en": en, "hi": hi, "mr": mr},
                    "thenText": {"en": en, "hi": hi, "mr": mr},
                    "nowText": {
                        "en": f"Served by Pune Metro {seg['lineId'].title()} Line at {to_st['name']['en']}.",
                        "hi": f"{to_st['name']['hi']} मेट्रो स्टेशन द्वारा सेवित आधुनिक कॉरिडोर।",
                        "mr": f"{to_st['name']['mr']} मेट्रो स्थानकाद्वारे जोडलेला आधुनिक मार्ग.",
                    },
                    "sourceTitle": stitle,
                    "sourceUrl": surl,
                    "placeId": "",
                    "verified": True,
                }
            )
        else:
            facts.append(
                {
                    "id": f"{sid}-f1",
                    "eraTag": "now",
                    "text": {
                        "en": f"Live-grounded corridor preview between {from_st['name']['en']} and {to_st['name']['en']} near {to_st['nearbyLandmark']['en']}.",
                        "hi": f"{from_st['name']['hi']} और {to_st['name']['hi']} के बीच लाइव-ग्राउंडेड कॉरिडोर प्रीव्यू।",
                        "mr": f"{from_st['name']['mr']} आणि {to_st['name']['mr']} दरम्यानचा लाइव्ह-ग्राउंडेड मार्ग प्रिव्ह्यू.",
                    },
                    "thenText": {
                        "en": "Historic Pune neighborhood corridor transitioning toward rapid transit.",
                        "hi": "ऐतिहासिक पुणे उपनगर जो आधुनिक रैपिड ट्रांजिट से जुड़ रहा है।",
                        "mr": "आधुनिक जलद वाहतुकीशी जोडला जाणारा पुण्याचा ऐतिहासिक परिसर.",
                    },
                    "nowText": {
                        "en": f"Connected via Pune Metro {seg['lineId'].title()} corridor.",
                        "hi": f"पुणे मेट्रो {seg['lineId']} कॉरिडोर का हिस्सा।",
                        "mr": f"पुणे मेट्रो {seg['lineId']} मार्गिकेचा भाग.",
                    },
                    "sourceTitle": "Pune Metro Network Documentation",
                    "sourceUrl": "https://www.punemetrorail.org/",
                    "placeId": "",
                    "verified": False,
                }
            )

        packs_by_seg[sid] = {
            "segmentId": sid,
            "tier": seg["tier"],
            "verified": bool(is_tier2 and fact_source),
            "facts": facts,
            "closingLine": {
                "en": f"Approaching {to_st['name']['en']}. Nearby: {to_st['nearbyLandmark']['en']}.",
                "hi": f"अगला स्टेशन {to_st['name']['hi']} आ रहा है। पास में {to_st['nearbyLandmark']['hi']} है।",
                "mr": f"पुढील स्थानक {to_st['name']['mr']} येत आहे. जवळच {to_st['nearbyLandmark']['mr']} आहे.",
            },
        }

    return list(packs_by_seg.values())


def build_landmarks() -> list[dict[str, Any]]:
    raw = {item["id"]: item for item in load_json(ROOT / "data" / "landmarks.json")["landmarks"]}
    return [
        {
            "id": "shaniwar_wada",
            "name": {"en": "Shaniwar Wada", "hi": "शनिवार वाड़ा", "mr": "शनिवार वाडा"},
            "eraYear": "1732",
            "summary": {
                "en": raw["shaniwar_wada"]["fact"],
                "hi": "1732 में निर्मित शनिवार वाड़ा 1818 तक मराठा पेशवाओं का मुख्य किलाबंद राजमहल था।",
                "mr": "१७३२ मध्ये बांधलेला शनिवार वाडा १८१८ पर्यंत मराठा पेशव्यांचे मुख्य सत्तास्थान आणि भव्य वाडा होता.",
            },
            "thenText": {
                "en": "18th-century Peshwa seat of Maratha governance.",
                "hi": "18वीं सदी में मराठा पेशवाओं का शासन केंद्र।",
                "mr": "१८व्या शतकातील मराठा पेशव्यांचे सत्ताकेंद्र.",
            },
            "nowText": {
                "en": "Protected heritage monument near Kasba Peth Metro.",
                "hi": "कसबा पेठ मेट्रो के पास संरक्षित ऐतिहासिक स्मारक।",
                "mr": "कसबा पेठ मेट्रो स्थानकाजवळील संरक्षित ऐतिहासिक वास्तू.",
            },
            "sourceTitle": "Shaniwar Wada - Wikipedia",
            "sourceUrl": raw["shaniwar_wada"]["source_url"],
        },
        {
            "id": "dagdusheth_ganpati",
            "name": {"en": "Dagdusheth Ganpati", "hi": "दगडूशेठ गणपति", "mr": "दगडूशेठ हलवाई गणपती"},
            "eraYear": "1893",
            "summary": {
                "en": raw["dagdusheth_ganpati"]["fact"],
                "hi": "1893 में स्थापित श्रीमंत दगडूशेठ हलवाई गणपति मंदिर पुणे के सार्वजनिक गणेशोत्सव का प्रमुख केंद्र है।",
                "mr": "१८९३ मध्ये स्थापित श्रीमंत दगडूशेठ हलवाई गणपती मंदिर हे पुण्याच्या सार्वजनिक गणेशोत्सवाचे प्रमुख श्रद्धास्थान आहे.",
            },
            "thenText": {
                "en": "Founded in 1893; anchored Lokmanya Tilak's public Ganeshotsav.",
                "hi": "1893 में स्थापित; सार्वजनिक गणेशोत्सव की ऐतिहासिक परंपरा।",
                "mr": "१८९३ मधील स्थापना; सार्वजनिक गणेशोत्सवाची ऐतिहासिक परंपरा.",
            },
            "nowText": {
                "en": "Revered cultural landmark near Mandai underground metro.",
                "hi": "मंडई भूमिगत मेट्रो के पास प्रमुख सांस्कृतिक व धार्मिक स्थल।",
                "mr": "मंडई भूमिगत मेट्रो स्थानकाजवळील प्रसिद्ध श्रद्धास्थान.",
            },
            "sourceTitle": "Dagdusheth Halwai Ganapati Temple - Wikipedia",
            "sourceUrl": raw["dagdusheth_ganpati"]["source_url"],
        },
        {
            "id": "sppu_main_building",
            "name": {"en": "SPPU Main Building", "hi": "एसपीपीयू मुख्य भवन", "mr": "सावित्रीबाई फुले पुणे विद्यापीठ"},
            "eraYear": "1864 / 1949",
            "summary": {
                "en": raw["sppu_main_building"]["fact"],
                "hi": "1860 के दशक में बॉम्बे गवर्नर के मानसून निवास के रूप में बना गोथिक भवन 1949 में पुणे विश्वविद्यालय बना।",
                "mr": "१८६० च्या दशकात बॉम्बेच्या गव्हर्नरचे पावसाळी निवासस्थान म्हणून बांधलेली गॉथिक वास्तू १९४९ मध्ये पुणे विद्यापीठ बनली.",
            },
            "thenText": {
                "en": "1864 monsoon Governor House of Bombay Presidency.",
                "hi": "1864 में बॉम्बे प्रेसीडेंसी के गवर्नर का मानसून निवास।",
                "mr": "१८६४ मधील बॉम्बे प्रेसिडेन्सीच्या गव्हर्नरांचे पावसाळी निवासस्थान.",
            },
            "nowText": {
                "en": "411-acre SPPU heritage campus directly served by Pink Line.",
                "hi": "पिंक लाइन से सीधे जुड़ा 411 एकड़ का एसपीपीयू परिसर।",
                "mr": "पिंक लाईनने थेट जोडलेले ४११ एकरचे विद्यापीठ संकुल.",
            },
            "sourceTitle": "Savitribai Phule Pune University - Wikipedia",
            "sourceUrl": raw["sppu_main_building"]["source_url"],
        },
        {
            "id": "aga_khan_palace",
            "name": {"en": "Aga Khan Palace", "hi": "आगा खान पैलेस", "mr": "आगा खान पॅलेस"},
            "eraYear": "1892",
            "summary": {
                "en": raw["aga_khan_palace"]["fact"],
                "hi": "1892 में सुल्तान मुहम्मद शाह आगा खान तृतीय द्वारा निर्मित यह महल भारत के स्वतंत्रता संग्राम का राष्ट्रीय स्मारक है।",
                "mr": "१८९२ मध्ये बांधलेला हा राजवाडा भारतीय स्वातंत्र्यलढ्यातील महात्मा गांधींच्या वास्तव्याचे राष्ट्रीय स्मारक आहे.",
            },
            "thenText": {
                "en": "1892 drought-relief palace & 1942 Quit India internment site.",
                "hi": "1892 में अकाल राहत हेतु निर्मित व 1942 स्वतंत्रता आंदोलन का साक्षी।",
                "mr": "१८९२ मधील दुष्काळ निवारण बांधकाम व १९४२ च्या स्वातंत्र्यलढ्याचा साक्षीदार.",
            },
            "nowText": {
                "en": "Gandhi National Memorial near Yerawada Aqua Line.",
                "hi": "येरवडा एक्वा लाइन के पास गांधी राष्ट्रीय स्मारक।",
                "mr": "येरवडा अ‍ॅक्वा लाईनजवळील गांधी राष्ट्रीय स्मारक.",
            },
            "sourceTitle": "Aga Khan Palace - Wikipedia",
            "sourceUrl": raw["aga_khan_palace"]["source_url"],
        },
        {
            "id": "sinhagad_fort",
            "name": {"en": "Sinhagad Fort", "hi": "सिंहगढ़ किला", "mr": "सिंहगड किल्ला"},
            "eraYear": "1670",
            "summary": {
                "en": raw["sinhagad_fort"]["fact"],
                "hi": "पुणे से 28 किमी दक्षिण-पश्चिम में स्थित प्राचीन कोंढाणा किला 1670 के ऐतिहासिक सिंहगढ़ युद्ध का साक्षी है।",
                "mr": "पुण्यापासून २८ किमी नैऋत्येस असलेला प्राचीन कोंढाणा किल्ला १६७० च्या ऐतिहासिक सिंहगड लढाईचा साक्षीदार आहे.",
            },
            "thenText": {
                "en": "Historic Maratha hill fortress (Kondhana) of the 1670 battle.",
                "hi": "1670 की ऐतिहासिक लड़ाई वाला प्राचीन कोंढाणा पहाड़ी किला।",
                "mr": "१६७० च्या पराक्रमाचा साक्षीदार प्राचीन कोंढाणा गड.",
            },
            "nowText": {
                "en": "Iconic Sahyadri trekking landmark visible on clear Pune horizons.",
                "hi": "पुणे के क्षितिज पर दिखने वाला प्रमुख सह्याद्री पर्यटन स्थल।",
                "mr": "पुण्याच्या क्षितिजावर दिसणारे लोकप्रिय ऐतिहासिक व पर्यटन स्थळ.",
            },
            "sourceTitle": "Sinhagad - Wikipedia",
            "sourceUrl": raw["sinhagad_fort"]["source_url"],
        },
        {
            "id": "district_court",
            "name": {"en": "District Court Hub", "hi": "डिस्ट्रिक्ट कोर्ट हब", "mr": "जिल्हा न्यायालय केंद्र"},
            "eraYear": "1928 / 2023",
            "summary": {
                "en": raw["district_court"]["fact"],
                "hi": "1928 के ऐतिहासिक पुणे जिला न्यायालय के पास स्थित यह स्टेशन पिंक, एक्वा और 33 मीटर गहरी पर्पल लाइन को जोड़ता है।",
                "mr": "१९२८ च्या ऐतिहासिक जिल्हा न्यायालयाजवळील हे स्थानक पिंक, अ‍ॅक्वा आणि ३३ मीटर खोल पर्पल मार्गिकांना जोडते.",
            },
            "thenText": {
                "en": "1928 heritage judicial complex along the Mutha bank.",
                "hi": "मुठा नदी किनारे 1928 का ऐतिहासिक न्यायिक परिसर।",
                "mr": "मुठा नदीकाठचा १९२८ चा ऐतिहासिक न्यायालय परिसर.",
            },
            "nowText": {
                "en": "Pune Metro's flagship tri-line interchange & check-in hub.",
                "hi": "पुणे मेट्रो का प्रमुख त्रि-लाइन इंटरचेंज और चेक-इन हब।",
                "mr": "पुणे मेट्रोचे प्रमुख त्रिमार्गी इंटरचेंज केंद्र.",
            },
            "sourceTitle": "District Court metro station - Wikipedia",
            "sourceUrl": raw["district_court"]["source_url"],
        },
    ]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    lines = build_lines()
    stations = build_stations()
    stations_by_id = {s["id"]: s for s in stations}
    segments = build_segments(stations_by_id)
    packs = build_packs(stations_by_id, segments)
    landmarks = build_landmarks()

    (OUT / "lines.json").write_text(json.dumps(lines, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "stations.json").write_text(json.dumps(stations, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "segments.json").write_text(json.dumps(segments, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "packs.json").write_text(json.dumps(packs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "landmarks.json").write_text(json.dumps(landmarks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Built src/data: {len(lines)} lines, {len(stations)} stations, {len(segments)} segments, {len(packs)} packs, {len(landmarks)} landmarks.")


if __name__ == "__main__":
    main()
