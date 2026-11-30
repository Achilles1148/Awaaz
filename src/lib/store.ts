import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { CATEGORIES } from "./categories";
import { CITY, haversineMeters, locationSimilarity, placeToCoords } from "./geo";
import { ingestSnapshot, readSnapshot, withoutImported, type ImportSummary } from "./ingest";
import { demoIssues } from "./demo";
import { reliabilityScore } from "./score";
import { hybridScores, localScores, type MatchScores } from "./search";
import { topicMatch } from "./topics";
import type { Extracted, Issue, IssueView, Report } from "./types";

/** A tiny JSON-file database: no setup, no keys, survives restarts via the Docker volume. */
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "awaaz-db.json");

const MERGE_RADIUS_M = 500;
const ESCALATE_PEOPLE = 25;
const ESCALATE_DAYS = 5;

interface Db {
  issues: Issue[];
  /** What the last import from outside sources found, accepted and rejected. */
  lastImport?: ImportSummary | null;
}

/** Demo data by default; set AWAAZ_DATA=bbmp to start from the real BBMP snapshot instead. */
const USE_REAL_DATA = process.env.AWAAZ_DATA === "bbmp";

function firstRun(): Db {
  if (!USE_REAL_DATA) return { issues: demoIssues(), lastImport: null };
  const snapshot = readSnapshot();
  if (!snapshot) return { issues: [], lastImport: null };
  const { issues, summary } = ingestSnapshot([], snapshot);
  return { issues, lastImport: summary };
}

function load(): Db {
  if (!fs.existsSync(DB_FILE)) {
    const db = firstRun();
    save(db);
    return db;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Db;
}

function save(db: Db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

function shortCode(prefix = "AWZ"): string {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

const now = () => new Date().toISOString();

// ---------- reading ----------

export function toView(issue: Issue): IssueView {
  const people = issue.reports.length;
  const avg = people ? issue.reports.reduce((s, r) => s + r.score, 0) / people : 0;
  const reliability = Math.min(100, Math.round(avg + Math.min(15, (people - 1) * 3)));
  // Imported-only issues are a snapshot: measure their age up to the newest complaint, not to today,
  // because we do not know what happened after the public data ends.
  const live = issue.reports.some((r) => r.kind !== "imported");
  const until = live ? Date.now() : new Date(issue.updatedAt).getTime();
  const ageDays = Math.max(0, Math.floor((until - new Date(issue.createdAt).getTime()) / 86400000));
  let status = issue.status;
  if (status === "open" && (people >= ESCALATE_PEOPLE || ageDays >= ESCALATE_DAYS) && reliability >= 60) {
    status = "escalated";
  }
  const info = CATEGORIES[issue.category];
  const awaaz = issue.reports.filter((r) => r.kind !== "imported").length;
  const sourceCounts = issue.reports.reduce<Record<string, number>>((acc, r) => {
    if (r.source) acc[r.source.name] = (acc[r.source.name] ?? 0) + 1;
    return acc;
  }, {});
  const formalComplaint = [
    `To: The Grievance Officer, ${issue.department}`,
    `Subject: ${info.label} problem at ${issue.locationText || "the reported area"} affecting ${people} household${people > 1 ? "s" : ""}`,
    "",
    `Residents of ${issue.locationText || "the area"} report: ${issue.summary}`,
    issue.duration ? `The problem has continued for ${issue.duration}.` : "",
    `${people} complaint${people > 1 ? "s" : ""} on record: ${[
      ...Object.entries(sourceCounts).map(([name, n]) => `${n} filed on ${name}`),
      awaaz ? `${awaaz} verified voice report${awaaz > 1 ? "s" : ""} through Awaaz` : "",
    ]
      .filter(Boolean)
      .join(", ")} (reliability score ${reliability}/100, urgency ${issue.urgency}/5).`,
    "We request action and an update to the residents. Reporters' identities are kept private by Awaaz.",
    "",
    `Awaaz reference: ${issue.code}`,
  ]
    .filter((l) => l !== "")
    .join("\n");
  const escalationPost =
    status === "escalated"
      ? `${info.emoji} ${people} people in ${issue.locationText || CITY.name} have reported "${info.label.toLowerCase()}" problems for ${ageDays} days with no fix. Ref ${issue.code}. Please act. #Awaaz #${CITY.name} (draft, posted from @AwaazIndia, never from a citizen's account)`
      : null;
  const photos = issue.reports.flatMap((r) => r.photos ?? []);
  const newestWithPhoto = [...issue.reports].reverse().find((r) => r.photos?.length);
  return {
    ...issue,
    coverPhoto: newestWithPhoto ? newestWithPhoto.photos![newestWithPhoto.photos!.length - 1] : null,
    photoCount: photos.length,
    voiceCount: issue.reports.filter((r) => r.audio).length,
    awaazCount: awaaz,
    sourceCounts,
    reportCount: issue.reports.length,
    status,
    peopleAffected: people,
    reliability,
    ageDays,
    priority: Math.round(people * (reliability / 100) * issue.urgency * 10) / 10,
    formalComplaint,
    escalationPost,
  };
}

/** All issues, most urgent first. Each carries only its newest few reports to keep the payload small. */
export function listIssues(): IssueView[] {
  return load()
    .issues.map(toView)
    .sort((a, b) => b.priority - a.priority)
    // Details (all reports, history, formal complaint) load per issue from /api/issues/[id].
    .map((v) => ({ ...v, reports: v.reports.slice(-2), history: v.history.slice(-2), formalComplaint: "" }));
}

/** Raw issues plus their computed view, for the authority leaderboard. */
export function allIssues(): Issue[] {
  return load().issues;
}

export function toViewForBoard(issue: Issue): IssueView {
  return toView(issue);
}

export function getIssue(id: string): IssueView | null {
  const issue = load().issues.find((i) => i.id === id);
  return issue ? toView(issue) : null;
}

export function findReport(code: string): { issue: IssueView; report: Report } | null {
  for (const issue of load().issues) {
    const report = issue.reports.find((r) => r.code === code);
    if (report) return { issue: toView(issue), report };
  }
  return null;
}

// ---------- writing ----------

export interface SubmitInput {
  extracted: Extracted;
  transcript: string;
  gps?: { lat: number; lng: number } | null;
  corrections: number;
  photos?: string[];
  photoFresh?: boolean;
  audio?: string | null;
  /**
   * Where this report goes: an existing issue id the citizen agreed to join,
   * "new" when they said it is a different problem, or undefined to decide automatically.
   */
  mergeInto?: string;
}

type Point = { lat: number; lng: number };

function pointFor(extracted: Extracted, gps?: Point | null): Point {
  const place = placeToCoords(extracted.locationText);
  return place.known || !gps ? place : gps;
}

/** Open issues in the same category and place: the only ones a complaint may merge into. */
function candidatesFor(issues: Issue[], extracted: Extracted, gps?: Point | null): { issue: Issue; distance: number }[] {
  const point = pointFor(extracted, gps);
  const placeKnown = placeToCoords(extracted.locationText).known || !!gps;
  return issues
    .filter((i) => i.status !== "fixed" && i.category === extracted.category)
    .map((i) => ({
      issue: i,
      distance: Math.round(haversineMeters(i, point)),
      similarity: locationSimilarity(i.locationText, extracted.locationText),
      // A clearly different problem type ("garbage vehicle" vs "garbage dump") never merges.
      topic: topicMatch(extracted.summary, i.summary),
    }))
    // Distance only counts when we really know where the person is (a known place or their GPS).
    .filter((m) => ((placeKnown && m.distance <= MERGE_RADIUS_M) || m.similarity >= 0.6) && m.topic > 0)
    .map(({ issue, distance }) => ({ issue, distance }));
}

/** Below this combined score, a nearby issue is not offered as "the same problem". */
const MIN_MATCH = 0.3;

function pickBest<T extends { issue: Issue; distance: number }>(cands: T[], scores: MatchScores[]) {
  return cands
    .map((c, i) => ({ ...c, scores: scores[i] }))
    .filter((c) => c.scores.combined >= MIN_MATCH)
    .sort((a, b) => b.scores.combined - a.scores.combined || b.issue.reports.length - a.issue.reports.length || a.distance - b.distance)[0];
}

function queryText(extracted: Extracted): string {
  return [extracted.summary, extracted.locationText].join(" · ");
}

/** Synchronous, key-free version, used when a report is filed without an explicit merge choice. */
function findMatchIn(issues: Issue[], extracted: Extracted, gps?: Point | null): { issue: Issue; distance: number } | null {
  const cands = candidatesFor(issues, extracted, gps);
  const best = pickBest(cands, localScores(queryText(extracted), extracted.category, cands.map((c) => c.issue)));
  return best ? { issue: best.issue, distance: best.distance } : null;
}

/** Hybrid search (BM25 + embeddings or concepts) for the issue a new complaint duplicates. */
export async function findMatch(
  extracted: Extracted,
  gps?: Point | null,
): Promise<{ issue: IssueView; distance: number; scores: MatchScores } | null> {
  const cands = candidatesFor(load().issues, extracted, gps);
  if (!cands.length) return null;
  const scores = await hybridScores(queryText(extracted), extracted.category, cands.map((c) => c.issue));
  const best = pickBest(cands, scores);
  return best ? { issue: toView(best.issue), distance: best.distance, scores: best.scores } : null;
}

/** Saves a report with its photos and voice note, joining an existing issue when the citizen agreed to. */
export function submitReport(input: SubmitInput): { issue: IssueView; report: Report; merged: boolean } {
  const db = load();
  const { extracted } = input;
  const point = pointFor(extracted, input.gps);

  let match: { issue: Issue } | null = null;
  if (input.mergeInto && input.mergeInto !== "new") {
    const chosen = db.issues.find((i) => i.id === input.mergeInto);
    match = chosen ? { issue: chosen } : null;
  } else if (input.mergeInto !== "new") {
    match = findMatchIn(db.issues, extracted, input.gps);
  }
  const photos = (input.photos ?? []).slice(0, 3);

  const gpsNearIssue = !!input.gps && haversineMeters(input.gps, match ? match.issue : point) < 2000;
  const { score, breakdown } = reliabilityScore({
    extracted,
    transcript: input.transcript,
    hasGps: !!input.gps,
    gpsNearIssue,
    corrections: input.corrections,
    similarReports: match ? match.issue.reports.length : 0,
    photos: photos.length,
    photoFresh: !!input.photoFresh,
  });

  const report: Report = {
    id: randomUUID(),
    code: shortCode(),
    kind: "voice",
    transcript: input.transcript,
    language: extracted.language,
    hasGps: !!input.gps,
    corrections: input.corrections,
    score,
    breakdown,
    createdAt: now(),
    ...(photos.length ? { photos } : {}),
    ...(input.audio ? { audio: input.audio } : {}),
  };

  const extras = [
    photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""}` : "",
    input.audio ? "voice note" : "",
  ].filter(Boolean);
  const withExtras = extras.length ? ` with ${extras.join(" and ")}` : "";

  let issue: Issue;
  if (match) {
    issue = match.issue;
    issue.reports.push(report);
    issue.urgency = Math.max(issue.urgency, extracted.urgency);
    if (issue.status === "resolved_pending" || issue.status === "fixed") issue.status = "open";
    issue.history.push({
      at: now(),
      event: `Resident added their report${withExtras} (${issue.reports.length} people affected)`,
    });
  } else {
    issue = {
      id: randomUUID(),
      code: shortCode("ISS"),
      category: extracted.category,
      summary: extracted.summary,
      locationText: extracted.locationText,
      duration: extracted.duration,
      department: extracted.department,
      urgency: extracted.urgency,
      lat: point.lat,
      lng: point.lng,
      status: "open",
      reports: [report],
      history: [{ at: now(), event: `First report received${withExtras}` }],
      createdAt: now(),
      updatedAt: now(),
    };
    db.issues.push(issue);
  }
  issue.updatedAt = now();
  save(db);
  return { issue: toView(issue), report, merged: !!match };
}

export type IssueAction = "metoo" | "resolve" | "confirm_fixed" | "confirm_not_fixed";

export function actOnIssue(id: string, action: IssueAction): IssueView | null {
  const db = load();
  const issue = db.issues.find((i) => i.id === id);
  if (!issue) return null;
  switch (action) {
    case "metoo": {
      const avg = issue.reports.reduce((s, r) => s + r.score, 0) / Math.max(1, issue.reports.length);
      issue.reports.push({
        id: randomUUID(),
        code: shortCode(),
        kind: "metoo",
        transcript: "",
        language: "hi",
        hasGps: false,
        corrections: 0,
        score: Math.round(Math.max(40, avg - 10)),
        breakdown: [],
        createdAt: now(),
      });
      issue.history.push({ at: now(), event: `"Me too" added (${issue.reports.length} people affected)` });
      break;
    }
    case "resolve":
      issue.status = "resolved_pending";
      issue.history.push({ at: now(), event: "Officer marked resolved. Awaaz is asking residents to confirm." });
      break;
    case "confirm_fixed":
      issue.status = "fixed";
      issue.history.push({ at: now(), event: 'Resident confirmed: "Haan, kaam ho gaya." Verified fixed.' });
      break;
    case "confirm_not_fixed":
      issue.status = "open";
      issue.createdAt = new Date(Math.min(new Date(issue.createdAt).getTime(), Date.now() - ESCALATE_DAYS * 86400000)).toISOString();
      issue.history.push({ at: now(), event: 'Resident said: "Kaam nahi hua." Reopened and escalated.' });
      break;
  }
  issue.updatedAt = now();
  save(db);
  return toView(issue);
}

/** Rebuilds the outside-source data from the latest snapshot, keeping everything citizens filed in Awaaz. */
export function reloadRealData(): ImportSummary | null {
  const db = load();
  const snapshot = readSnapshot();
  const kept = withoutImported(db.issues);
  if (!snapshot) {
    save({ issues: kept, lastImport: null });
    return null;
  }
  const { issues, summary } = ingestSnapshot(kept, snapshot);
  save({ issues, lastImport: summary });
  return summary;
}

/** Restores the demo data (illustrative Bengaluru problems with full trails and photos). */
export function resetDemo(): void {
  if (USE_REAL_DATA) {
    reloadRealData();
    return;
  }
  save({ issues: demoIssues(), lastImport: null });
}

export function lastImport(): ImportSummary | null {
  return load().lastImport ?? null;
}
