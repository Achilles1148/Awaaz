import { NextResponse } from "next/server";
import { actOnIssue, getIssue, type IssueAction } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const issue = getIssue(id);
  if (!issue) return NextResponse.json({ error: "issue not found" }, { status: 404 });
  return NextResponse.json(issue);
}

const ACTIONS: IssueAction[] = ["metoo", "resolve", "confirm_fixed", "confirm_not_fixed"];

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { action } = (await req.json()) as { action: IssueAction };
  if (!ACTIONS.includes(action)) return NextResponse.json({ error: "unknown action" }, { status: 400 });
  const issue = actOnIssue(id, action);
  if (!issue) return NextResponse.json({ error: "issue not found" }, { status: 404 });
  return NextResponse.json(issue);
}
