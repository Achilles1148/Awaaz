import { NextResponse } from "next/server";
import { lastImport, reloadRealData } from "@/lib/store";

export const dynamic = "force-dynamic";

/** What the last import of real outside data accepted and rejected. */
export function GET() {
  return NextResponse.json(lastImport());
}

/** Re-runs the validator and merger on the latest snapshot (data-sources/bbmp-sahaaya.json). */
export function POST() {
  const summary = reloadRealData();
  if (!summary) {
    return NextResponse.json(
      { error: "No snapshot found. Run `npm run import:bbmp` first to download real BBMP complaints." },
      { status: 404 },
    );
  }
  return NextResponse.json(summary);
}
