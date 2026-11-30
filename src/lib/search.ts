import { CATEGORIES } from "./categories";
import { skeleton } from "./geo";
import { apiKey } from "./keys";
import { topicsOf } from "./topics";
import type { Category, Issue } from "./types";

/**
 * Hybrid search used to find the existing issue a new complaint duplicates:
 *   keyword score  = BM25 over the issue's summary, place and everything residents said
 *   meaning score  = Gemini embeddings when GEMINI_API_KEY is set; otherwise a built-in
 *                    concept match (same specific problem type and category), so it works without keys
 *   combined       = 0.55 × keyword + 0.45 × meaning
 * Location is not scored here; it is a hard filter applied by the caller.
 */

export interface MatchScores {
  keyword: number;
  meaning: number;
  combined: number;
  mode: "embeddings" | "concepts";
}

const STOPWORDS = new Set(
  [
    "hai", "hain", "ka", "ki", "ke", "ko", "se", "mein", "me", "par", "pe", "aur", "bhi", "ho", "raha", "rahi", "rahe",
    "nahi", "nahin", "ek", "do", "kya", "to", "toh", "ye", "yeh", "wo", "woh", "the", "a", "an", "and", "of", "in", "on",
    "at", "is", "are", "for", "to", "it", "this", "our", "my", "we", "since", "from", "with", "please", "hamare", "hamari",
    "mera", "meri", "mere", "है", "हैं", "का", "की", "के", "को", "से", "में", "पर", "और", "भी", "नहीं",
  ].map((w) => w.toLowerCase()),
);

/** Words plus a spelling-free key for each, so "kachra" and "कचरा" count as the same term. */
export function terms(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u)) {
    if (!raw || STOPWORDS.has(raw)) continue;
    out.push(raw);
    const key = skeleton(raw);
    if (key.length >= 2 && key !== raw) out.push(`~${key}`);
  }
  // Concept tokens make "gaadi nahi aayi" and "vehicle not arrived" share terms.
  for (const t of topicsOf(text)) out.push(`#${t}`);
  return out;
}

/** Everything known about an issue, as searchable text. */
export function issueText(issue: Issue): string {
  const said = issue.reports
    .filter((r) => r.transcript)
    .slice(-8)
    .map((r) => r.transcript);
  return [issue.summary, issue.locationText, issue.ward ?? "", CATEGORIES[issue.category].label, ...said].join(" · ");
}

/**
 * Okapi BM25 scores of one query against a set of documents, scaled by the score the query
 * would get against itself, so 1 means "everything the person said is covered".
 */
export function bm25(query: string, docs: string[], k1 = 1.2, b = 0.75): number[] {
  const docTerms = [...docs, query].map(terms);
  const avgLen = docTerms.reduce((s, d) => s + d.length, 0) / Math.max(1, docTerms.length);
  const df = new Map<string, number>();
  for (const d of docTerms) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docTerms.length;
  const q = Array.from(new Set(terms(query)));
  const scores = docTerms.map((d) => {
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / avgLen)));
    }
    return score;
  });
  const self = scores.pop() ?? 0;
  return scores.map((s) => (self > 0 ? Math.min(1, s / self) : 0));
}

/** Meaning without an AI key: do both describe the same specific problem, in the same category? */
function conceptSimilarity(query: string, queryCategory: Category, doc: string, docCategory: Category): number {
  const a = topicsOf(query);
  const b = topicsOf(doc);
  let topic = 0.5; // unknown
  if (a.size && b.size) topic = [...a].some((t) => b.has(t)) ? 1 : 0;
  return 0.7 * topic + 0.3 * (queryCategory === docCategory ? 1 : 0);
}

// ---------- Gemini embeddings (optional) ----------

const embedCache = new Map<string, number[]>();

async function embed(texts: string[], key: string): Promise<number[][]> {
  const model = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";
  const missing = texts.filter((t) => !embedCache.has(t));
  if (missing.length) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        requests: missing.map((text) => ({
          model: `models/${model}`,
          content: { parts: [{ text: text.slice(0, 2000) }] },
          taskType: "SEMANTIC_SIMILARITY",
        })),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`embeddings ${res.status}`);
    const data = (await res.json()) as { embeddings?: { values: number[] }[] };
    if (!data.embeddings || data.embeddings.length !== missing.length) throw new Error("embeddings: unexpected response");
    missing.forEach((t, i) => embedCache.set(t, data.embeddings![i].values));
    if (embedCache.size > 2000) embedCache.clear();
  }
  return texts.map((t) => embedCache.get(t)!);
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Ranks candidate issues for a new complaint. Never throws: without a key, or if the API fails, it uses concepts. */
export async function hybridScores(query: string, queryCategory: Category, candidates: Issue[]): Promise<MatchScores[]> {
  const docs = candidates.map(issueText);
  const keyword = bm25(query, docs);
  let meaning = candidates.map((c, i) => conceptSimilarity(query, queryCategory, docs[i], c.category));
  let mode: MatchScores["mode"] = "concepts";
  const key = apiKey("GEMINI_API_KEY");
  if (key && candidates.length) {
    try {
      const [q, ...d] = await embed([query, ...docs], key);
      // Related sentences sit around 0.6–0.9 cosine; stretch that range to 0–1.
      meaning = d.map((v) => Math.max(0, Math.min(1, (cosine(q, v) - 0.5) / 0.4)));
      mode = "embeddings";
    } catch (err) {
      console.error("[awaaz] embeddings failed, using concept similarity:", err);
    }
  }
  return candidates.map((_, i) => ({
    keyword: round(keyword[i]),
    meaning: round(meaning[i]),
    combined: round(0.55 * keyword[i] + 0.45 * meaning[i]),
    mode,
  }));
}

/** Same as hybridScores but synchronous and key-free (used when filing without an explicit choice). */
export function localScores(query: string, queryCategory: Category, candidates: Issue[]): MatchScores[] {
  const docs = candidates.map(issueText);
  const keyword = bm25(query, docs);
  return candidates.map((c, i) => {
    const meaning = conceptSimilarity(query, queryCategory, docs[i], c.category);
    return { keyword: round(keyword[i]), meaning: round(meaning), combined: round(0.55 * keyword[i] + 0.45 * meaning), mode: "concepts" as const };
  });
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
