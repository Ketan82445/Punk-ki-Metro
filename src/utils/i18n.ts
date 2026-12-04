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
    stopDemo: string;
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
    askTitle: string;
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
    corridorStops: string;
    footerCredit: string;
  }
> = {
  en: {
    appTitle: 'PETH',
    subtitle: 'Pune Metro Transit & Heritage Guide',
    modeStation: 'Station',
    modeInTrain: 'In-Train',
    modeExit: 'Exit Guide',
    toDistrictCourt: 'To District Court',
    toMaan: 'To Maan',
    outbound: 'Outbound',
    inbound: 'Inbound',
    destinationLabel: 'Destination stop',
    currentStop: 'Current stop',
    nextStop: 'Next stop',
    manualCorrection: 'Jump to stop',
    demoRide: 'Start Demo Ride',
    stopDemo: 'Stop Ride',
    audioFirst: 'Large Text',
    quickCommuter: 'Quick Mode',
    explorer: 'Story Mode',
    thenTab: 'Then',
    nowTab: 'Now',
    bothTab: 'Then & Now',
    verifiedBadge: 'Verified Heritage',
    liveGroundedBadge: 'Live Grounded',
    tunnelBanner: 'Underground tunnel section — GPS & camera paused; timetable and cached stories active.',
    passingNonStop: 'Passing non-stop:',
    askTitle: 'Ask about this stretch',
    askPlaceholder: 'Ask what is outside right now...',
    askButton: 'Ask',
    receiptsToggle: 'Compare with & without live search',
    ungroundedTitle: 'Standard AI',
    groundedTitle: 'Grounded with Search & Maps',
    boardCta: 'Board Train — Start Window Guide',
    gotOffCta: 'Explore Around This Station',
    skipIntro: 'Close',
    enterApp: 'Start Exploring',
    replayIntro: 'Pune Skyline',
    landmarksPill: 'Pune Landmarks',
    corridorStops: 'Route Stops',
    footerCredit: 'Pune Metro route references · Maha-Metro & PMC · Zero location data stored.',
  },
  hi: {
    appTitle: 'PETH',
    subtitle: 'पुणे मेट्रो विरासत और यात्रा गाइड',
    modeStation: 'स्टेशन',
    modeInTrain: 'ट्रेन में',
    modeExit: 'निकास गाइड',
    toDistrictCourt: 'डिस्ट्रिक्ट कोर्ट की ओर',
    toMaan: 'मान की ओर',
    outbound: 'आउटबाउंड',
    inbound: 'इनबाउंड',
    destinationLabel: 'गंतव्य स्टेशन',
    currentStop: 'वर्तमान स्टेशन',
    nextStop: 'अगला स्टेशन',
    manualCorrection: 'स्टेशन चुनें',
    demoRide: 'डेमो राइड शुरू करें',
    stopDemo: 'राइड रोकें',
    audioFirst: 'बड़ा टेक्स्ट',
    quickCommuter: 'संक्षिप्त मोड',
    explorer: 'विस्तृत मोड',
    thenTab: 'पहले',
    nowTab: 'अब',
    bothTab: 'तब और अब',
    verifiedBadge: 'सत्यापित विरासत',
    liveGroundedBadge: 'लाइव ग्राउंडेड',
    tunnelBanner: 'भूमिगत सुरंग खंड — जीपीएस और कैमरा रुका; समय-सारिणी और सहेजी कहानियाँ सक्रिय।',
    passingNonStop: 'बिना रुके गुजरता स्थान:',
    askTitle: 'इस मार्ग के बारे में पूछें',
    askPlaceholder: 'खिड़की के बाहर क्या है, पूछें...',
    askButton: 'पूछें',
    receiptsToggle: 'लाइव सर्च के साथ और बिना तुलना करें',
    ungroundedTitle: 'सामान्य एआई',
    groundedTitle: 'सर्च और मैप्स के साथ',
    boardCta: 'ट्रेन में चढ़ें — विंडो गाइड शुरू करें',
    gotOffCta: 'इस स्टेशन के आसपास देखें',
    skipIntro: 'बंद करें',
    enterApp: 'यात्रा शुरू करें',
    replayIntro: 'पुणे स्काईलाइन',
    landmarksPill: 'पुणे के प्रमुख स्थल',
    corridorStops: 'मार्ग के स्टेशन',
    footerCredit: 'पुणे मेट्रो संदर्भ · महा-मेट्रो व पीएमसी · लोकेशन डेटा सर्वर पर सहेजा नहीं जाता।',
  },
  mr: {
    appTitle: 'PETH',
    subtitle: 'पुणे मेट्रो वारसा आणि प्रवास मार्गदर्शक',
    modeStation: 'स्थानक',
    modeInTrain: 'मेट्रो प्रवास',
    modeExit: 'परिसर गाईड',
    toDistrictCourt: 'जिल्हा न्यायालयाकडे',
    toMaan: 'मानकडे',
    outbound: 'पुढचा मार्ग',
    inbound: 'परतीचा मार्ग',
    destinationLabel: 'उतरण्याचे स्थानक',
    currentStop: 'सध्याचे स्थानक',
    nextStop: 'पुढील स्थानक',
    manualCorrection: 'स्थानक निवडा',
    demoRide: 'डेमो प्रवास सुरू करा',
    stopDemo: 'प्रवास थांबवा',
    audioFirst: 'मोठा मजकूर',
    quickCommuter: 'संक्षिप्त मोड',
    explorer: 'सविस्तर मोड',
    thenTab: 'पूर्वी',
    nowTab: 'आता',
    bothTab: 'तेव्हा आणि आता',
    verifiedBadge: 'पडताळलेला वारसा',
    liveGroundedBadge: 'लाइव्ह ग्राउंडेड',
    tunnelBanner: 'भूमिगत बोगदा विभाग — जीपीएस व कॅमेरा थांबला; वेळापत्रक व स्थानिक माहिती सुरू.',
    passingNonStop: 'न थांबता पुढे जाणारे स्थानक:',
    askTitle: 'या मार्गाबद्दल विचारा',
    askPlaceholder: 'खिडकीबाहेर काय आहे ते विचारा...',
    askButton: 'विचारा',
    receiptsToggle: 'लाइव्ह सर्चसह आणि त्याशिवाय तुलना करा',
    ungroundedTitle: 'सामान्य एआय',
    groundedTitle: 'सर्च आणि मॅप्ससह',
    boardCta: 'मेट्रोमध्ये चढा — गाईड सुरू करा',
    gotOffCta: 'स्थानकाभोवती पहा',
    skipIntro: 'बंद करा',
    enterApp: 'सुरू करा',
    replayIntro: 'पुणे स्कायलाईन',
    landmarksPill: 'पुण्यातील वारसा स्थळे',
    corridorStops: 'मार्गावरील स्थानके',
    footerCredit: 'पुणे मेट्रो संदर्भ · महा-मेट्रो व पुणे मनपा · लोकेशन डेटा साठवला जात नाही.',
  },
};
