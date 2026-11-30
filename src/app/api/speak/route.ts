import { NextResponse } from "next/server";
import { apiKey } from "@/lib/keys";

const LANG_CODES: Record<string, string> = {
  hi: "hi-IN", en: "en-IN", mr: "mr-IN", ta: "ta-IN", bn: "bn-IN", te: "te-IN",
  gu: "gu-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN",
};

/** Text-to-speech with Sarvam AI. Without a key the browser speaks instead. */
export async function POST(req: Request) {
  const key = apiKey("SARVAM_API_KEY");
  if (!key) return NextResponse.json({ error: "key not set" }, { status: 501 });
  const { text, language } = (await req.json()) as { text: string; language: string };
  if (!text) return NextResponse.json({ error: "text is required" }, { status: 400 });

  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.slice(0, 500),
      target_language_code: LANG_CODES[language] ?? "hi-IN",
      model: process.env.SARVAM_TTS_MODEL || "bulbul:v2",
      speaker: process.env.SARVAM_TTS_SPEAKER || "anushka",
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    console.error("[awaaz] Sarvam TTS failed:", res.status, (await res.text()).slice(0, 300));
    return NextResponse.json({ error: "speech failed" }, { status: 502 });
  }
  const data = await res.json();
  return NextResponse.json({ audio: data.audios?.[0] ?? null });
}
