import { NextResponse } from "next/server";
import { findMatch } from "@/lib/store";
import type { Extracted } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Before filing, check whether the same problem is already open nearby so the citizen can choose to join it. */
export async function POST(req: Request) {
  const body = (await req.json()) as { extracted: Extracted; gps?: { lat: number; lng: number } | null };
  if (!body?.extracted) return NextResponse.json({ error: "extracted is required" }, { status: 400 });
  const found = await findMatch(body.extracted, body.gps ?? null);
  return NextResponse.json(found ?? { issue: null, distance: null, scores: null });
}
