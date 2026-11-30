import { NextResponse } from "next/server";
import { buildLeaderboard } from "@/lib/leaderboard";
import { allIssues } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Which authorities act fastest, which have the most open problems, and what is overdue. */
export function GET() {
  return NextResponse.json(buildLeaderboard(allIssues()));
}
