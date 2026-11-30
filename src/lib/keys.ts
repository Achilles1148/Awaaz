/** Reads an API key from the environment; empty values and .env.example placeholders count as "not set". */
export function apiKey(name: "SARVAM_API_KEY" | "GEMINI_API_KEY"): string | null {
  const v = (process.env[name] ?? "").trim();
  if (!v || /^your-|placeholder|changeme|xxx/i.test(v)) return null;
  return v;
}
