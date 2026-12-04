import { Language } from '../types/peth';

export const UI_COPY: Record<
  Language,
  {
    appTitle: string;
    subtitle: string;
    modeStation: string;
    modeInTrain: string;
    modeExit: string;
    toDistrictCourt: string;
    toMaan: string;
    outbound: string;
    inbound: string;
    destinationLabel: string;
    currentStop: string;
    nextStop: string;
    manualCorrection: string;
    demoRide: string;
    audioFirst: string;
    quickCommuter: string;
    explorer: string;
    thenTab: string;
    nowTab: string;
    bothTab: string;
    verifiedBadge: string;
    liveGroundedBadge: string;
    tunnelBanner: string;
    passingNonStop: string;
    askPlaceholder: string;
    askButton: string;
    receiptsToggle: string;
    ungroundedTitle: string;
    groundedTitle: string;
    boardCta: string;
    gotOffCta: string;
    skipIntro: string;
    enterApp: string;
    replayIntro: string;
    landmarksPill: string;
    footerCredit: string;
  }
> = {
  en: {
    appTitle: 'PETH',
    subtitle: 'Window Seat Time Machine',
    modeStation: 'Station',
    modeInTrain: 'In-Train',
    modeExit: 'Exit',
    toDistrictCourt: 'To District Court',
    toMaan: 'To Maan / Terminus',
    outbound: 'Outbound',
    inbound: 'Inbound',
    destinationLabel: 'Where are you getting off?',
    currentStop: 'Current / Passed',
    nextStop: 'Next Stop',
    manualCorrection: "I'm at Stop X",
    demoRide: 'Demo Ride',
    audioFirst: 'Audio-First',
    quickCommuter: 'Quick Commuter',
    explorer: 'Explorer',
    thenTab: 'Then',
    nowTab: 'Now',
    bothTab: 'Then vs Now',
    verifiedBadge: 'Verified Pack',
    liveGroundedBadge: 'Live-grounded, not pre-verified',
    tunnelBanner: 'Underground Tunnel Section — GPS & window view paused; using timetable + cached heritage facts.',
    passingNonStop: 'Passing non-stop landmark anchor:',
    askPlaceholder: 'Ask what is outside right now...',
    askButton: 'Ask Gemini',
    receiptsToggle: 'Receipts Mode (Compare Ungrounded vs Grounded)',
    ungroundedTitle: 'Without Grounding (Pure AI)',
    groundedTitle: 'With Search & Maps Grounding',
    boardCta: "I've Boarded — Start Window Guide",
    gotOffCta: "I've Got Off — Explore Exit",
    skipIntro: 'Skip Intro',
    enterApp: 'Enter PETH',
    replayIntro: 'Replay Intro',
    landmarksPill: 'Pune Landmarks',
    footerCredit: 'Data & route references: Maha-Metro, PMC · Independent Build with Gemini hackathon project.',
  },
  hi: {
    appTitle: 'PETH',
    subtitle: 'विंडो सीट टाइम मशीन',
    modeStation: 'स्टेशन',
    modeInTrain: 'ट्रेन में',
    modeExit: 'निकास',
    toDistrictCourt: 'डिस्ट्रिक्ट कोर्ट की ओर',
    toMaan: 'मान / टर्मिनस की ओर',
    outbound: 'आउटबाउंड',
    inbound: 'इनबाउंड',
    destinationLabel: 'आप किस स्टेशन पर उतरेंगे?',
    currentStop: 'वर्तमान / पिछला स्टेशन',
    nextStop: 'अगला स्टेशन',
    manualCorrection: 'मैं इस स्टेशन पर हूँ',
    demoRide: 'डेमो राइड',
    audioFirst: 'ऑडियो-फर्स्ट',
    quickCommuter: 'त्वरित यात्री',
    explorer: 'एक्सप्लोरर',
    thenTab: 'पहले',
    nowTab: 'अब',
    bothTab: 'तब और अब',
    verifiedBadge: 'सत्यापित पैक',
    liveGroundedBadge: 'लाइव-ग्राउंडेड (पूर्व-सत्यापित नहीं)',
    tunnelBanner: 'भूमिगत सुरंग खंड — जीपीएस और विंडो व्यू रुका; टाइमटेबल और कैश्ड तथ्य सक्रिय।',
    passingNonStop: 'बिना रुके गुजरता लैंडमार्क:',
    askPlaceholder: 'खिड़की के बाहर क्या है, पूछें...',
    askButton: 'जेमिनी से पूछें',
    receiptsToggle: 'रिसिप्ट्स मोड (अनग्राउंडेड बनाम ग्राउंडेड तुलना)',
    ungroundedTitle: 'बिना ग्राउंडिंग (केवल एआई)',
    groundedTitle: 'सर्च और मैप्स ग्राउंडिंग के साथ',
    boardCta: 'मैं ट्रेन में हूँ — विंडो गाइड शुरू करें',
    gotOffCta: 'मैं उतर गया — आसपास देखें',
    skipIntro: 'इंट्रो छोड़ें',
    enterApp: 'PETH शुरू करें',
    replayIntro: 'इंट्रो फिर देखें',
    landmarksPill: 'पुणे के प्रमुख स्थल',
    footerCredit: 'डेटा व रूट संदर्भ: महा-मेट्रो, पीएमसी · स्वतंत्र Build with Gemini हैकथॉन प्रोजेक्ट।',
  },
  mr: {
    appTitle: 'PETH',
    subtitle: 'विंडो सीट टाइम मशीन',
    modeStation: 'स्थानक',
    modeInTrain: 'मेट्रो प्रवास',
    modeExit: 'बाहेर पडा',
    toDistrictCourt: 'जिल्हा न्यायालयाकडे',
    toMaan: 'मान / अंतिम स्थानकाकडे',
    outbound: 'परतीचा मार्ग',
    inbound: 'येणारा मार्ग',
    destinationLabel: 'तुम्ही कोणत्या स्थानकावर उतरणार आहात?',
    currentStop: 'सध्याचे / मागील स्थानक',
    nextStop: 'पुढील स्थानक',
    manualCorrection: 'मी या स्थानकावर आहे',
    demoRide: 'डेमो प्रवास',
    audioFirst: 'ऑडिओ-फर्स्ट',
    quickCommuter: 'जलद प्रवासी',
    explorer: 'एक्सप्लोरर',
    thenTab: 'पूर्वी',
    nowTab: 'आता',
    bothTab: 'तेव्हा आणि आता',
    verifiedBadge: 'पडताळलेला पॅक',
    liveGroundedBadge: 'लाइव्ह-ग्राउंडेड (पूर्व-पडताळलेला नाही)',
    tunnelBanner: 'भूमिगत बोगदा विभाग — जीपीएस व खिडकी दृश्य थांबले; वेळापत्रक व स्थानिक माहिती सुरू.',
    passingNonStop: 'न थांबता पुढे जाणारे स्थानक:',
    askPlaceholder: 'खिडकीबाहेर काय आहे ते विचारा...',
    askButton: 'जेमिनीला विचारा',
    receiptsToggle: 'रिसिप्ट्स मोड (ग्राउंडेड विरुद्ध अनग्राउंडेड)',
    ungroundedTitle: 'ग्राउंडिंगशिवाय (केवळ एआय)',
    groundedTitle: 'सर्च आणि मॅप्स ग्राउंडिंगसह',
    boardCta: 'मी मेट्रोमध्ये चढलो — गाईड सुरू करा',
    gotOffCta: 'मी उतरलो — परिसर पहा',
    skipIntro: 'इंट्रो वगळा',
    enterApp: 'PETH सुरू करा',
    replayIntro: 'इंट्रो पुन्हा पहा',
    landmarksPill: 'पुण्यातील वारसा स्थळे',
    footerCredit: 'माहिती व मार्ग संदर्भ: महा-मेट्रो, पुणे मनपा · स्वतंत्र Build with Gemini हॅकेथॉन प्रकल्प.',
  },
};
