import type { Lang } from "./types";

/**
 * On-screen words, in the citizen's language with English beside them.
 * Spoken replies live in phrases.ts; these are the labels a person sees.
 * Kannada strings are hand-written for the Bengaluru demo; a native speaker should review them.
 */
export interface UiStrings {
  steps: string[];
  prompt: string;
  sub: string;
  example: string;
  tap: string;
  listening: string;
  thinking: string;
  speaking: string;
  another: string;
  typeInstead: string;
  typePlaceholder: string;
  send: string;
  confirmTitle: string;
  yes: string;
  no: string;
  orSay: string;
  registered: string;
  listenNumber: string;
  mine: string;
  fixedQ: string;
  fixedYes: string;
  fixedNo: string;
  fProblem: string;
  fWhere: string;
  fHowLong: string;
  fGoesTo: string;
  fUrgency: string;
  complaintNumber: string;
  peopleWithYou: string;
  firstHere: string;
  joined: string;
  firstReport: string;
  sentTo: string;
  privacy: string;
  formal: string;
  seeOnMap: string;
  people: string;
  demoData: string;
  addPhoto: string;
  photoHint: string;
  uploading: string;
  photoFailed: string;
  mergeTitle: string;
  mergeSub: string;
  mergeYes: string;
  mergeNo: string;
  lastSaid: string;
  viewTrail: string;
  addedToTrail: string;
  mergeOrSay: string;
  tapToAnswer: string;
  heardNothing: string;
  stopped: string;
  off: string;
  voiceOn: string;
  voiceOff: string;
}

const hi: UiStrings = {
  steps: ["बोलें", "जाँच", "दर्ज", "विभाग", "ठीक"],
  prompt: "बोलिए, क्या परेशानी है?",
  sub: "अपनी भाषा में बोलिए। कोई फ़ॉर्म नहीं, कुछ लिखना नहीं।",
  example: "जैसे: “Koramangala 4th Cross में तीन दिन से पानी नहीं आ रहा”",
  tap: "दबाइए और बोलिए",
  listening: "सुन रही हूँ… रोकने के लिए दबाइए",
  thinking: "समझ रही हूँ…",
  speaking: "आवाज़ बोल रही है…",
  another: "दूसरी समस्या बताने के लिए दबाइए",
  typeInstead: "बोल नहीं सकते? लिखिए",
  typePlaceholder: "यहाँ लिखिए…",
  send: "भेजें",
  confirmTitle: "क्या यह सही है?",
  yes: "हाँ, सही है",
  no: "नहीं, बदलो",
  orSay: "या बोलिए: “हाँ” या “नहीं, 6th Cross”",
  registered: "शिकायत दर्ज हो गई",
  listenNumber: "नंबर सुनें",
  mine: "मेरी शिकायतें",
  fixedQ: "अधिकारी ने कहा काम हो गया। क्या सच में हुआ?",
  fixedYes: "हाँ, हो गया",
  fixedNo: "काम नहीं हुआ",
  fProblem: "समस्या",
  fWhere: "कहाँ",
  fHowLong: "कब से",
  fGoesTo: "विभाग",
  fUrgency: "ज़रूरी",
  complaintNumber: "शिकायत नंबर",
  peopleWithYou: "लोग, आपको मिलाकर",
  firstHere: "पहली शिकायत यहाँ",
  joined: "आपकी आवाज़ {n} पड़ोसियों के साथ जुड़ गई।",
  firstReport: "यहाँ यह समस्या बताने वाले आप पहले हैं।",
  sentTo: "भेजी गई:",
  privacy: "आपका नाम और नंबर अधिकारियों या किसी को नहीं दिखाया जाता।",
  formal: "औपचारिक शिकायत, CPGRAMS के लिए तैयार",
  seeOnMap: "नक्शे पर देखें",
  people: "लोग",
  demoData: "डेमो डेटा",
  addPhoto: "फ़ोटो जोड़ें",
  photoHint: "फ़ोटो हो तो जोड़ दीजिए। ज़रूरी नहीं है।",
  uploading: "फ़ोटो भेज रहे हैं…",
  photoFailed: "फ़ोटो नहीं भेज पाए। फिर कोशिश कीजिए।",
  mergeTitle: "यह समस्या पहले से दर्ज है",
  mergeSub: "{n} लोग पहले ही बता चुके हैं। अपनी शिकायत इसी में जोड़ दें?",
  mergeYes: "हाँ, इसी में जोड़ो",
  mergeNo: "नहीं, यह अलग है",
  lastSaid: "आख़िरी बार किसी ने कहा",
  viewTrail: "पूरा ब्योरा देखें",
  addedToTrail: "आपकी फ़ोटो और आवाज़ इस शिकायत में सबसे ऊपर जोड़ दी गई।",
  mergeOrSay: "या बोलिए: “हाँ” या “नहीं”",
  tapToAnswer: "जवाब देने के लिए माइक दबाइए",
  heardNothing: "कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।",
  stopped: "रोक दिया। जब चाहें माइक दबाइए।",
  off: "बंद करें",
  voiceOn: "आवाज़ चालू",
  voiceOff: "आवाज़ बंद",
};

const mr: UiStrings = {
  ...hi,
  steps: ["बोला", "तपासणी", "नोंद", "विभाग", "पूर्ण"],
  prompt: "बोला, काय अडचण आहे?",
  sub: "तुमच्या भाषेत बोला. फॉर्म नाही, लिहायचं नाही.",
  tap: "दाबा आणि बोला",
  listening: "ऐकते आहे… थांबवण्यासाठी दाबा",
  thinking: "समजून घेते आहे…",
  typeInstead: "बोलू शकत नाही? लिहा",
  confirmTitle: "हे बरोबर आहे का?",
  yes: "हो, बरोबर",
  no: "नाही, बदला",
  registered: "तक्रार नोंदवली",
  mine: "माझ्या तक्रारी",
  fixedYes: "हो, झालं",
  fixedNo: "काम झालं नाही",
  fProblem: "समस्या",
  fWhere: "कुठे",
  fHowLong: "कधीपासून",
  fGoesTo: "विभाग",
  fUrgency: "तातडी",
  complaintNumber: "तक्रार क्रमांक",
  peopleWithYou: "लोक, तुमच्यासह",
  firstHere: "इथली पहिली तक्रार",
  joined: "तुमचा आवाज {n} शेजाऱ्यांसोबत जोडला गेला.",
  firstReport: "इथे ही समस्या सांगणारे तुम्ही पहिले आहात.",
  sentTo: "पाठवली:",
  privacy: "तुमचं नाव आणि नंबर अधिकाऱ्यांना किंवा कोणालाही दिसत नाही.",
  formal: "औपचारिक तक्रार, CPGRAMS साठी तयार",
  seeOnMap: "नकाशावर पहा",
  people: "लोक",
  addPhoto: "फोटो जोडा",
  photoHint: "फोटो असेल तर जोडा. गरजेचं नाही.",
  uploading: "फोटो पाठवत आहोत…",
  photoFailed: "फोटो पाठवता आला नाही. पुन्हा प्रयत्न करा.",
  mergeTitle: "ही समस्या आधीच नोंदवली आहे",
  mergeSub: "{n} लोकांनी आधीच सांगितली आहे. तुमची तक्रार यातच जोडायची?",
  mergeYes: "हो, यातच जोडा",
  mergeNo: "नाही, ही वेगळी आहे",
  lastSaid: "शेवटी कोणी सांगितलं",
  viewTrail: "पूर्ण तपशील पहा",
  addedToTrail: "तुमचे फोटो आणि आवाज या तक्रारीत सर्वात वर जोडले.",
  mergeOrSay: "किंवा बोला: “हो” किंवा “नाही”",
  tapToAnswer: "उत्तर देण्यासाठी माइक दाबा",
  heardNothing: "काही ऐकू आलं नाही. माइक दाबून पुन्हा बोला.",
  stopped: "थांबवलं. हवं तेव्हा माइक दाबा.",
  off: "बंद करा",
  voiceOn: "आवाज चालू",
  voiceOff: "आवाज बंद",
};

const kn: UiStrings = {
  ...hi,
  steps: ["ಹೇಳಿ", "ಪರಿಶೀಲನೆ", "ದಾಖಲು", "ಇಲಾಖೆ", "ಸರಿಯಾಯಿತು"],
  prompt: "ಹೇಳಿ, ಏನು ಸಮಸ್ಯೆ?",
  sub: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಹೇಳಿ. ಫಾರ್ಮ್ ಇಲ್ಲ, ಬರೆಯಬೇಕಿಲ್ಲ.",
  example: "ಉದಾ: “ಕೋರಮಂಗಲ 4ನೇ ಕ್ರಾಸ್‌ನಲ್ಲಿ ಮೂರು ದಿನದಿಂದ ನೀರು ಬರ್ತಿಲ್ಲ”",
  tap: "ಒತ್ತಿ ಮಾತನಾಡಿ",
  listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ… ನಿಲ್ಲಿಸಲು ಒತ್ತಿ",
  thinking: "ಅರ್ಥ ಮಾಡಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…",
  speaking: "ಆವಾಜ್ ಮಾತನಾಡುತ್ತಿದೆ…",
  another: "ಇನ್ನೊಂದು ಸಮಸ್ಯೆ ಹೇಳಲು ಒತ್ತಿ",
  typeInstead: "ಮಾತನಾಡಲು ಆಗದಿದ್ದರೆ ಬರೆಯಿರಿ",
  typePlaceholder: "ಇಲ್ಲಿ ಬರೆಯಿರಿ…",
  send: "ಕಳುಹಿಸಿ",
  confirmTitle: "ಇದು ಸರಿಯೇ?",
  yes: "ಹೌದು, ಸರಿ",
  no: "ಇಲ್ಲ, ಬದಲಿಸಿ",
  orSay: "ಅಥವಾ ಹೇಳಿ: “ಹೌದು” ಅಥವಾ “ಇಲ್ಲ, 6th Cross”",
  registered: "ದೂರು ದಾಖಲಾಗಿದೆ",
  listenNumber: "ಸಂಖ್ಯೆ ಕೇಳಿ",
  mine: "ನನ್ನ ದೂರುಗಳು",
  fixedQ: "ಕೆಲಸ ಆಗಿದೆ ಎಂದು ಅಧಿಕಾರಿ ಹೇಳಿದ್ದಾರೆ. ನಿಜವಾಗಿಯೂ ಆಗಿದೆಯೇ?",
  fixedYes: "ಹೌದು, ಆಗಿದೆ",
  fixedNo: "ಕೆಲಸ ಆಗಿಲ್ಲ",
  fProblem: "ಸಮಸ್ಯೆ",
  fWhere: "ಎಲ್ಲಿ",
  fHowLong: "ಎಷ್ಟು ದಿನದಿಂದ",
  fGoesTo: "ಇಲಾಖೆ",
  fUrgency: "ತುರ್ತು",
  complaintNumber: "ದೂರು ಸಂಖ್ಯೆ",
  peopleWithYou: "ಜನ, ನಿಮ್ಮನ್ನೂ ಸೇರಿ",
  firstHere: "ಇಲ್ಲಿ ಮೊದಲ ದೂರು",
  joined: "ನಿಮ್ಮ ಧ್ವನಿ {n} ನೆರೆಹೊರೆಯವರ ಜೊತೆ ಸೇರಿತು.",
  firstReport: "ಇಲ್ಲಿ ಈ ಸಮಸ್ಯೆ ಹೇಳಿದವರಲ್ಲಿ ನೀವೇ ಮೊದಲು.",
  sentTo: "ಕಳುಹಿಸಲಾಗಿದೆ:",
  privacy: "ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆ ಅಧಿಕಾರಿಗಳಿಗೆ ಅಥವಾ ಯಾರಿಗೂ ಕಾಣುವುದಿಲ್ಲ.",
  formal: "ಔಪಚಾರಿಕ ದೂರು, CPGRAMS ಗೆ ಸಿದ್ಧ",
  seeOnMap: "ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ",
  people: "ಜನ",
  demoData: "ಡೆಮೊ ಡೇಟಾ",
  addPhoto: "ಫೋಟೋ ಸೇರಿಸಿ",
  photoHint: "ಫೋಟೋ ಇದ್ದರೆ ಸೇರಿಸಿ. ಕಡ್ಡಾಯವಲ್ಲ.",
  uploading: "ಫೋಟೋ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…",
  photoFailed: "ಫೋಟೋ ಕಳುಹಿಸಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  mergeTitle: "ಈ ಸಮಸ್ಯೆ ಈಗಾಗಲೇ ದಾಖಲಾಗಿದೆ",
  mergeSub: "{n} ಜನ ಈಗಾಗಲೇ ಹೇಳಿದ್ದಾರೆ. ನಿಮ್ಮ ದೂರನ್ನು ಇದಕ್ಕೇ ಸೇರಿಸಬೇಕೆ?",
  mergeYes: "ಹೌದು, ಇದಕ್ಕೇ ಸೇರಿಸಿ",
  mergeNo: "ಇಲ್ಲ, ಇದು ಬೇರೆ",
  lastSaid: "ಕೊನೆಯದಾಗಿ ಯಾರೋ ಹೇಳಿದ್ದು",
  viewTrail: "ಪೂರ್ಣ ವಿವರ ನೋಡಿ",
  addedToTrail: "ನಿಮ್ಮ ಫೋಟೋ ಮತ್ತು ಧ್ವನಿ ಈ ದೂರಿನಲ್ಲಿ ಮೇಲೆ ಸೇರಿಸಲಾಗಿದೆ.",
  mergeOrSay: "ಅಥವಾ ಹೇಳಿ: “ಹೌದು” ಅಥವಾ “ಇಲ್ಲ”",
  tapToAnswer: "ಉತ್ತರಿಸಲು ಮೈಕ್ ಒತ್ತಿ",
  heardNothing: "ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಮತ್ತೆ ಹೇಳಿ.",
  stopped: "ನಿಲ್ಲಿಸಲಾಗಿದೆ. ಬೇಕಾದಾಗ ಮೈಕ್ ಒತ್ತಿ.",
  off: "ನಿಲ್ಲಿಸಿ",
  voiceOn: "ಧ್ವನಿ ಆನ್",
  voiceOff: "ಧ್ವನಿ ಆಫ್",
};

export const en: UiStrings = {
  steps: ["Speak", "Check", "Registered", "Department", "Fixed"],
  prompt: "Tell us, what's the problem?",
  sub: "Speak in your own language. No forms, no typing.",
  example: "For example: “No water on 4th Cross, Koramangala for three days”",
  tap: "Tap and speak",
  listening: "Listening… tap to stop",
  thinking: "Understanding…",
  speaking: "Awaaz is speaking…",
  another: "Tap to report another problem",
  typeInstead: "Can't speak right now? Type instead",
  typePlaceholder: "Type here…",
  send: "Send",
  confirmTitle: "Is this right?",
  yes: "Yes, that's right",
  no: "No, change it",
  orSay: "Or just say “yes” or “no, 6th Cross”",
  registered: "Complaint registered",
  listenNumber: "Hear the number",
  mine: "My complaints",
  fixedQ: "The officer says it's done. Is it really fixed?",
  fixedYes: "Yes, it's fixed",
  fixedNo: "Not fixed",
  fProblem: "Problem",
  fWhere: "Where",
  fHowLong: "How long",
  fGoesTo: "Goes to",
  fUrgency: "Urgency",
  complaintNumber: "Complaint number",
  peopleWithYou: "people, including you",
  firstHere: "first report here",
  joined: "Your voice joined {n} neighbours who reported the same problem.",
  firstReport: "You are the first to report this problem here.",
  sentTo: "Sent to",
  privacy: "Your name and number are never shown to officials or the public.",
  formal: "Formal complaint, ready for CPGRAMS",
  seeOnMap: "See it on the map",
  people: "people",
  demoData: "Demo data",
  addPhoto: "Add photo",
  photoHint: "Add a photo if you have one. Not required.",
  uploading: "Sending photo…",
  photoFailed: "Couldn't send the photo. Please try again.",
  mergeTitle: "This problem is already reported",
  mergeSub: "{n} people have already reported it. Add your complaint to it?",
  mergeYes: "Yes, add mine to it",
  mergeNo: "No, it's different",
  lastSaid: "Latest report said",
  viewTrail: "See the full trail",
  addedToTrail: "Your photos and voice are now at the top of this complaint's trail.",
  mergeOrSay: "Or just say “yes” or “no”",
  tapToAnswer: "Tap the mic to answer",
  heardNothing: "I didn't hear anything. Tap the mic and speak again.",
  stopped: "Stopped. Tap the mic whenever you're ready.",
  off: "Off",
  voiceOn: "Voice on",
  voiceOff: "Voice off",
};

const SETS: Partial<Record<Lang, UiStrings>> = { hi, mr, kn, en };

export function ui(lang: Lang): UiStrings {
  return SETS[lang] ?? en;
}

/** The English line shown under a non-English label, or nothing when the UI is already English. */
export function enFor(lang: Lang, key: keyof UiStrings): string | undefined {
  if (!SETS[lang] || lang === "en") return undefined;
  const v = en[key];
  return typeof v === "string" ? v : undefined;
}
