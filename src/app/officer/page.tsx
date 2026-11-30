"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Icon, { CategoryIcon } from "@/components/Icon";
import { JourneyKolam, stepForStatus } from "@/components/Kolam";
import { STATUS } from "@/lib/status";
import type { ImportSummary } from "@/lib/ingest";
import type { IssueView } from "@/lib/types";

const ESCALATE_DAYS = 5;
const PENDING_SCALE_DAYS = 14;
const COLS = "md:grid-cols-[2.25rem_minmax(0,1fr)_4.5rem_5rem_5rem_8.5rem_7.5rem_13rem]";

/** What a grievance officer sees: verified, de-duplicated problems, ranked by impact. No reporter identities. */
export default function OfficerPage() {
  const [issues, setIssues] = useState<IssueView[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<"active" | "all">("active");
  const [loaded, setLoaded] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [limit, setLimit] = useState(40);
  const [reloading, setReloading] = useState(false);
  /** Full details (every report, history, formal complaint) for issues the officer has opened. */
  const [details, setDetails] = useState<Record<string, IssueView>>({});

  async function toggle(id: string) {
    if (open === id) return setOpen(null);
    setOpen(id);
    const full = (await fetch(`/api/issues/${id}`).then((r) => r.json())) as IssueView;
    setDetails((d) => ({ ...d, [id]: full }));
  }

  const load = useCallback(async () => {
    const [list, imp] = await Promise.all([fetch("/api/issues").then((r) => r.json()), fetch("/api/import").then((r) => r.json())]);
    setIssues(list);
    setSummary(imp);
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, action: string) {
    await fetch(`/api/issues/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    load();
  }

  /** Re-runs the validator and merger on the latest real BBMP snapshot. Citizens' own reports are kept. */
  async function reloadData() {
    setReloading(true);
    await fetch("/api/demo/reset", { method: "POST" });
    await load();
    setReloading(false);
  }

  const shown = issues.filter((i) => filter === "all" || i.status !== "fixed");
  const totals = {
    people: issues.filter((i) => i.status !== "fixed").reduce((s, i) => s + i.peopleAffected, 0),
    reports: issues.reduce((s, i) => s + i.reportCount, 0),
    escalated: issues.filter((i) => i.status === "escalated").length,
    fixed: issues.filter((i) => i.status === "fixed").length,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[30px] leading-tight font-extrabold tracking-tight">
            शिकायतों की कतार <span className="font-bold text-ink-soft">· Officer queue</span>
          </h1>
          <p className="mt-1 text-[15px] text-ink-soft">
            <span className="mr-1.5 rounded bg-leaf-soft px-1.5 py-0.5 text-[12px] font-bold text-leaf">
              {summary ? `Real data · ${summary.source}, ${fmtDate(summary.window.from)}–${fmtDate(summary.window.to)}` : "Demo data · Bengaluru"}
            </span>
            Ranked by people affected × reliability × urgency. Duplicate reports are already merged. Reporters stay anonymous.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[14px]">
          <div className="flex rounded-lg border-2 border-oxide p-0.5" role="group" aria-label="Filter">
            {(["active", "all"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`rounded-md px-3 py-1.5 font-bold ${filter === f ? "bg-oxide text-rice" : "text-oxide hover:bg-oxide/5"}`}
              >
                {f === "active" ? "Active" : "Include fixed"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={reloadData}
            disabled={reloading}
            className="flex items-center gap-1.5 rounded-lg border-2 border-rule px-3 py-2 font-semibold text-ink-soft hover:border-ink-faint hover:text-ink disabled:opacity-60"
          >
            <Icon name="refresh" className={`h-4 w-4 ${reloading ? "animate-spin" : ""}`} />
            {reloading ? "Resetting…" : "Reset demo data"}
          </button>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 border-y-2 border-oxide sm:grid-cols-4">
        {(
          [
            ["People affected", totals.people, "text-oxide"],
            ["Complaints merged", totals.reports, "text-ink"],
            ["Escalated", totals.escalated, "text-turmeric-ink"],
            ["Verified fixed by residents", totals.fixed, "text-leaf"],
          ] as const
        ).map(([label, value, tone], i) => (
          <div key={label} className={`px-3 py-3 ${i % 2 ? "border-l border-rule" : ""} ${i === 2 ? "sm:border-l" : ""} ${i > 1 ? "border-t border-rule sm:border-t-0" : ""}`}>
            <dd className={`display-num text-[40px] leading-none ${tone}`}>{value}</dd>
            <dt className="mt-1 text-[13px] font-semibold text-ink-soft">{label}</dt>
          </div>
        ))}
      </dl>

      <DataSources summary={summary} awaaz={issues.reduce((s, i) => s + i.awaazCount, 0)} />

      <div className={`mt-6 hidden gap-x-3 border-b border-ink/70 px-2 pb-2 text-[12px] font-bold text-ink-faint md:grid ${COLS}`} aria-hidden>
        <span>#</span>
        <span>Problem</span>
        <span>People</span>
        <span>Reliability</span>
        <span>Urgency</span>
        <span>Pending</span>
        <span>Journey</span>
        <span />
      </div>

      {loaded && shown.length === 0 && (
        <p className="mt-4 rounded-lg border-2 border-dashed border-rule p-6 text-center text-ink-soft">No active problems. Switch to “Include fixed” to see what residents have confirmed.</p>
      )}

      <ol className="divide-y divide-rule">
        {shown.slice(0, limit).map((issue, idx) => {
          const s = STATUS[issue.status];
          const expanded = open === issue.id;
          const pendingPct = Math.min(1, issue.ageDays / PENDING_SCALE_DAYS) * 100;
          return (
            <li key={issue.id} className={expanded ? "bg-paper" : ""}>
              <div className={`grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-2 py-3.5 ${COLS}`}>
                <span className="display-num self-start text-[26px] leading-none text-ink-faint md:self-center">{idx + 1}</span>

                <div className="min-w-0">
                  <p className="flex items-start gap-1.5 text-[16px] leading-snug font-bold">
                    <CategoryIcon category={issue.category} className="mt-1 h-4 w-4 shrink-0 text-oxide" />
                    <span className="line-clamp-2">{issue.summary}</span>
                  </p>
                  <p className="truncate text-[13px] text-ink-soft">
                    {issue.locationText} · {issue.department} · <span className="tnum">{issue.code}</span>
                  </p>
                </div>

                <div className="col-start-2 flex flex-wrap items-center gap-x-5 gap-y-2 md:contents">
                  <span className="flex items-baseline gap-1">
                    <span className="display-num text-[26px] leading-none text-oxide">{issue.peopleAffected}</span>
                    <span className="text-[12px] text-ink-soft md:hidden">people</span>
                  </span>
                  <span className="tnum text-[15px] font-semibold">
                    <span className="mr-1 text-[12px] font-normal text-ink-faint md:hidden">Reliability</span>
                    {issue.reliability}
                    <span className="text-[12px] font-normal text-ink-faint">/100</span>
                  </span>
                  <span className="flex items-center gap-1" aria-label={`Urgency ${issue.urgency} of 5`}>
                    <span className="mr-1 text-[12px] text-ink-faint md:hidden">Urgency</span>
                    {Array.from({ length: 5 }, (_, i) => (
                      <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < issue.urgency ? "bg-kumkum" : "bg-lime-sunk"}`} />
                    ))}
                  </span>
                  {/* pending time drawn as length; the tick marks the escalation line */}
                  <span className="flex w-44 items-center gap-2 md:w-auto" aria-label={`Pending ${issue.ageDays} days`}>
                    <span className="text-[12px] text-ink-faint md:hidden">Pending</span>
                    <span className="relative h-3 flex-1">
                      <span className="absolute top-1/2 h-px w-full bg-rule" />
                      <span className="absolute top-0 h-3 w-px bg-ink-faint" style={{ left: `${(ESCALATE_DAYS / PENDING_SCALE_DAYS) * 100}%` }} />
                      <span
                        className={`absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full ${issue.ageDays >= ESCALATE_DAYS ? "bg-kumkum" : "bg-oxide"}`}
                        style={{ width: `${Math.max(4, pendingPct)}%` }}
                      />
                      <span
                        className={`absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${issue.ageDays >= ESCALATE_DAYS ? "bg-kumkum" : "bg-oxide"}`}
                        style={{ left: `${Math.max(4, pendingPct)}%` }}
                      />
                    </span>
                    <span className="tnum w-7 text-right text-[13px] font-semibold">{issue.ageDays}d</span>
                  </span>
                  <span className="w-28 md:w-auto">
                    <JourneyKolam step={stepForStatus(issue.status)} closed={issue.status === "fixed"} width={120} height={22} title={s.label} />
                    <span className={`block text-[11px] leading-tight font-bold ${s.text}`}>{s.label}</span>
                  </span>
                </div>

                <div className="col-start-2 flex flex-nowrap items-center justify-start gap-1.5 md:col-start-auto md:justify-end">
                  {(issue.status === "open" || issue.status === "escalated") && (
                    <button type="button" onClick={() => act(issue.id, "resolve")} className="rounded-md bg-oxide px-3 py-1.5 text-[13px] font-bold text-rice hover:bg-oxide-deep">
                      Mark resolved
                    </button>
                  )}
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggle(issue.id)}
                    className="flex items-center gap-1 rounded-md border border-rule px-2.5 py-1.5 text-[13px] font-semibold text-ink-soft hover:border-ink-faint hover:text-ink"
                  >
                    Details
                    <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </button>
                </div>
              </div>

              {issue.status === "resolved_pending" && (
                <div className="mx-2 mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-indigo px-3 py-2 text-[14px] text-rice md:ml-[3rem]">
                  <Icon name="speaker" className="h-4 w-4 text-turmeric" />
                  <span className="mr-auto">Awaaz is asking residents by voice: “Kya kaam ho gaya?”</span>
                  <span className="text-[12px] text-rice/75">Demo:</span>
                  <button type="button" onClick={() => act(issue.id, "confirm_fixed")} className="rounded-md bg-leaf px-2.5 py-1 text-[13px] font-bold hover:brightness-110">
                    Resident: “Haan”
                  </button>
                  <button type="button" onClick={() => act(issue.id, "confirm_not_fixed")} className="rounded-md bg-kumkum px-2.5 py-1 text-[13px] font-bold hover:brightness-110">
                    Resident: “Kaam nahi hua”
                  </button>
                </div>
              )}

              {expanded && ((issue) => (
                <div className="grid gap-6 px-2 pb-5 md:ml-[3rem] md:grid-cols-2">
                  <div>
                    <h3 className="text-[13px] font-bold text-oxide">What residents said (anonymous)</h3>
                    {Object.entries(issue.sourceCounts).map(([name, n]) => (
                      <p key={name} className="mt-2 rounded-md bg-leaf-soft px-3 py-2 text-[14px] text-leaf">
                        <b>{n}</b> complaint{n > 1 ? "s" : ""} filed on <b>{name}</b> for this ward and problem, merged here.
                      </p>
                    ))}
                    <ul className="mt-2 space-y-2 text-[15px]">
                      {issue.reports
                        .filter((r) => r.transcript)
                        .reverse()
                        .slice(0, 6)
                        .map((r) => (
                          <li key={r.id} className="rounded-md bg-lime px-3 py-2">
                            “{r.transcript}”
                            {r.audio && <audio controls preload="none" src={r.audio} className="mt-1.5 h-9 w-full" />}
                            {r.photos && r.photos.length > 0 && (
                              <span className="mt-1.5 flex gap-1.5">
                                {r.photos.map((u) => (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img key={u} src={u} alt="" className="h-14 w-14 rounded border border-rule object-cover" />
                                ))}
                              </span>
                            )}
                            <span className="tnum mt-0.5 block text-[12px] text-ink-faint">
                              {r.language.toUpperCase()} · score {r.score}
                            </span>
                          </li>
                        ))}
                      {issue.reports.some((r) => r.kind === "metoo") && (
                        <li className="text-[13px] text-ink-soft">+ {issue.reports.filter((r) => r.kind === "metoo").length} “Me too” confirmations</li>
                      )}
                    </ul>
                    <Link href={`/issue/${issue.id}`} className="mt-3 inline-block text-[14px] font-bold text-indigo underline">
                      Open full trail ({issue.photoCount} photos, {issue.voiceCount} voice notes)
                    </Link>
                    <h3 className="mt-5 text-[13px] font-bold text-oxide">History</h3>
                    <ol className="mt-2 space-y-1 text-[13px] text-ink-soft">
                      {issue.history.slice(-5).map((h, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="tnum w-20 shrink-0 text-ink-faint">{new Date(h.at).toLocaleDateString("en-IN")}</span>
                            {h.event}
                          </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <h3 className="text-[13px] font-bold text-oxide">Formal complaint</h3>
                    <pre className="mt-2 rounded-md bg-lime p-3 font-sans text-[13px] whitespace-pre-wrap text-ink-soft">{issue.formalComplaint}</pre>
                    {issue.escalationPost && (
                      <p className="mt-3 rounded-md bg-turmeric-soft p-3 text-[13px] text-turmeric-ink">
                        <b>Public escalation draft:</b> {issue.escalationPost}
                      </p>
                    )}
                  </div>
                </div>
              ))(details[issue.id] ?? issue)}
            </li>
          );
        })}
      </ol>
      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + 60)}
          className="mt-4 w-full rounded-lg border-2 border-oxide py-3 text-[16px] font-bold text-oxide hover:bg-oxide/5"
        >
          Show more ({shown.length - limit} more problems)
        </button>
      )}
    </div>
  );
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Where the data on this screen came from, and what the validator kept out. */
function DataSources({ summary, awaaz }: { summary: ImportSummary | null; awaaz: number }) {
  if (!summary) return null;
  const rejected = Object.entries(summary.rejected).sort((a, b) => b[1] - a[1]);
  const totalRejected = rejected.reduce((s, [, n]) => s + n, 0);
  return (
    <details className="group mt-5 rounded-xl border border-rule bg-paper">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[15px]">
        <span className="font-extrabold text-oxide">Data sources</span>
        <span className="text-ink-soft">
          <b className="tnum text-ink">{summary.accepted.toLocaleString("en-IN")}</b> real complaints from {summary.source} ·{" "}
          <b className="tnum text-ink">{awaaz}</b> from Awaaz voice reports
        </span>
        <Icon name="chevron" className="ml-auto h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-5 border-t border-rule px-4 py-4 text-[14px] md:grid-cols-3">
        <div>
          <h3 className="font-bold text-ink">1 · Source</h3>
          <p className="mt-1 text-ink-soft">
            <a href={summary.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-indigo underline">
              {summary.source}
            </a>{" "}
            public grievance data: complaints from BBMP’s helpline, Namma Bengaluru app, WhatsApp, email, newspapers and social media.
          </p>
          <p className="mt-1 text-ink-soft">
            Window: {fmtDate(summary.window.from)} to {fmtDate(summary.window.to)} (newest in the public dataset). Read{" "}
            <b className="tnum">{summary.read.toLocaleString("en-IN")}</b> of {summary.datasetRows.toLocaleString("en-IN")}.
          </p>
        </div>
        <div>
          <h3 className="font-bold text-ink">2 · Validator</h3>
          <p className="mt-1 text-ink-soft">
            Kept <b className="tnum text-leaf">{summary.accepted.toLocaleString("en-IN")}</b> open, placeable complaints; set aside{" "}
            <b className="tnum">{totalRejected.toLocaleString("en-IN")}</b>:
          </p>
          <ul className="mt-1 space-y-0.5 text-ink-soft">
            {rejected.map(([reason, n]) => (
              <li key={reason} className="flex justify-between gap-3">
                <span>{reason}</span>
                <span className="tnum">{n.toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-ink">3 · Merger</h3>
          <p className="mt-1 text-ink-soft">
            Same problem in the same ward becomes one issue: <b className="tnum text-ink">{summary.issuesCreated.toLocaleString("en-IN")}</b> issues
            {summary.mergedIntoExisting ? `, plus ${summary.mergedIntoExisting} joined to citizens’ Awaaz reports nearby` : ""}. New voice reports
            from citizens are offered the matching issue before filing.
          </p>
          <p className="mt-1 text-[13px] text-ink-faint">Ward locations: datameet ward maps (CC BY-SA 2.5 IN). Circles sit at the ward centre.</p>
        </div>
      </div>
    </details>
  );
}
