export const LANGS = { en: "English", hi: "हिन्दी", te: "తెలుగు", ta: "தமிழ்", ml: "മലയാളം" } as const;
export type Lang = keyof typeof LANGS;
export const SPEECH: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN", ml: "ml-IN" };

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
  ask: "Ask about my token", askHint: "Speak in English, Hindi, Telugu, Tamil or Malayalam. Try \"How long do I have to wait?\"", listening: "Listening… tap when done", thinking: "Checking the queue…",
  sayName: "Say my name", heardName: "{n}. If this is right, tap Get my token.", nameMicOff: "The microphone is off. Please type your name or ask the staff.",
  readAloud: "Read it to me", askFailed: "We could not hear that. Please try again.", micBlocked: "The microphone is off. You can still use \"Read it to me\".", askPrivacy: "Your recording is sent to Sarvam AI to understand it. We do not keep it.",
  askToken: "Your token is {t}.", askAhead: "{n} people are ahead of you. The wait is about {m} minutes.", askNow: "Token {t} is being served now.",
  askLater: "Yes. Tap the button, I need more time, and the next 2 people will go first.", askNobodyBehind: "Nobody is behind you, so your place cannot move back.", askLeave: "To leave the queue, tap the leave button at the bottom.",
  errAgain: "Something went wrong. Please try again.", errBusy: "It is very busy right now. Please try again in a few minutes or ask the staff.", errAsks: "You have used all the voice questions for this token. This page still updates by itself.",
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
  ask: "मेरे टोकन के बारे में पूछें", askHint: "हिन्दी, अंग्रेज़ी, तेलुगु, तमिल या मलयालम में बोलें। जैसे \"कितनी देर लगेगी?\"", listening: "सुन रहे हैं… बोलने के बाद दबाएँ", thinking: "कतार देख रहे हैं…",
  sayName: "बोलकर नाम बताएँ", heardName: "{n}। अगर यह सही है, तो टोकन लेने वाला बटन दबाएँ।", nameMicOff: "माइक बंद है। कृपया नाम लिखें या स्टाफ़ से पूछें।",
  readAloud: "पढ़कर सुनाएँ", askFailed: "आवाज़ समझ नहीं आई। कृपया फिर कोशिश करें।", micBlocked: "माइक बंद है। आप \"पढ़कर सुनाएँ\" का उपयोग कर सकते हैं।", askPrivacy: "समझने के लिए आपकी आवाज़ Sarvam AI को भेजी जाती है। हम उसे नहीं रखते।",
  askToken: "आपका टोकन {t} है।", askAhead: "आपसे आगे {n} लोग हैं। लगभग {m} मिनट लगेंगे।", askNow: "अभी टोकन {t} की सेवा हो रही है।",
  askLater: "हाँ। थोड़ा और समय चाहिए वाला बटन दबाएँ, अगले 2 लोग पहले जाएँगे।", askNobodyBehind: "आपके पीछे कोई नहीं है, इसलिए जगह पीछे नहीं हो सकती।", askLeave: "कतार छोड़ने के लिए नीचे वाला बटन दबाएँ।",
  errAgain: "कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।", errBusy: "अभी बहुत भीड़ है। कृपया कुछ मिनट बाद फिर कोशिश करें या स्टाफ़ से पूछें।", errAsks: "इस टोकन के सभी सवाल पूरे हो गए हैं। यह पेज अपने आप अपडेट होता रहेगा।",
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
  ask: "నా టోకెన్ గురించి అడగండి", askHint: "తెలుగు, హిందీ, ఇంగ్లీషు, తమిళం లేదా మలయాళంలో మాట్లాడండి. ఉదాహరణ: \"ఇంకా ఎంత సేపు?\"", listening: "వింటున్నాం… మాట్లాడాక నొక్కండి", thinking: "క్యూ చూస్తున్నాం…",
  sayName: "మాట్లాడి పేరు చెప్పండి", heardName: "{n}. ఇది సరైనదైతే, టోకెన్ తీసుకునే బటన్ నొక్కండి.", nameMicOff: "మైక్ ఆఫ్‌లో ఉంది. దయచేసి పేరు టైప్ చేయండి లేదా సిబ్బందిని అడగండి.",
  readAloud: "చదివి వినిపించండి", askFailed: "వినిపించలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.", micBlocked: "మైక్ ఆఫ్‌లో ఉంది. \"చదివి వినిపించండి\" ఉపయోగించవచ్చు.", askPrivacy: "అర్థం చేసుకోవడానికి మీ రికార్డింగ్ Sarvam AI కి పంపబడుతుంది. మేము దాన్ని ఉంచము.",
  askToken: "మీ టోకెన్ {t}.", askAhead: "మీ ముందు {n} మంది ఉన్నారు. సుమారు {m} నిమిషాలు పడుతుంది.", askNow: "ఇప్పుడు టోకెన్ {t} సేవలో ఉంది.",
  askLater: "సరే. నాకు మరికొంత సమయం కావాలి అనే బటన్ నొక్కండి, తర్వాతి 2 మంది ముందు వెళ్తారు.", askNobodyBehind: "మీ వెనుక ఎవరూ లేరు, కాబట్టి మీ స్థానం వెనక్కి వెళ్ళదు.", askLeave: "క్యూ వదలడానికి కింద ఉన్న బటన్ నొక్కండి.",
  errAgain: "ఏదో పొరపాటు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.", errBusy: "ఇప్పుడు చాలా రద్దీగా ఉంది. కొన్ని నిమిషాల తర్వాత ప్రయత్నించండి లేదా సిబ్బందిని అడగండి.", errAsks: "ఈ టోకెన్‌కు ప్రశ్నలన్నీ అయిపోయాయి. ఈ పేజీ దానంతట అదే అప్‌డేట్ అవుతూ ఉంటుంది.",
};

const ta: Dict = {
  joinTitle: "வரிசையில் சேருங்கள்", nickname: "பெயர் அல்லது புனைப்பெயர்", nicknameHint: "உங்கள் முறை வரும்போது இந்தப் பெயர் அழைக்கப்படும். ஃபோன் எண்ணோ லாகினோ தேவையில்லை.",
  getToken: "என் டோக்கனைப் பெறு", haveToken: "உங்களிடம் இங்கே ஏற்கனவே டோக்கன் உள்ளது", openToken: "என் டோக்கனைத் திற", newToken: "இன்னொரு டோக்கன் பெறு",
  waitingNow: "இப்போது காத்திருப்பவர்கள்", you: "நீங்கள்", yourToken: "உங்கள் டோக்கன்", peopleAhead: "பேர் உங்களுக்கு முன்னால்", aboutMin: "சுமார் {n} நிமிடம்",
  estimateNote: "இது ஒரு மதிப்பீடு மட்டுமே, உறுதி அல்ல. அவசரமானவர்களை முதலில் அழைக்கலாம்.",
  nowServing: "இப்போது சேவையில்", next: "அடுத்து", nobody: "—",
  alertAt: "உங்களுக்கு முன்னால் 3 பேர் இருக்கும்போது தெரிவிப்போம்", alertOn: "அறிவிப்புகள் இயக்கத்தில் உள்ளன", turnOnAlerts: "அறிவிப்புகளை இயக்கு",
  alertBlocked: "இந்த பிரவுசரில் அறிவிப்புகள் முடக்கப்பட்டுள்ளன. இந்தப் பக்கத்தைத் திறந்தே வையுங்கள், இங்கேயே தெரிவிப்போம்.",
  almostThere: "உங்கள் முறை நெருங்கிவிட்டது. கவுண்டர் அருகே வாருங்கள்.", youAreNext: "அடுத்தது உங்கள் முறை",
  yourTurn: "உங்கள் முறை வந்துவிட்டது! கவுண்டருக்குச் செல்லுங்கள்.", served: "முடிந்தது. நன்றி!",
  skipped: "உங்களை அழைத்தபோது நீங்கள் வரவில்லை. ஊழியர்களிடம் பேசுங்கள், அவர்கள் உங்களை மீண்டும் அழைக்க முடியும்.",
  left: "நீங்கள் வரிசையிலிருந்து வெளியேறிவிட்டீர்கள்.", leave: "வரிசையிலிருந்து வெளியேறு", leaveConfirm: "வரிசையிலிருந்து வெளியேறவா? உங்கள் இடம் போய்விடும்.",
  reconnecting: "மீண்டும் இணைக்கிறது… உங்கள் இடம் பாதுகாப்பாக உள்ளது.", keepLink: "உங்கள் இடம் இந்த ஃபோனில் சேமிக்கப்பட்டுள்ளது. இந்தப் பக்கத்தை மூடிவிட்டு மீண்டும் திறக்கலாம்.",
  notFound: "இந்தப் பக்கம் கிடைக்கவில்லை. QR குறியீட்டை மீண்டும் ஸ்கேன் செய்யுங்கள்.",
  scanToJoin: "வரிசையில் சேர ஸ்கேன் செய்யுங்கள்", noPhone: "ஃபோன் இல்லையா? ஊழியர்களிடம் டோக்கன் கேளுங்கள்.", startSound: "குரலை இயக்கு",
  soundOn: "குரல் இயக்கத்தில் உள்ளது", announce: "டோக்கன் {t}, தயவுசெய்து கவுண்டருக்கு வாருங்கள்.", language: "மொழி", loading: "ஏற்றுகிறது…",
  later: "எனக்கு இன்னும் நேரம் வேண்டும்", laterHint: "அடுத்த 2 பேர் உங்களுக்கு முன் செல்வார்கள். நீங்கள் வரிசையிலேயே இருப்பீர்கள்.", laterConfirm: "அடுத்த 2 பேரை உங்களுக்கு முன் செல்ல விடலாமா?",
  paused: "சுமார் {n} நிமிடம் நிறுத்தப்பட்டுள்ளது", break: "சிறிய இடைவேளை", emergency: "ஊழியர்கள் ஓர் அவசர நிலையைக் கவனிக்கிறார்கள்", technical: "தொழில்நுட்பக் கோளாறு",
  closed: "இப்போது புதிய டோக்கன்கள் வழங்கப்படவில்லை. ஊழியர்களிடம் கேளுங்கள்.",
  farTitle: "எவ்வளவு தூரத்தில் காத்திருப்பீர்கள்?", here: "இங்கேயே", minAway: "{n} நிமி", goIn: "சுமார் {n} நிமிடத்தில் திரும்பக் கிளம்புங்கள்", goNow: "திரும்பக் கிளம்பும் நேரம் வந்துவிட்டது.",
  ask: "என் டோக்கனைப் பற்றிக் கேள்", askHint: "தமிழ், ஆங்கிலம், இந்தி, தெலுங்கு அல்லது மலையாளத்தில் பேசுங்கள். உதாரணம்: \"இன்னும் எவ்வளவு நேரம் ஆகும்?\"", listening: "கேட்கிறோம்… பேசி முடித்ததும் தட்டுங்கள்", thinking: "வரிசையைப் பார்க்கிறோம்…",
  sayName: "பெயரைச் சொல்லுங்கள்", heardName: "{n}. இது சரி என்றால், டோக்கன் பெறும் பட்டனைத் தட்டுங்கள்.", nameMicOff: "மைக் முடக்கப்பட்டுள்ளது. பெயரை டைப் செய்யுங்கள் அல்லது ஊழியர்களிடம் கேளுங்கள்.",
  readAloud: "படித்துக் காட்டு", askFailed: "சரியாகக் கேட்கவில்லை. மீண்டும் முயற்சி செய்யுங்கள்.", micBlocked: "மைக் முடக்கப்பட்டுள்ளது. \"படித்துக் காட்டு\" பட்டனைப் பயன்படுத்தலாம்.", askPrivacy: "புரிந்துகொள்ள உங்கள் குரல் பதிவு Sarvam AI-க்கு அனுப்பப்படுகிறது. நாங்கள் அதை வைத்திருப்பதில்லை.",
  askToken: "உங்கள் டோக்கன் {t}.", askAhead: "உங்களுக்கு முன்னால் {n} பேர் இருக்கிறார்கள். சுமார் {m} நிமிடம் ஆகும்.", askNow: "இப்போது டோக்கன் {t} சேவையில் உள்ளது.",
  askLater: "சரி. எனக்கு இன்னும் நேரம் வேண்டும் என்ற பட்டனைத் தட்டுங்கள், அடுத்த 2 பேர் முதலில் செல்வார்கள்.", askNobodyBehind: "உங்களுக்குப் பின்னால் யாரும் இல்லை, அதனால் உங்கள் இடத்தைப் பின்னால் மாற்ற முடியாது.", askLeave: "வரிசையிலிருந்து வெளியேற, கீழே உள்ள பட்டனைத் தட்டுங்கள்.",
  errAgain: "ஏதோ தவறு நடந்துவிட்டது. மீண்டும் முயற்சி செய்யுங்கள்.", errBusy: "இப்போது கூட்டம் அதிகமாக உள்ளது. சில நிமிடங்களில் மீண்டும் முயற்சி செய்யுங்கள் அல்லது ஊழியர்களிடம் கேளுங்கள்.", errAsks: "இந்த டோக்கனுக்கான கேள்விகள் முடிந்துவிட்டன. இந்தப் பக்கம் தானாகவே புதுப்பிக்கப்படும்.",
};

const ml: Dict = {
  joinTitle: "ക്യൂവിൽ ചേരുക", nickname: "പേര് അല്ലെങ്കിൽ വിളിപ്പേര്", nicknameHint: "നിങ്ങളുടെ ഊഴമാകുമ്പോൾ ഈ പേര് വിളിക്കും. ഫോൺ നമ്പറോ ലോഗിനോ വേണ്ട.",
  getToken: "എന്റെ ടോക്കൺ എടുക്കുക", haveToken: "നിങ്ങൾക്ക് ഇവിടെ ഇപ്പോൾത്തന്നെ ടോക്കൺ ഉണ്ട്", openToken: "എന്റെ ടോക്കൺ തുറക്കുക", newToken: "മറ്റൊരു ടോക്കൺ എടുക്കുക",
  waitingNow: "ഇപ്പോൾ കാത്തിരിക്കുന്നവർ", you: "നിങ്ങൾ", yourToken: "നിങ്ങളുടെ ടോക്കൺ", peopleAhead: "പേർ നിങ്ങൾക്ക് മുന്നിൽ", aboutMin: "ഏകദേശം {n} മിനിറ്റ്",
  estimateNote: "ഇത് ഏകദേശ കണക്ക് മാത്രമാണ്, ഉറപ്പല്ല. അടിയന്തര കേസുകൾ ആദ്യം വിളിച്ചേക്കാം.",
  nowServing: "ഇപ്പോൾ സേവനത്തിൽ", next: "അടുത്തത്", nobody: "—",
  alertAt: "നിങ്ങൾക്ക് മുന്നിൽ 3 പേരുള്ളപ്പോൾ അറിയിക്കാം", alertOn: "അറിയിപ്പുകൾ ഓണാണ്", turnOnAlerts: "അറിയിപ്പുകൾ ഓണാക്കുക",
  alertBlocked: "ഈ ബ്രൗസറിൽ അറിയിപ്പുകൾ ഓഫാണ്. ഈ പേജ് തുറന്നുവെക്കുക, ഇവിടെത്തന്നെ അറിയിക്കാം.",
  almostThere: "നിങ്ങളുടെ ഊഴം അടുത്തു. ദയവായി കൗണ്ടറിന് അടുത്തേക്ക് വരൂ.", youAreNext: "അടുത്തത് നിങ്ങളുടെ ഊഴമാണ്",
  yourTurn: "നിങ്ങളുടെ ഊഴമായി! ദയവായി കൗണ്ടറിലേക്ക് പോകൂ.", served: "കഴിഞ്ഞു. നന്ദി!",
  skipped: "വിളിച്ചപ്പോൾ നിങ്ങൾ എത്തിയില്ല. ദയവായി ജീവനക്കാരോട് സംസാരിക്കൂ, അവർക്ക് നിങ്ങളെ വീണ്ടും വിളിക്കാനാകും.",
  left: "നിങ്ങൾ ക്യൂവിൽ നിന്ന് പുറത്തുപോയി.", leave: "ക്യൂവിൽ നിന്ന് പുറത്തുപോകുക", leaveConfirm: "ക്യൂവിൽ നിന്ന് പുറത്തുപോകണോ? നിങ്ങളുടെ സ്ഥാനം നഷ്ടപ്പെടും.",
  reconnecting: "വീണ്ടും കണക്റ്റ് ചെയ്യുന്നു… നിങ്ങളുടെ സ്ഥാനം സുരക്ഷിതമാണ്.", keepLink: "നിങ്ങളുടെ സ്ഥാനം ഈ ഫോണിൽ സേവ് ചെയ്തിട്ടുണ്ട്. ഈ പേജ് അടച്ച് വീണ്ടും തുറക്കാം.",
  notFound: "ഈ പേജ് കണ്ടെത്താനായില്ല. ദയവായി QR കോഡ് വീണ്ടും സ്കാൻ ചെയ്യൂ.",
  scanToJoin: "ക്യൂവിൽ ചേരാൻ സ്കാൻ ചെയ്യൂ", noPhone: "ഫോൺ ഇല്ലേ? ജീവനക്കാരോട് ടോക്കൺ ചോദിക്കൂ.", startSound: "ശബ്ദം ഓണാക്കുക",
  soundOn: "ശബ്ദം ഓണാണ്", announce: "ടോക്കൺ {t}, ദയവായി കൗണ്ടറിലേക്ക് വരൂ.", language: "ഭാഷ", loading: "ലോഡ് ചെയ്യുന്നു…",
  later: "എനിക്ക് കുറച്ചുകൂടി സമയം വേണം", laterHint: "അടുത്ത 2 പേർ നിങ്ങൾക്ക് മുമ്പേ പോകും. നിങ്ങൾ ക്യൂവിൽത്തന്നെ ഉണ്ടാകും.", laterConfirm: "അടുത്ത 2 പേരെ നിങ്ങൾക്ക് മുമ്പേ പോകാൻ അനുവദിക്കണോ?",
  paused: "ഏകദേശം {n} മിനിറ്റ് നിർത്തിവെച്ചിരിക്കുന്നു", break: "ചെറിയ ഇടവേള", emergency: "ജീവനക്കാർ ഒരു അടിയന്തര സാഹചര്യം കൈകാര്യം ചെയ്യുകയാണ്", technical: "സാങ്കേതിക തകരാർ",
  closed: "ഇപ്പോൾ പുതിയ ടോക്കണുകൾ നൽകുന്നില്ല. ദയവായി ജീവനക്കാരോട് ചോദിക്കൂ.",
  farTitle: "നിങ്ങൾ എത്ര ദൂരെ കാത്തിരിക്കും?", here: "ഇവിടെ", minAway: "{n} മിനി", goIn: "ഏകദേശം {n} മിനിറ്റിനുള്ളിൽ തിരികെ പുറപ്പെടുക", goNow: "തിരികെ പുറപ്പെടാൻ സമയമായി.",
  ask: "എന്റെ ടോക്കണിനെക്കുറിച്ച് ചോദിക്കുക", askHint: "മലയാളം, ഇംഗ്ലീഷ്, ഹിന്ദി, തെലുങ്ക് അല്ലെങ്കിൽ തമിഴിൽ സംസാരിക്കൂ. ഉദാഹരണം: \"ഇനി എത്ര സമയമെടുക്കും?\"", listening: "കേൾക്കുന്നു… പറഞ്ഞു കഴിഞ്ഞാൽ തൊടുക", thinking: "ക്യൂ നോക്കുന്നു…",
  sayName: "പേര് പറയുക", heardName: "{n}. ഇത് ശരിയാണെങ്കിൽ, ടോക്കൺ എടുക്കാനുള്ള ബട്ടൺ തൊടുക.", nameMicOff: "മൈക്ക് ഓഫാണ്. ദയവായി പേര് ടൈപ്പ് ചെയ്യുകയോ ജീവനക്കാരോട് ചോദിക്കുകയോ ചെയ്യൂ.",
  readAloud: "വായിച്ചു കേൾപ്പിക്കുക", askFailed: "വ്യക്തമായി കേട്ടില്ല. ദയവായി വീണ്ടും ശ്രമിക്കൂ.", micBlocked: "മൈക്ക് ഓഫാണ്. \"വായിച്ചു കേൾപ്പിക്കുക\" ഉപയോഗിക്കാം.", askPrivacy: "മനസ്സിലാക്കാനായി നിങ്ങളുടെ റെക്കോർഡിംഗ് Sarvam AI-ലേക്ക് അയയ്ക്കുന്നു. ഞങ്ങൾ അത് സൂക്ഷിക്കുന്നില്ല.",
  askToken: "നിങ്ങളുടെ ടോക്കൺ {t}.", askAhead: "നിങ്ങൾക്ക് മുന്നിൽ {n} പേരുണ്ട്. ഏകദേശം {m} മിനിറ്റ് എടുക്കും.", askNow: "ഇപ്പോൾ ടോക്കൺ {t} സേവനത്തിലാണ്.",
  askLater: "ശരി. എനിക്ക് കുറച്ചുകൂടി സമയം വേണം എന്ന ബട്ടൺ തൊടുക, അടുത്ത 2 പേർ ആദ്യം പോകും.", askNobodyBehind: "നിങ്ങൾക്ക് പിന്നിൽ ആരുമില്ല, അതിനാൽ നിങ്ങളുടെ സ്ഥാനം പിന്നിലേക്ക് മാറ്റാനാവില്ല.", askLeave: "ക്യൂവിൽ നിന്ന് പുറത്തുപോകാൻ താഴെയുള്ള ബട്ടൺ തൊടുക.",
  errAgain: "എന്തോ പിശക് സംഭവിച്ചു. ദയവായി വീണ്ടും ശ്രമിക്കൂ.", errBusy: "ഇപ്പോൾ നല്ല തിരക്കാണ്. കുറച്ച് മിനിറ്റ് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുകയോ ജീവനക്കാരോട് ചോദിക്കുകയോ ചെയ്യൂ.", errAsks: "ഈ ടോക്കണിനുള്ള ചോദ്യങ്ങൾ കഴിഞ്ഞു. ഈ പേജ് തനിയെ പുതുക്കിക്കൊണ്ടിരിക്കും.",
};

export const dict: Record<Lang, Dict> = { en, hi, te, ta, ml };

/** "A-08" is said as "A 8". */
export const spokenToken = (label: string) => label.replace(/-0*/, " ");

/** The sentence spoken for a token: "A-08", "Asha" is said as "A 8, Asha". Symbols and emoji in names are skipped. */
export function spoken(lang: Lang, label: string, name = "") {
  const clean = name.replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  const token = spokenToken(label);
  return dict[lang].announce.replace("{t}", () => (/[\p{L}\p{N}]/u.test(clean) ? `${token}, ${clean}` : token));
}

/** A known server error, in the visitor's language. */
export function errorText(t: Dict, code = ""): string {
  const known: Record<string, string> = {
    JOIN_CLOSED: t.closed, NOT_FOUND: t.notFound, NOBODY_BEHIND: t.askNobodyBehind, TOO_LONG: t.askFailed,
    TOO_MANY_JOINS: t.errBusy, TOO_MANY_NAMES: t.errBusy, TOO_MANY_ASKS: t.errAsks,
  };
  return known[code] ?? t.errAgain;
}
