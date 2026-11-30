import { mentionsPlace } from "./geo";
import type { Extracted, Lang } from "./types";

/** Say the place only if the person's own words did not already name it. */
const placeNotSaid = (e: Extracted) => !!e.locationText && !mentionsPlace(e.summary, e.locationText);

/** Skip repeating the duration when the person's own words already say it. */
const saysDuration = (e: Extracted) => !e.duration || /(din|divas|day|week|hafte|mahine|month|दिन|दिवस|हफ़्ते|महीने)/i.test(e.summary);

/**
 * What Awaaz says back. Hindi, Marathi and English are written by hand so the app
 * works with no AI key; with a Gemini key the model writes questions and read-backs
 * in any language, and these are the fallback.
 */
type PhraseSet = {
  greeting: string;
  askIssue: string;
  askLocation: string;
  didNotHear: string;
  noisy: string;
  whatIsWrong: string;
  sayYesOrNo: string;
  offTopic: string;
  readback: (e: Extracted) => string;
  merged: (people: number) => string;
  submitted: (code: string) => string;
  askFixed: string;
  thanksFixed: string;
  reopened: string;
  /** The same problem is already open nearby: ask whether to join it. */
  askMerge: (people: number, place: string) => string;
  mergeYesNo: string;
  /** Said after joining, when the person attached photos or their voice was recorded. */
  trailAdded: string;
};

const hi: PhraseSet = {
  greeting: "नमस्ते! अपनी आवाज़ उठाइए। अपनी समस्या बोलिए, मैं सुन रही हूँ।",
  askIssue: "समस्या क्या है? थोड़ा और बताइए।",
  askLocation: "यह किस जगह की बात है? गली या पास की कोई जगह बताइए।",
  didNotHear: "मैं सुन नहीं पाई। कृपया फिर से बोलिए।",
  noisy: "थोड़ा शोर है। फ़ोन पास लाकर दोबारा बोलेंगे?",
  whatIsWrong: "क्या गलत है? सिर्फ़ वो हिस्सा बताइए।",
  sayYesOrNo: "सही है तो 'हाँ' बोलिए, नहीं तो बताइए क्या बदलना है।",
  offTopic: "मैं सिर्फ़ सरकारी सेवाओं की समस्याओं में मदद कर सकती हूँ।",
  readback: (e) =>
    `तो, ${placeNotSaid(e) ? e.locationText + " में " : ""}${e.summary}${saysDuration(e) ? "" : `, ${hiDuration(e.duration)} से`}। क्या यह सही है?`,
  merged: (n) => `इस समस्या को ${n - 1} लोग पहले ही बता चुके हैं। आपकी आवाज़ जोड़ दी गई, अब ${n} लोग।`,
  submitted: (code) => `आपकी शिकायत दर्ज हो गई। नंबर है ${spell(code)}। हम आपको अपडेट देंगे।`,
  askFixed: "अधिकारी ने कहा है कि काम हो गया। क्या सच में काम हो गया?",
  thanksFixed: "धन्यवाद! इसे ठीक हुआ मान लिया गया है।",
  reopened: "माफ़ कीजिए। शिकायत फिर से खोल दी गई है और ऊपर भेज दी गई है।",
  askMerge: (n, place) => `${place ? place + " में " : "यहाँ "}यही समस्या पहले से दर्ज है, ${n} लोगों ने बताई है। क्या आपकी शिकायत उसी में जोड़ दें? हाँ या नहीं बोलिए।`,
  mergeYesNo: "उसी में जोड़ना है तो 'हाँ' बोलिए, अलग समस्या है तो 'नहीं'।",
  trailAdded: "आपकी फ़ोटो और आवाज़ उस शिकायत के ब्योरे में सबसे ऊपर जोड़ दी गई है।",
};

const mr: PhraseSet = {
  ...hi,
  greeting: "नमस्कार! तुमचा आवाज उठवा. तुमची समस्या सांगा, मी ऐकते आहे.",
  askIssue: "समस्या काय आहे? थोडं अजून सांगा.",
  askLocation: "हे कोणत्या ठिकाणी आहे? गल्ली किंवा जवळची खूण सांगा.",
  didNotHear: "मला ऐकू आलं नाही. कृपया पुन्हा बोला.",
  noisy: "थोडा आवाज आहे. फोन जवळ घेऊन पुन्हा बोलाल का?",
  readback: (e) =>
    `तर, ${placeNotSaid(e) ? e.locationText + " इथे " : ""}${e.summary}${saysDuration(e) ? "" : `, ${e.duration}`}. हे बरोबर आहे का?`,
  submitted: (code) => `तुमची तक्रार नोंदवली गेली. क्रमांक ${spell(code)}. आम्ही तुम्हाला कळवू.`,
  askMerge: (n, place) => `${place ? place + " इथे " : "इथे "}हीच समस्या आधीच नोंदवली आहे, ${n} लोकांनी सांगितली आहे. तुमची तक्रार त्यातच जोडू का? हो किंवा नाही बोला.`,
  mergeYesNo: "त्यातच जोडायची असेल तर 'हो' बोला, वेगळी समस्या असेल तर 'नाही'.",
  trailAdded: "तुमचे फोटो आणि आवाज त्या तक्रारीत सर्वात वर जोडले आहेत.",
};

const en: PhraseSet = {
  greeting: "Namaste! Raise your voice. Tell me your problem, I'm listening.",
  askIssue: "What is the problem? Tell me a little more.",
  askLocation: "Where is this? Tell me the lane or a nearby landmark.",
  didNotHear: "I couldn't hear that. Please say it again.",
  noisy: "It's a bit noisy. Could you bring the phone closer and try again?",
  whatIsWrong: "What's wrong? Just tell me that part.",
  sayYesOrNo: "Say 'yes' if it's right, or tell me what to change.",
  offTopic: "I can only help with problems in public services.",
  readback: (e) =>
    `So: ${e.summary}${placeNotSaid(e) ? `, at ${e.locationText}` : ""}${saysDuration(e) ? "" : `, for ${e.duration}`}. Is that right?`,
  merged: (n) => `${n - 1} people already reported this. Your voice is added. Now ${n} people.`,
  submitted: (code) => `Your complaint is registered. Number ${spell(code)}. We'll keep you updated.`,
  askFixed: "The officer says the work is done. Is it really fixed?",
  thanksFixed: "Thank you! It's now marked as verified fixed.",
  reopened: "Sorry about that. The complaint is reopened and escalated.",
  askMerge: (n, place) => `This problem is already reported${place ? ` at ${place}` : " here"} by ${n} people. Shall I add your complaint to it? Say yes or no.`,
  mergeYesNo: "Say 'yes' to add yours to it, or 'no' if it's a different problem.",
  trailAdded: "Your photos and voice are added to the top of that complaint's trail.",
};

const SETS: Partial<Record<Lang, PhraseSet>> = { hi, mr, en };

/** Hand-written replies exist for Hindi, Marathi and English; South Indian languages fall back to English. */
export function phrases(lang: Lang): PhraseSet {
  if (SETS[lang]) return SETS[lang]!;
  return ["ta", "te", "kn", "ml"].includes(lang) ? en : hi;
}

function spell(code: string): string {
  return code.replace(/-/g, " ").split("").join(" ").replace(/\s+/g, " ");
}

function hiDuration(d: string): string {
  return d
    .replace(/(\d+) days?/, "$1 दिन")
    .replace(/(\d+) weeks?/, "$1 हफ़्ते")
    .replace(/(\d+) months?/, "$1 महीने")
    .replace("since today", "आज");
}

// ---------- understanding yes / no ----------

const YES = /^(haan|han|haa|ha|hanji|haanji|ji|ji haan|yes|yeah|yep|sahi|sahi hai|theek|thik|theek hai|bilkul|correct|right|ok|okay|ho|hoy|barobar|houdu|haudu|ಹೌದು|हाँ|हां|हा|जी|सही|ठीक|बरोबर|हो)\b/i;
const NO = /\b(nahi|nahin|nai|no|galat|wrong|nako|illa|ಇಲ್ಲ|नहीं|नही|गलत|नाही)\b/i;

export type Answer = { kind: "yes" } | { kind: "no" } | { kind: "correction"; text: string };

export function classifyAnswer(text: string): Answer {
  const t = text.trim().replace(/[.,!?।]/g, "");
  const words = t.split(/\s+/).filter(Boolean);
  if (YES.test(t) && words.length <= 4 && !NO.test(t)) return { kind: "yes" };
  if (NO.test(t)) {
    const rest = t.replace(NO, "").replace(/^(ji|sir|madam)\b/i, "").trim();
    return rest.split(/\s+/).filter(Boolean).length >= 1 ? { kind: "correction", text: rest } : { kind: "no" };
  }
  return { kind: "correction", text: t };
}
