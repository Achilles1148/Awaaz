import { NextResponse } from "next/server";
import { isMediaUrl } from "@/lib/media";
import { listIssues, submitReport, type SubmitInput } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(listIssues());
}

export async function POST(req: Request) {
  const body = (await req.json()) as SubmitInput;
  if (!body?.extracted || !body.transcript) {
    return NextResponse.json({ error: "extracted and transcript are required" }, { status: 400 });
  }
  const gps =
    body.gps && Number.isFinite(body.gps.lat) && Number.isFinite(body.gps.lng)
      ? { lat: body.gps.lat, lng: body.gps.lng }
      : null;
  const result = submitReport({
    extracted: body.extracted,
    transcript: body.transcript.slice(0, 4000),
    gps,
    corrections: Number(body.corrections) || 0,
    photos: Array.isArray(body.photos) ? body.photos.filter(isMediaUrl) : [],
    photoFresh: !!body.photoFresh,
    audio: isMediaUrl(body.audio) ? body.audio : null,
    mergeInto: typeof body.mergeInto === "string" ? body.mergeInto : undefined,
  });
  return NextResponse.json(result);
}
