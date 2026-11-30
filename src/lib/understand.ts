import { CATEGORIES, URGENT_WORDS } from "./categories";
import { findLocality, findStreet, titleCase } from "./geo";
import type { Category, Extracted, Lang } from "./types";
import { apiKey } from "@/lib/keys";

export type Stage = "initial" | "followup" | "correction";

export interface UnderstandInput {
  text: string;
  stage: Stage;
  /** Which field the follow-up question asked for. */
  expecting?: "issue" | "location";
  previous?: Extracted | null;
}

// ---------- small helpers ----------

const NUMBER_WORDS: Record<string, number> = {
  ek: 1, one: 1, do: 2, two: 2, teen: 3, tin: 3, three: 3, char: 4, chaar: 4, four: 4,
  paanch: 5, panch: 5, five: 5, chhe: 6, che: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8,
  nau: 9, nine: 9, das: 10, ten: 10, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
};

const FILLERS = /\b(um+|uh+|hmm+|matlab|actually|basically|you know|like|wo|woh|na)\b/gi;
/** Hindi fillers in Devanagari ("\b" does not work for Indian scripts, so we match on spaces). */
const DEVA_FILLERS = /(^|\s)(क्या बोलते हैं|क्या कहते हैं|क्या बोलते|मतलब|अरे|यार|वो|ना|उम्म?|हम्म?)(?=\s|$|[,.?!।])/g;

const ABUSE = ["chutiya", "madarchod", "bhenchod", "fuck", "bitch", "harami", "kamina"];
const NOT_CIVIC = ["joke", "song", "gaana", "cricket score", "movie", "test test", "hello hello"];

const HINDI_HINTS = /\b(hai|hain|nahi|nahin|mein|se|ka|ki|ke|kya|aur|bhi|ho|raha|rahi|gaya|gayi|din|paani|bijli|sadak|kachra|hamare|hamari|mera|meri)\b/i;
const MARATHI_HINTS = /\b(aahe|nahi|aamchya|madhe|paani|kiti|divas|zala|jhala)\b/i;

export function detectLanguage(text: string): Lang {
  if (/[஀-௿]/.test(text)) return "ta";
  if (/[ঀ-৿]/.test(text)) return "bn";
  if (/[ఀ-౿]/.test(text)) return "te";
  if (/[઀-૿]/.test(text)) return "gu";
  if (/[ಀ-೿]/.test(text)) return "kn";
  if (/[ഀ-ൿ]/.test(text)) return "ml";
  if (/[਀-੿]/.test(text)) return "pa";
  if (/[ऀ-ॿ]/.test(text)) return /(आहे|नाही|आमच्या|पाणी)/.test(text) ? "mr" : "hi";
  if (MARATHI_HINTS.test(text) && /\b(aahe|aamchya|madhe|zala|jhala)\b/i.test(text)) return "mr";
  if (HINDI_HINTS.test(text)) return "hi";
  return "en";
}

export function cleanText(text: string): string {
  return text.replace(FILLERS, " ").replace(DEVA_FILLERS, " ").replace(/\s+/g, " ").replace(/\s+([,.?!])/g, "$1").trim();
}

function toNumber(word: string): number | null {
  if (/^\d+$/.test(word)) return parseInt(word, 10);
  return NUMBER_WORDS[word.toLowerCase()] ?? null;
}

// ---------- field extraction ----------

export function findCategory(text: string): Category {
  const lower = text.toLowerCase();
  let best: Category = "other";
  let bestHits = 0;
  for (const [key, info] of Object.entries(CATEGORIES) as [Category, (typeof CATEGORIES)[Category]][]) {
    const hits = info.keywords.filter((k) => lower.includes(k.toLowerCase())).length;
    if (hits > bestHits) {
      best = key;
      bestHits = hits;
    }
  }
  return best;
}

const PLACE_SUFFIX =
  "nagar|colony|road|marg|chowk|basti|mohalla|peth|gaon|village|society|vihar|puram|ganj|bazar|market|sector|layout|wadi|halli|palya|pete|block|stage|phase|नगर|कॉलोनी|मोहल्ला|गाँव|पेठ";

export function findLocation(text: string): string {
  const parts: string[] = [];

  const lane = text.match(
    /\b(gali|galli|lane|street|गली)\s*(no\.?|number|nambar|नंबर|नंबर)?\s*(\d+|[a-z]+|[ऀ-ॿ]+)/i,
  );
  if (lane) {
    const n = toNumber(lane[3]);
    if (n !== null) parts.push(`Gali ${n}`);
  }

  const numbered = text.match(/\b(ward|sector|block|plot|house|makan)\s*(no\.?|number)?\s*(\d+)/i);
  if (numbered) parts.push(`${capitalise(numbered[1])} ${numbered[3]}`);

  const place = text.match(new RegExp(`(?<![\\p{L}\\p{N}])((?:[\\p{L}]+\\s){0,2}(?:${PLACE_SUFFIX}))(?![\\p{L}])`, "iu"));
  if (place) {
    const words = place[1].trim().split(/\s+/).filter((w) => !/^(mein|me|ke|ki|ka|hamare|hamari|in|on|at|the|our|se|hai|aamchya|madhe|near|a)$/i.test(w));
    // A bare "block" or "road" on its own names nothing; keep only real place names.
    const bare = words.length === 1 && new RegExp(`^(?:${PLACE_SUFFIX})$`, "iu").test(words[0]);
    if (words.length && !bare) parts.push(words.map(capitalise).join(" "));
  }

  // Known places in any script ("कोरमंगला 4th क्रॉस" becomes "4th Cross, Koramangala"),
  // so the same place always matches the complaints already on the map.
  const street = findStreet(text);
  const locality = findLocality(text);
  if (locality) {
    const name = titleCase(locality);
    const others = parts.filter((p) => findLocality(p) !== locality);
    return Array.from(new Set([street, ...others, name].filter(Boolean))).join(", ");
  }
  if (street) parts.unshift(street);

  const near = text.match(/\bnear\s+([\p{L}\s]{3,30}?)(?=[,.]|$)/iu)
    ?? text.match(/([\p{L}]+(?:\s[\p{L}]+)?)\s+ke\s+(?:paas|saamne|samne|peeche)/iu);
  // "mere ghar ke saamne" (in front of my house) is not a place anyone else can find.
  const vague = /^(mere|meri|mera|hamare|hamari|hamara|apne|my|our|the)?\s*(ghar|house|home|dukaan|shop|office|मेरे|घर)?$/i;
  if (near && !vague.test(near[1].trim())) parts.push(`near ${near[1].trim()}`);

  return Array.from(new Set(parts)).join(", ");
}

export function findDuration(text: string): string {
  const lower = text.toLowerCase();
  const m = lower.match(
    /(\d+|ek|do|teen|tin|char|chaar|paanch|panch|chhe|saat|aath|das|one|two|three|four|five|six|seven|ten|एक|दो|तीन|चार|पांच)\s*(din|dino|divas|diwas|days?|hafte|hafton|weeks?|mahine|months?|saal|years?|दिन|दिवस|हफ्ते|महीने)/,
  );
  if (m) {
    const n = toNumber(m[1]) ?? 1;
    const unit = m[2];
    if (/din|divas|diwas|day|दिन|दिवस/.test(unit)) return `${n} day${n > 1 ? "s" : ""}`;
    if (/haft|week|हफ्ते/.test(unit)) return `${n} week${n > 1 ? "s" : ""}`;
    if (/mahin|month|महीने/.test(unit)) return `${n} month${n > 1 ? "s" : ""}`;
    return `${n} year${n > 1 ? "s" : ""}`;
  }
  if (/\bkal se\b|since yesterday|कल से/.test(lower)) return "1 day";
  if (/\bsubah se\b|since morning|aaj se|today/.test(lower)) return "since today";
  return "";
}

function durationDays(duration: string): number {
  const m = duration.match(/(\d+)\s*(day|week|month|year)/);
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  return n * ({ day: 1, week: 7, month: 30, year: 365 } as Record<string, number>)[m[2]];
}

function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function looksOffTopic(text: string): boolean {
  const lower = text.toLowerCase();
  return ABUSE.some((w) => lower.includes(w)) || NOT_CIVIC.some((w) => lower.includes(w));
}

// ---------- rule-based understanding (works without any key) ----------

export function understandWithRules(input: UnderstandInput): Extracted {
  const text = cleanText(input.text);
  const prev = input.previous ?? null;
  // Short answers like "Shivaji Nagar, gali 4" carry no language signal, so keep the
  // conversation's language unless the person clearly switched script or language.
  const detected = detectLanguage(text);
  const switched = /[^\u0000-\u024F\s\d.,?!'"-]/.test(text) || (detected !== "en" && text.split(" ").length >= 4);
  const language = prev && input.stage !== "initial" && !switched ? prev.language : detected;

  let category = findCategory(text);
  let locationText = findLocation(text);
  let duration = findDuration(text);

  // A short answer to "where is this?" is the location itself.
  if (input.stage === "followup" && input.expecting === "location" && !locationText) {
    const words = text.replace(/[.?!]/g, "").split(" ");
    if (words.length >= 1 && words.length <= 10) locationText = words.map(capitalise).join(" ");
  }

  let summary = text.length > 160 ? `${text.slice(0, 157)}...` : text;

  if (prev && input.stage !== "initial") {
    // Keep what we already knew; new answer only fills or replaces fields it mentions.
    if (category === "other") category = prev.category;
    if (!locationText) locationText = prev.locationText;
    if (!duration) duration = prev.duration;
    const addsIssue = input.expecting === "issue" || (input.stage === "correction" && findCategory(text) !== "other");
    summary = addsIssue ? summary : prev.summary;
  }

  const info = CATEGORIES[category];
  let urgency = info.baseUrgency;
  if (URGENT_WORDS.some((w) => text.toLowerCase().includes(w))) urgency += 1;
  if (durationDays(duration) >= 3) urgency += 1;
  urgency = Math.min(5, Math.max(1, urgency));

  const missing: Extracted["missing"] = [];
  if (category === "other" && summary.split(" ").length < 4) missing.push("issue");
  if (!locationText) missing.push("location");

  return {
    summary,
    category,
    locationText,
    duration,
    urgency,
    department: info.department,
    language,
    missing,
    offTopic: looksOffTopic(text),
  };
}

// ---------- Gemini understanding (used when GEMINI_API_KEY is set) ----------

const SYSTEM_PROMPT = `You turn spoken civic complaints from Indian citizens into structured data.
Citizens speak any Indian language and often mix languages (Hinglish, Tanglish). Speech-to-text may contain errors; infer the most likely meaning.
Return ONLY JSON with these keys:
summary: one short sentence of the problem, in the citizen's own language and script
category: one of water, electricity, roads, sanitation, ration, pension, health, other
locationText: the place (lane, locality, landmark) or "" if not said
duration: how long, like "3 days", or ""
urgency: 1-5 (health or safety risk, children, many households, long duration = higher)
language: ISO code of the language they mostly spoke (hi, en, mr, ta, bn, te, gu, kn, ml, pa)
missing: array, in order, of fields still needed from ["issue","location"]
offTopic: true only for abuse, spam, or clearly not a public-service problem
question: if missing is not empty, ONE short warm question (under 15 words) asking for the first missing field, in the citizen's language and mixing style
readback: one sentence repeating location, problem and duration, ending with a short "is this correct?" in the citizen's language`;

export async function understandWithGemini(input: UnderstandInput, apiKey: string, model: string): Promise<Extracted> {
  const userText = [
    `Stage: ${input.stage}`,
    input.expecting ? `We had asked them for: ${input.expecting}` : "",
    input.previous ? `What we understood so far: ${JSON.stringify(input.previous)}` : "",
    input.stage === "correction"
      ? "They are correcting the read-back. Change only the fields they correct; keep the rest."
      : "",
    `Citizen said: """${input.text}"""`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const raw: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  const parsed = JSON.parse(raw.replace(/^```json\s*|```$/g, ""));

  const category: Category = parsed.category in CATEGORIES ? parsed.category : "other";
  const missing = Array.isArray(parsed.missing)
    ? parsed.missing.filter((m: string) => m === "issue" || m === "location")
    : [];
  return {
    summary: String(parsed.summary ?? input.text).slice(0, 200),
    category,
    locationText: String(parsed.locationText ?? ""),
    duration: String(parsed.duration ?? ""),
    urgency: Math.min(5, Math.max(1, Number(parsed.urgency) || CATEGORIES[category].baseUrgency)),
    department: CATEGORIES[category].department,
    language: (parsed.language as Lang) || detectLanguage(input.text),
    missing,
    offTopic: Boolean(parsed.offTopic),
    question: parsed.question ? String(parsed.question) : undefined,
    readback: parsed.readback ? String(parsed.readback) : undefined,
  };
}

export async function understand(input: UnderstandInput): Promise<{ result: Extracted; engine: "gemini" | "rules" }> {
  const key = apiKey("GEMINI_API_KEY");
  if (key) {
    try {
      const result = await understandWithGemini(input, key, process.env.GEMINI_MODEL || "gemini-3.5-flash-lite");
      return { result, engine: "gemini" };
    } catch (err) {
      console.error("[awaaz] Gemini failed, falling back to rules:", err);
    }
  }
  return { result: understandWithRules(input), engine: "rules" };
}
