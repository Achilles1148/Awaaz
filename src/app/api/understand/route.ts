import { NextResponse } from "next/server";
import { understand, type UnderstandInput } from "@/lib/understand";

export async function POST(req: Request) {
  const body = (await req.json()) as UnderstandInput;
  if (!body?.text || typeof body.text !== "string") {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }
  const { result, engine } = await understand({
    text: body.text.slice(0, 2000),
    stage: body.stage ?? "initial",
    expecting: body.expecting,
    previous: body.previous ?? null,
  });
  return NextResponse.json({ ...result, engine });
}
