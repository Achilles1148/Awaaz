import { NextResponse } from "next/server";
import type { AppConfig } from "@/lib/types";
import { apiKey } from "@/lib/keys";

export const dynamic = "force-dynamic";

export function GET() {
  const sarvam = !!apiKey("SARVAM_API_KEY");
  const gemini = !!apiKey("GEMINI_API_KEY");
  const config: AppConfig = {
    stt: sarvam ? "sarvam" : "browser",
    tts: sarvam ? "sarvam" : "browser",
    understanding: gemini ? "gemini" : "rules",
    missingKeys: [!sarvam && "SARVAM_API_KEY", !gemini && "GEMINI_API_KEY"].filter(Boolean) as string[],
  };
  return NextResponse.json(config);
}
