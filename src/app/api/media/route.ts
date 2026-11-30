import { NextResponse } from "next/server";
import { saveMedia } from "@/lib/media";

/** Upload one photo or voice note. Returns a link to store with the report. */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) return NextResponse.json({ error: "file is required" }, { status: 400 });
  const saved = await saveMedia(file);
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json(saved);
}
