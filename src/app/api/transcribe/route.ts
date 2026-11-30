import { NextResponse } from "next/server";
import { apiKey } from "@/lib/keys";

/** Speech-to-text with Sarvam AI (Indian languages, code-mixed speech). Needs SARVAM_API_KEY. */
export async function POST(req: Request) {
  const key = apiKey("SARVAM_API_KEY");
  if (!key) {
    return NextResponse.json({ error: "key not set", detail: "SARVAM_API_KEY is not set; the app uses the browser's speech recognition instead." }, { status: 501 });
  }
  const incoming = await req.formData();
  const audio = incoming.get("audio");
  if (!(audio instanceof Blob)) return NextResponse.json({ error: "audio file is required" }, { status: 400 });

  const form = new FormData();
  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : audio.type.includes("wav") ? "wav" : "webm";
  form.append("file", audio, `speech.${ext}`);
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v3");
  form.append("mode", "transcribe");

  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: form,
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    console.error("[awaaz] Sarvam STT failed:", res.status, detail);
    return NextResponse.json({ error: "transcription failed", detail }, { status: 502 });
  }
  const data = await res.json();
  return NextResponse.json({ transcript: data.transcript ?? "", languageCode: data.language_code ?? null });
}
