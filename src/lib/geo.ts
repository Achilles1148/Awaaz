/** Map helpers for Bengaluru: known localities and every BBMP ward get real coordinates. */
import wardCoords from "@/data/bbmp-ward-coords.json";

export const CITY = { name: "Bengaluru", lat: 12.9716, lng: 77.5946 };

const LOCALITIES: Record<string, [number, number]> = {
  koramangala: [12.9352, 77.6245],
  indiranagar: [12.9719, 77.6412],
  jayanagar: [12.925, 77.5938],
  "hsr layout": [12.9116, 77.6474],
  hsr: [12.9116, 77.6474],
  "btm layout": [12.9166, 77.6101],
  whitefield: [12.9698, 77.75],
  marathahalli: [12.9591, 77.6974],
  bellandur: [12.926, 77.6762],
  "silk board": [12.9177, 77.6233],
  malleshwaram: [13.0031, 77.5643],
  rajajinagar: [12.9915, 77.5543],
  yelahanka: [13.1007, 77.5963],
  hebbal: [13.0358, 77.597],
  shivajinagar: [12.9857, 77.6057],
  "shivaji nagar": [12.9857, 77.6057],
  "electronic city": [12.8452, 77.6602],
  banashankari: [12.9255, 77.5468],
  basavanagudi: [12.9406, 77.5738],
  "kr puram": [13.0074, 77.695],
  "k r puram": [13.0074, 77.695],
};

export const KNOWN_LOCALITIES = Object.keys(LOCALITIES);

/** BBMP ward centres (from public ward maps), keyed by the ward name as BBMP writes it. */
const WARDS = wardCoords as unknown as Record<string, [number, number]>;

// ---------- matching place names across scripts ----------
// Speech recognisers write the same place as "Koramangala", "कोरमंगला" or "ಕೋರಮಂಗಲ".
// We compare a rough consonant "skeleton" of each word, which is the same in every script.

const INDIC_CONSONANTS: Record<string, string> = {
  // Devanagari
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j", ञ: "n", ट: "t", ठ: "t", ड: "d", ढ: "d",
  ण: "n", त: "t", थ: "t", द: "d", ध: "d", न: "n", प: "p", फ: "f", ब: "b", भ: "b", म: "m", य: "y", र: "r", ल: "l",
  ळ: "l", व: "v", श: "s", ष: "s", स: "s", ह: "", "ं": "n", "ँ": "n", ज़: "j", फ़: "f", ड़: "r", ढ़: "r", क़: "k",
  // Kannada
  ಕ: "k", ಖ: "k", ಗ: "g", ಘ: "g", ಙ: "n", ಚ: "c", ಛ: "c", ಜ: "j", ಝ: "j", ಞ: "n", ಟ: "t", ಠ: "t", ಡ: "d", ಢ: "d",
  ಣ: "n", ತ: "t", ಥ: "t", ದ: "d", ಧ: "d", ನ: "n", ಪ: "p", ಫ: "f", ಬ: "b", ಭ: "b", ಮ: "m", ಯ: "y", ರ: "r", ಲ: "l",
  ಳ: "l", ವ: "v", ಶ: "s", ಷ: "s", ಸ: "s", ಹ: "", "ಂ": "n",
};

const ORDINAL_WORDS: Record<string, string> = {
  first: "1", second: "2", third: "3", fourth: "4", fifth: "5", sixth: "6", seventh: "7", eighth: "8", ninth: "9", tenth: "10",
  पहला: "1", पहली: "1", दूसरा: "2", दूसरी: "2", तीसरा: "3", तीसरी: "3", चौथा: "4", चौथी: "4", पांचवा: "5", पाँचवीं: "5",
};

/** A spelling-independent key for one word: "Koramangala", "कोरमंगला" and "ಕೋರಮಂಗಲ" all give "krmngl". */
export function skeleton(word: string): string {
  // Kannada attaches "in/at" to the place name (ಬೆಳ್ಳಂದೂರಿನಲ್ಲಿ = "in Bellandur"); drop that ending first.
  const w = word.toLowerCase().normalize("NFC").replace(/(ಿನಲ್ಲಿ|ನಲ್ಲಿ|ದಲ್ಲಿ|ಲ್ಲಿ)$/u, "");
  if (ORDINAL_WORDS[w]) return ORDINAL_WORDS[w];
  const ord = w.match(/^(\d+)(st|nd|rd|th|वां|वीं|ನೇ)?$/);
  if (ord) return ord[1];
  let out = "";
  for (const ch of w) {
    if (ch in INDIC_CONSONANTS) out += INDIC_CONSONANTS[ch];
    else if (/[0-9]/.test(ch)) out += ch;
    else if (/[a-z]/.test(ch)) out += ch;
  }
  out = out
    .replace(/ch/g, "c")
    .replace(/(sh|ph|th|dh|bh|kh|gh|jh)/g, (m) => ({ sh: "s", ph: "f", th: "t", dh: "d", bh: "b", kh: "k", gh: "g", jh: "j" })[m] ?? m)
    .replace(/c/g, "k")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/h/g, "")
    .replace(/[aeiou]/g, "")
    .replace(/(.)\1+/g, "$1");
  return out;
}

const LOCALITY_KEYS = Object.keys(LOCALITIES)
  .map((name) => ({ name, key: name.split(" ").map(skeleton).join(" ") }))
  .sort((a, b) => b.name.length - a.name.length);

function words(text: string): string[] {
  return text.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
}

/** English spelling key for ward names: letters only, last vowel dropped ("Beguru" and "Begur" agree). */
function latinKey(word: string): string {
  return word.toLowerCase().replace(/[^a-z]/g, "");
}
function looseEnd(key: string): string {
  return key.replace(/[aeiou]+$/, "");
}

/** Everyday words that happen to spell a ward name ("agar" means "if" in Hindi). */
const NOT_PLACES = new Set(["agar"]);

const WARD_KEYS = Object.keys(WARDS)
  .map((name) => {
    const ws = name.replace(/\bward\b/i, "").split(/[\s.]+/).filter(Boolean);
    return {
      name,
      latin: ws.map(latinKey).map((k, i, all) => (i === all.length - 1 ? looseEnd(k) : k)),
      sound: ws.map(skeleton),
    };
  })
  .sort((a, b) => b.latin.join("").length - a.latin.join("").length);

/** The known locality or BBMP ward a piece of text mentions, in any script. */
export function findLocality(text: string): string | null {
  const ws = words(text);
  const keys = ws.map(skeleton);
  for (const { name, key } of LOCALITY_KEYS) {
    const parts = key.split(" ");
    for (let i = 0; i + parts.length <= keys.length; i++) {
      if (parts.every((p, j) => p && keys[i + j] === p)) return name;
    }
  }
  // Ward names: exact English spelling (allowing a final vowel), or by sound in Indian scripts for longer names.
  const latin = ws.map(latinKey);
  for (const ward of WARD_KEYS) {
    const n = ward.latin.length;
    for (let i = 0; i + n <= ws.length; i++) {
      const latinHit = ward.latin.every((k, j) => {
        const w = j === n - 1 ? looseEnd(latin[i + j]) : latin[i + j];
        return k.length > 0 && w === k && !NOT_PLACES.has(latin[i + j]);
      });
      const indic = ws.slice(i, i + n).every((w) => /[^\x00-\x7F]/.test(w));
      const soundHit = indic && ward.sound.join("").length >= 4 && ward.sound.every((k, j) => k && keys[i + j] === k);
      if (latinHit || soundHit) return ward.name;
    }
  }
  return null;
}

/** Coordinates for a name returned by findLocality. */
function coordsOf(name: string): [number, number] | null {
  return LOCALITIES[name] ?? WARDS[name] ?? null;
}

/** Road words as people say them; matched by spelling, not skeleton, because "mein" (in) sounds like "main". */
const STREET_WORDS: [string, string[]][] = [
  ["Cross", ["cross", "crs", "क्रॉस", "क्रास", "ಕ್ರಾಸ್"]],
  ["Main", ["main", "मेन", "ಮೇನ್", "ಮೈನ್"]],
  ["Block", ["block", "ब्लॉक", "ಬ್ಲಾಕ್"]],
  ["Stage", ["stage", "स्टेज", "ಸ್ಟೇಜ್"]],
  ["Phase", ["phase", "फेज़", "फेज", "ಫೇಸ್"]],
];

function streetKind(word: string): string | null {
  const w = word.toLowerCase().normalize("NFC");
  for (const [kind, variants] of STREET_WORDS) if (variants.some((v) => w === v || (v.length > 3 && w.startsWith(v)))) return kind;
  return null;
}

/** "4th Cross", "8th Main", "4th Block" in any script, written the standard English way. */
export function findStreet(text: string): string | null {
  const ws = words(text);
  for (let i = 0; i < ws.length; i++) {
    const kind = streetKind(ws[i]);
    if (!kind) continue;
    const before = i > 0 ? skeleton(ws[i - 1]) : "";
    const after = i + 1 < ws.length ? skeleton(ws[i + 1]) : "";
    const n = /^\d+$/.test(before) ? before : /^\d+$/.test(after) ? after : null;
    if (n) return `${n}${ordinalSuffix(Number(n))} ${kind}`;
  }
  return null;
}

function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

export function titleCase(text: string): string {
  return text.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Small stable number from text, used to spread pins without a geocoding key. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

/** Turn a spoken place into map coordinates without any paid geocoding service. */
export function placeToCoords(locationText: string): { lat: number; lng: number; known: boolean } {
  const lower = locationText.toLowerCase();
  const street = findStreet(locationText)?.toLowerCase() ?? lower;
  const lane = street.match(/(?:gali|cross|main) ?(\d+)|(\d+)(?:st|nd|rd|th) (?:cross|main)/);
  const offset = lane ? parseInt(lane[1] ?? lane[2], 10) * 0.0004 : 0;
  const locality = findLocality(locationText);
  const at = locality ? coordsOf(locality) : null;
  if (at) {
    const [lat, lng] = at;
    return { lat: lat + offset, lng: lng + offset / 2, known: true };
  }
  const r1 = hash(lower);
  const r2 = hash(lower + "#");
  return { lat: CITY.lat + (r1 - 0.5) * 0.08, lng: CITY.lng + (r2 - 0.5) * 0.08, known: false };
}

const STOP = new Set(
  ["near", "the", "ke", "paas", "ki", "ka", "mein", "me", "par", "pe", "and", "road", "number", "no", "में", "पर", "के", "की", "का", "पास", "नंबर"].map(skeleton),
);

/** Place words reduced to spelling-independent keys, so the same place matches in any script. */
function tokens(text: string): Set<string> {
  return new Set(
    words(text)
      .map(skeleton)
      // Keys of one or two letters ("gr" is both "ghar" and "Agara") say too little to compare places.
      .filter((t) => t && !STOP.has(t) && (t.length >= 3 || /^\d+$/.test(t))),
  );
}

/** True when a sentence already names the place, so a read-back need not repeat it. */
export function mentionsPlace(sentence: string, place: string): boolean {
  const p = tokens(place);
  if (!p.size) return false;
  const s = tokens(sentence);
  let hit = 0;
  p.forEach((t) => s.has(t) && hit++);
  return hit / p.size >= 0.6;
}

/** How alike two spoken locations are, from 0 to 1. */
export function locationSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let common = 0;
  ta.forEach((t) => tb.has(t) && common++);
  return common / Math.min(ta.size, tb.size);
}
