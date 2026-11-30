import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import wardCoords from "@/data/bbmp-ward-coords.json";
import { CATEGORIES } from "./categories";
import { haversineMeters } from "./geo";
import { topicMatch } from "./topics";
import { BBMP_SOURCE, channelName, mapCategory, rowsOf, tidySubCategory, type BbmpRow, type BbmpSnapshot } from "./sources/bbmp";
import type { Issue, Report, ScoreItem } from "./types";

/**
 * Pipeline for complaints that come from other systems:
 *   source adapter (scripts/import-bbmp.mjs) → validator → merger → the same issues citizens report into.
 */

const SNAPSHOT_FILE = path.join(process.cwd(), "data-sources", "bbmp-sahaaya.json");
const WARDS = wardCoords as unknown as Record<string, [number, number]>;
const OPEN_STATUSES = new Set(["Registered", "ReOpen", "In Progress"]);
const MERGE_WITH_CITIZEN_M = 600;

export interface ImportSummary {
  source: string;
  sourceUrl: string;
  importedAt: string;
  window: { from: string; to: string };
  datasetRows: number;
  read: number;
  accepted: number;
  issuesCreated: number;
  mergedIntoExisting: number;
  rejected: Record<string, number>;
}

// ---------- validator ----------

type Verdict = { ok: true } | { ok: false; reason: string };

/** Decides whether an outside complaint is genuine, open and placeable before it may touch the map. */
export function validate(row: BbmpRow, seen: Set<string>, windowEnd: string): Verdict {
  if (!row.id || !row.category || !row.subCategory || !row.ward) return { ok: false, reason: "Incomplete record" };
  if (seen.has(row.id)) return { ok: false, reason: "Duplicate complaint ID" };
  const day = row.date.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > windowEnd) return { ok: false, reason: "Missing or impossible date" };
  if (row.status === "Non Relevant" || row.status === "Rejected" || !row.status) return { ok: false, reason: "Marked not relevant by BBMP" };
  if (!OPEN_STATUSES.has(row.status)) return { ok: false, reason: "Already closed by BBMP" };
  // Disease case notifications are health records about a person, not complaints about a service.
  if (/dengue positive|covid|corona/i.test(`${row.category} ${row.subCategory}`)) return { ok: false, reason: "Health case record, not a civic complaint" };
  if (!WARDS[row.ward]) return { ok: false, reason: "Ward not on the map" };
  return { ok: true };
}

export function importedScore(row: BbmpRow, similar: number): { score: number; breakdown: ScoreItem[] } {
  const breakdown: ScoreItem[] = [
    { label: "Filed on the official BBMP Sahaaya system", points: 45, max: 45 },
    { label: "Ward recorded by BBMP", points: 15, max: 15 },
    { label: "Filed in the last two weeks of the data", points: 10, max: 10 },
    { label: "Reopened after being closed", points: row.status === "ReOpen" ? 10 : 0, max: 10 },
    { label: "Others in the same ward reported the same", points: Math.min(20, similar * 2), max: 20 },
  ];
  return { score: Math.min(100, breakdown.reduce((s, b) => s + b.points, 0)), breakdown };
}

// ---------- merger ----------

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

function toIso(date: string): string {
  const d = new Date(date.replace(" ", "T") + "+05:30");
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function daysBetween(a: string, b: string): number {
  return Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000) + 1);
}

/**
 * Validates the snapshot and merges it into the existing issues:
 * the same problem type in the same ward becomes one issue, and it joins a citizen's
 * Awaaz report of the same kind nearby instead of duplicating it.
 */
export function ingestSnapshot(existing: Issue[], snapshot: BbmpSnapshot): { issues: Issue[]; summary: ImportSummary } {
  const issues = existing;
  const rows = rowsOf(snapshot);
  const seen = new Set<string>(issues.flatMap((i) => i.reports.map((r) => r.source?.externalId).filter(Boolean) as string[]));
  const rejected: Record<string, number> = {};
  const groups = new Map<string, BbmpRow[]>();

  for (const row of rows) {
    const verdict = validate(row, seen, snapshot.window.to);
    if (!verdict.ok) {
      rejected[verdict.reason] = (rejected[verdict.reason] ?? 0) + 1;
      continue;
    }
    seen.add(row.id);
    // Group by the ward's position, not its spelling: "Rajarajeshwari Nagar" and "…Nagara" are one ward.
    const [wl, wg] = WARDS[row.ward];
    const key = `${BBMP_SOURCE.id}:${wl},${wg}:${row.subCategory.toLowerCase()}`;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  let accepted = 0;
  let created = 0;
  let mergedIntoExisting = 0;

  for (const [key, list] of groups) {
    list.sort((a, b) => a.date.localeCompare(b.date));
    const first = list[0];
    const category = mapCategory(first);
    const [wLat, wLng] = WARDS[first.ward];
    // Spread different problem types in one ward a little, so their circles do not sit on top of each other.
    const lat = wLat + (hash(key) - 0.5) * 0.006;
    const lng = wLng + (hash(`${key}#`) - 0.5) * 0.006;

    const reports: Report[] = list.map((row) => {
      // The score's breakdown is the same rule for every imported complaint, so only the number is stored.
      const { score } = importedScore(row, list.length - 1);
      return {
        id: randomUUID(),
        code: `BBMP-${row.id}`,
        kind: "imported",
        transcript: "",
        language: "en",
        hasGps: false,
        corrections: 0,
        score,
        breakdown: [],
        createdAt: toIso(row.date),
        source: {
          id: BBMP_SOURCE.id,
          name: BBMP_SOURCE.name,
          externalId: row.id,
          channel: channelName(row.channel),
          status: row.status,
          subCategory: row.subCategory,
          ward: row.ward,
        },
      };
    });
    accepted += reports.length;

    // Same issue already here from an earlier import, or a citizen's Awaaz report of the same kind nearby?
    const target =
      issues.find((i) => i.mergeKey === key) ??
      issues.find(
        (i) =>
          !i.mergeKey &&
          i.status !== "fixed" &&
          i.category === category &&
          topicMatch(i.summary, first.subCategory) > 0 &&
          haversineMeters(i, { lat, lng }) <= MERGE_WITH_CITIZEN_M,
      );

    if (target) {
      target.reports.push(...reports);
      target.reports.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      target.mergeKey = target.mergeKey ?? key;
      target.history.push({ at: new Date().toISOString(), event: `${reports.length} matching complaints merged from ${BBMP_SOURCE.name}` });
      target.updatedAt = new Date().toISOString();
      mergedIntoExisting++;
      continue;
    }

    const info = CATEGORIES[category];
    const reopened = list.some((r) => r.status === "ReOpen");
    issues.push({
      id: randomUUID(),
      code: `ISS-${key.length.toString(36)}${Math.floor(hash(key) * 1e6).toString(36)}`.toUpperCase(),
      category,
      summary: tidySubCategory(first.subCategory),
      locationText: first.ward,
      duration: `${daysBetween(reports[0].createdAt, toIso(snapshot.window.to + " 23:59:00"))} days`,
      department: `BBMP · ${first.category.replace(/\s+/g, " ")}`,
      urgency: Math.min(5, info.baseUrgency + (list.length >= 20 ? 1 : 0) + (reopened ? 1 : 0)),
      lat,
      lng,
      status: "open",
      reports,
      history: [
        {
          at: reports[0].createdAt,
          event: `${reports.length} complaint${reports.length > 1 ? "s" : ""} from ${BBMP_SOURCE.name} validated and merged (ward ${first.ward})`,
        },
      ],
      createdAt: reports[0].createdAt,
      updatedAt: reports[reports.length - 1].createdAt,
      mergeKey: key,
      ward: first.ward,
    });
    created++;
  }

  return {
    issues,
    summary: {
      source: snapshot.source.name,
      sourceUrl: snapshot.source.url,
      importedAt: new Date().toISOString(),
      window: { from: snapshot.window.from, to: snapshot.window.to },
      datasetRows: snapshot.datasetRows,
      read: rows.length,
      accepted,
      issuesCreated: created,
      mergedIntoExisting,
      rejected,
    },
  };
}

export function readSnapshot(): BbmpSnapshot | null {
  if (!fs.existsSync(SNAPSHOT_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(SNAPSHOT_FILE, "utf8")) as BbmpSnapshot;
  } catch {
    return null;
  }
}

/** Removes previously imported complaints so a fresh snapshot can be merged in again; keeps everything citizens filed. */
export function withoutImported(issues: Issue[]): Issue[] {
  return issues
    .map((i) => ({ ...i, reports: i.reports.filter((r) => r.kind !== "imported") }))
    .filter((i) => i.reports.length > 0)
    .map((i) => (i.reports.length && i.mergeKey && !i.reports.some((r) => r.kind === "imported") ? { ...i, mergeKey: undefined } : i));
}
