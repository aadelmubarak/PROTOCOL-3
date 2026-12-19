export const LANGS = { en: "English", hi: "हिन्दी", te: "తెలుగు" } as const;
export type Lang = keyof typeof LANGS;
export const SPEECH: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN" };

const en = {
  joinTitle: "Join the queue", nickname: "Name or nickname", nicknameHint: "This is called out when it is your turn. No phone number or login needed.",
  getToken: "Get my token", haveToken: "You already have a token here", openToken: "Open my token", newToken: "Get another token",
  waitingNow: "Waiting now", you: "You", yourToken: "Your token", peopleAhead: "people ahead", aboutMin: "About {n} min",
  estimateNote: "This is an estimate, not a guarantee. Staff may call urgent cases first.",
  nowServing: "Now serving", next: "Next", nobody: "—",
  alertAt: "We will alert you when 3 people are ahead", alertOn: "Alerts are on", turnOnAlerts: "Turn on alerts",
  alertBlocked: "Notifications are off in this browser. Keep this page open and it will alert you here.",
  almostThere: "Almost your turn. Please come near the counter.", youAreNext: "You are next",
  yourTurn: "It is your turn! Please go to the counter.", served: "All done. Thank you!",
  skipped: "You missed your call. Please speak to the staff, they can call you back.",
  left: "You have left the queue.", leave: "Leave the queue", leaveConfirm: "Leave the queue? You will lose your place.",
  reconnecting: "Reconnecting… your place is safe.", keepLink: "Your place is saved on this phone. You can close and reopen this page.",
  notFound: "We could not find this page. Please scan the QR code again.",
  scanToJoin: "Scan to join the queue", noPhone: "No phone? Ask the staff for a token.", startSound: "Turn on voice",
  soundOn: "Voice on", announce: "Token {t}, please come to the counter.", language: "Language", loading: "Loading…",
  later: "I need more time", laterHint: "The next 2 people will go before you. You stay in the queue.", laterConfirm: "Let the next 2 people go before you?",
  paused: "Paused for about {n} min", break: "Short break", emergency: "Staff are attending to an emergency", technical: "Technical problem",
  closed: "New tokens are closed for now. Please ask the staff.",
  farTitle: "How far away will you wait?", here: "Here", minAway: "{n} min", goIn: "Start back in about {n} min", goNow: "Time to start walking back.",
  ask: "Ask about my token", askHint: "Speak in English, Hindi or Telugu. Try \"How long do I have to wait?\"", listening: "Listening… tap when done", thinking: "Checking the queue…",
  sayName: "Say my name", heardName: "{n}. If this is right, tap Get my token.", nameMicOff: "The microphone is off. Please type your name or ask the staff.",
  readAloud: "Read it to me", askFailed: "We could not hear that. Please try again.", micBlocked: "The microphone is off. You can still use \"Read it to me\".", askPrivacy: "Your recording is sent to Sarvam AI to understand it. We do not keep it.",
  askToken: "Your token is {t}.", askAhead: "{n} people are ahead of you. The wait is about {m} minutes.", askNow: "Token {t} is being served now.",
  askLater: "Yes. Tap the button, I need more time, and the next 2 people will go first.", askNobodyBehind: "Nobody is behind you, so your place cannot move back.", askLeave: "To leave the queue, tap the leave button at the bottom.",
};
export type Dict = typeof en;

const hi: Dict = {
  joinTitle: "कतार में शामिल हों", nickname: "नाम या उपनाम", nicknameHint: "आपकी बारी आने पर यह नाम पुकारा जाएगा। फ़ोन नंबर या लॉगिन की ज़रूरत नहीं।",
  getToken: "मेरा टोकन लें", haveToken: "आपके पास यहाँ पहले से टोकन है", openToken: "मेरा टोकन खोलें", newToken: "एक और टोकन लें",
  waitingNow: "अभी प्रतीक्षा में", you: "आप", yourToken: "आपका टोकन", peopleAhead: "लोग आपसे आगे", aboutMin: "लगभग {n} मिनट",
  estimateNote: "यह अनुमान है, गारंटी नहीं। ज़रूरी मामलों को पहले बुलाया जा सकता है।",
  nowServing: "अभी सेवा में", next: "अगला", nobody: "—",
  alertAt: "3 लोग आगे रहने पर हम आपको सूचना देंगे", alertOn: "सूचनाएँ चालू हैं", turnOnAlerts: "सूचनाएँ चालू करें",
  alertBlocked: "इस ब्राउज़र में सूचनाएँ बंद हैं। यह पेज खुला रखें, सूचना यहीं मिलेगी।",
  almostThere: "आपकी बारी आने वाली है। कृपया काउंटर के पास आएँ।", youAreNext: "अगली बारी आपकी है",
  yourTurn: "आपकी बारी आ गई है! कृपया काउंटर पर जाएँ।", served: "काम पूरा हुआ। धन्यवाद!",
  skipped: "आपकी बारी निकल गई। कृपया स्टाफ़ से बात करें, वे आपको फिर बुला सकते हैं।",
  left: "आप कतार से बाहर हो गए हैं।", leave: "कतार छोड़ें", leaveConfirm: "कतार छोड़ें? आपकी जगह चली जाएगी।",
  reconnecting: "फिर से जुड़ रहे हैं… आपकी जगह सुरक्षित है।", keepLink: "आपकी जगह इस फ़ोन पर सुरक्षित है। आप यह पेज बंद करके फिर खोल सकते हैं।",
  notFound: "यह पेज नहीं मिला। कृपया QR कोड फिर से स्कैन करें।",
  scanToJoin: "कतार में शामिल होने के लिए स्कैन करें", noPhone: "फ़ोन नहीं है? स्टाफ़ से टोकन माँगें।", startSound: "आवाज़ चालू करें",
  soundOn: "आवाज़ चालू है", announce: "टोकन {t}, कृपया काउंटर पर आएँ।", language: "भाषा", loading: "लोड हो रहा है…",
  later: "मुझे थोड़ा और समय चाहिए", laterHint: "अगले 2 लोग आपसे पहले जाएँगे। आप कतार में बने रहेंगे।", laterConfirm: "क्या अगले 2 लोगों को आपसे पहले जाने दें?",
  paused: "लगभग {n} मिनट के लिए रुका है", break: "छोटा विराम", emergency: "स्टाफ़ एक आपात स्थिति सँभाल रहा है", technical: "तकनीकी समस्या",
  closed: "अभी नए टोकन बंद हैं। कृपया स्टाफ़ से पूछें।",
  farTitle: "आप कितनी दूर इंतज़ार करेंगे?", here: "यहीं", minAway: "{n} मिनट", goIn: "लगभग {n} मिनट में वापस चलें", goNow: "अब वापस चलने का समय है।",
  ask: "मेरे टोकन के बारे में पूछें", askHint: "हिन्दी, अंग्रेज़ी या तेलुगु में बोलें। जैसे \"कितनी देर लगेगी?\"", listening: "सुन रहे हैं… बोलने के बाद दबाएँ", thinking: "कतार देख रहे हैं…",
  sayName: "बोलकर नाम बताएँ", heardName: "{n}। अगर यह सही है, तो टोकन लेने वाला बटन दबाएँ।", nameMicOff: "माइक बंद है। कृपया नाम लिखें या स्टाफ़ से पूछें।",
  readAloud: "पढ़कर सुनाएँ", askFailed: "आवाज़ समझ नहीं आई। कृपया फिर कोशिश करें।", micBlocked: "माइक बंद है। आप \"पढ़कर सुनाएँ\" का उपयोग कर सकते हैं।", askPrivacy: "समझने के लिए आपकी आवाज़ Sarvam AI को भेजी जाती है। हम उसे नहीं रखते।",
  askToken: "आपका टोकन {t} है।", askAhead: "आपसे आगे {n} लोग हैं। लगभग {m} मिनट लगेंगे।", askNow: "अभी टोकन {t} की सेवा हो रही है।",
  askLater: "हाँ। थोड़ा और समय चाहिए वाला बटन दबाएँ, अगले 2 लोग पहले जाएँगे।", askNobodyBehind: "आपके पीछे कोई नहीं है, इसलिए जगह पीछे नहीं हो सकती।", askLeave: "कतार छोड़ने के लिए नीचे वाला बटन दबाएँ।",
};

const te: Dict = {
  joinTitle: "క్యూలో చేరండి", nickname: "పేరు లేదా ముద్దుపేరు", nicknameHint: "మీ వంతు వచ్చినప్పుడు ఈ పేరు పిలుస్తారు. ఫోన్ నంబర్ లేదా లాగిన్ అవసరం లేదు.",
  getToken: "నా టోకెన్ తీసుకోండి", haveToken: "మీకు ఇక్కడ ఇప్పటికే టోకెన్ ఉంది", openToken: "నా టోకెన్ తెరవండి", newToken: "మరో టోకెన్ తీసుకోండి",
  waitingNow: "ఇప్పుడు వేచి ఉన్నారు", you: "మీరు", yourToken: "మీ టోకెన్", peopleAhead: "మంది మీ ముందు ఉన్నారు", aboutMin: "సుమారు {n} నిమిషాలు",
  estimateNote: "ఇది అంచనా మాత్రమే, హామీ కాదు. అత్యవసరమైన వారిని ముందుగా పిలవవచ్చు.",
  nowServing: "ఇప్పుడు సేవలో", next: "తదుపరి", nobody: "—",
  alertAt: "మీ ముందు 3 మంది ఉన్నప్పుడు మీకు తెలియజేస్తాము", alertOn: "అలర్ట్‌లు ఆన్‌లో ఉన్నాయి", turnOnAlerts: "అలర్ట్‌లు ఆన్ చేయండి",
  alertBlocked: "ఈ బ్రౌజర్‌లో నోటిఫికేషన్లు ఆఫ్‌లో ఉన్నాయి. ఈ పేజీని తెరిచి ఉంచండి, ఇక్కడే తెలియజేస్తాము.",
  almostThere: "మీ వంతు దగ్గరపడింది. దయచేసి కౌంటర్ దగ్గరకు రండి.", youAreNext: "తదుపరి వంతు మీదే",
  yourTurn: "మీ వంతు వచ్చింది! దయచేసి కౌంటర్‌కు వెళ్ళండి.", served: "పూర్తయింది. ధన్యవాదాలు!",
  skipped: "మీ పిలుపు తప్పిపోయింది. దయచేసి సిబ్బందితో మాట్లాడండి, వారు మిమ్మల్ని మళ్ళీ పిలవగలరు.",
  left: "మీరు క్యూ నుండి బయటకు వచ్చారు.", leave: "క్యూ వదిలివేయండి", leaveConfirm: "క్యూ వదిలివేయాలా? మీ స్థానం పోతుంది.",
  reconnecting: "మళ్ళీ కనెక్ట్ అవుతోంది… మీ స్థానం భద్రంగా ఉంది.", keepLink: "మీ స్థానం ఈ ఫోన్‌లో భద్రంగా ఉంది. ఈ పేజీని మూసి మళ్ళీ తెరవవచ్చు.",
  notFound: "ఈ పేజీ కనబడలేదు. దయచేసి QR కోడ్‌ను మళ్ళీ స్కాన్ చేయండి.",
  scanToJoin: "క్యూలో చేరడానికి స్కాన్ చేయండి", noPhone: "ఫోన్ లేదా? సిబ్బందిని టోకెన్ అడగండి.", startSound: "వాయిస్ ఆన్ చేయండి",
  soundOn: "వాయిస్ ఆన్‌లో ఉంది", announce: "టోకెన్ {t}, దయచేసి కౌంటర్ వద్దకు రండి.", language: "భాష", loading: "లోడ్ అవుతోంది…",
  later: "నాకు మరికొంత సమయం కావాలి", laterHint: "తర్వాతి 2 మంది మీకంటే ముందు వెళ్తారు. మీరు క్యూలోనే ఉంటారు.", laterConfirm: "తర్వాతి 2 మందిని మీకంటే ముందు వెళ్ళనివ్వాలా?",
  paused: "సుమారు {n} నిమిషాలు ఆగింది", break: "చిన్న విరామం", emergency: "సిబ్బంది అత్యవసర పరిస్థితిని చూస్తున్నారు", technical: "సాంకేతిక సమస్య",
  closed: "ప్రస్తుతం కొత్త టోకెన్లు ఇవ్వడం లేదు. దయచేసి సిబ్బందిని అడగండి.",
  farTitle: "మీరు ఎంత దూరంలో వేచి ఉంటారు?", here: "ఇక్కడే", minAway: "{n} నిమి", goIn: "సుమారు {n} నిమిషాల్లో తిరిగి బయలుదేరండి", goNow: "తిరిగి బయలుదేరే సమయం అయింది.",
  ask: "నా టోకెన్ గురించి అడగండి", askHint: "తెలుగు, హిందీ లేదా ఇంగ్లీషులో మాట్లాడండి. ఉదాహరణ: \"ఇంకా ఎంత సేపు?\"", listening: "వింటున్నాం… మాట్లాడాక నొక్కండి", thinking: "క్యూ చూస్తున్నాం…",
  sayName: "మాట్లాడి పేరు చెప్పండి", heardName: "{n}. ఇది సరైనదైతే, టోకెన్ తీసుకునే బటన్ నొక్కండి.", nameMicOff: "మైక్ ఆఫ్‌లో ఉంది. దయచేసి పేరు టైప్ చేయండి లేదా సిబ్బందిని అడగండి.",
  readAloud: "చదివి వినిపించండి", askFailed: "వినిపించలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.", micBlocked: "మైక్ ఆఫ్‌లో ఉంది. \"చదివి వినిపించండి\" ఉపయోగించవచ్చు.", askPrivacy: "అర్థం చేసుకోవడానికి మీ రికార్డింగ్ Sarvam AI కి పంపబడుతుంది. మేము దాన్ని ఉంచము.",
  askToken: "మీ టోకెన్ {t}.", askAhead: "మీ ముందు {n} మంది ఉన్నారు. సుమారు {m} నిమిషాలు పడుతుంది.", askNow: "ఇప్పుడు టోకెన్ {t} సేవలో ఉంది.",
  askLater: "సరే. నాకు మరికొంత సమయం కావాలి అనే బటన్ నొక్కండి, తర్వాతి 2 మంది ముందు వెళ్తారు.", askNobodyBehind: "మీ వెనుక ఎవరూ లేరు, కాబట్టి మీ స్థానం వెనక్కి వెళ్ళదు.", askLeave: "క్యూ వదలడానికి కింద ఉన్న బటన్ నొక్కండి.",
};

export const dict: Record<Lang, Dict> = { en, hi, te };

/** "A-08" is said as "A 8". */
export const spokenToken = (label: string) => label.replace(/-0*/, " ");

/** The sentence spoken for a token: "A-08", "Asha" is said as "A 8, Asha". Symbols and emoji in names are skipped. */
export function spoken(lang: Lang, label: string, name = "") {
  const clean = name.replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  const token = spokenToken(label);
  return dict[lang].announce.replace("{t}", () => (/[\p{L}\p{N}]/u.test(clean) ? `${token}, ${clean}` : token));
}
