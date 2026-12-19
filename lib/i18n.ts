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
};

export const dict: Record<Lang, Dict> = { en, hi, te };

/** The sentence spoken for a token: "A-08", "Asha" is said as "A 8, Asha". Symbols and emoji in names are skipped. */
export function spoken(lang: Lang, label: string, name = "") {
  const [letter, number] = label.split("-");
  const clean = name.replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  const token = `${letter} ${Number(number)}`;
  return dict[lang].announce.replace("{t}", () => (/[\p{L}\p{N}]/u.test(clean) ? `${token}, ${clean}` : token));
}
