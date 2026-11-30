/**
 * Specific problem types inside a category, so "kachra gaadi nahi aayi" joins
 * "Garbage vehicle not arrived" rather than "Garbage dump" in the same ward.
 * Words cover English, romanised Hindi/Kannada and Devanagari, as people actually say them.
 */
const TOPICS: { id: string; words: string[] }[] = [
  { id: "garbage-vehicle", words: ["vehicle", "gaadi", "gadi", "truck", "collect", "collection", "uthane", "utha", "pickup", "auto tipper", "गाड़ी", "गाडी"] },
  { id: "garbage-dump", words: ["dump", "dher", "pile", "heap", "vacant", "khali plot", "black spot", "ढेर"] },
  { id: "garbage-burning", words: ["burn", "jala", "aag", "smoke", "dhuan", "जला", "धुआं"] },
  { id: "sweeping", words: ["sweep", "jhadu", "jhaadu", "safai nahi", "झाड़ू"] },
  { id: "dead-animal", words: ["dead", "mara", "maraa", "carcass", "lash", "मरा"] },
  { id: "street-light", words: ["street light", "streetlight", "light", "lamp", "andhera", "bulb", "लाइट", "अंधेरा", "ಲೈಟ್"] },
  { id: "pothole", words: ["pothole", "gaddha", "gadda", "khadda", "गड्ढा", "ಗುಂಡಿ"] },
  { id: "footpath", words: ["footpath", "pavement", "sidewalk", "फुटपाथ"] },
  { id: "drain", words: ["drain", "naali", "nali", "gutter", "nala", "sewage", "stagnation", "नाली", "ಚರಂಡಿ"] },
  { id: "debris", words: ["debris", "malba", "construction material", "rubble", "मलबा"] },
  { id: "tree", words: ["tree", "branch", "ped", "daal", "पेड़", "ಮರ"] },
  { id: "stray-dog", words: ["dog", "kutta", "kutte", "कुत्ता", "कुत्ते"] },
  { id: "mosquito", words: ["mosquito", "machhar", "fogging", "मच्छर"] },
];

export function topicsOf(text: string): Set<string> {
  const t = ` ${text.toLowerCase()} `;
  return new Set(TOPICS.filter((topic) => topic.words.some((w) => t.includes(w))).map((topic) => topic.id));
}

/** 1 when two descriptions are about the same specific problem, 0 when they clearly differ, 0.5 when unknown. */
export function topicMatch(a: string, b: string): number {
  const ta = topicsOf(a);
  const tb = topicsOf(b);
  if (!ta.size || !tb.size) return 0.5;
  for (const x of ta) if (tb.has(x)) return 1;
  return 0;
}
