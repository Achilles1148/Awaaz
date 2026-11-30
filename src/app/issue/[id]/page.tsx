"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import Icon, { CategoryIcon } from "@/components/Icon";
import { JourneyKolam, PeopleDots, stepForStatus } from "@/components/Kolam";
import { CATEGORIES } from "@/lib/categories";
import { STATUS } from "@/lib/status";
import type { AppConfig, IssueView, Report } from "@/lib/types";
import { creditLine, usePhotoCredits } from "@/lib/credits";
import { speak } from "@/lib/voice";

const LANG_NAME: Record<string, string> = {
  hi: "हिन्दी", en: "English", mr: "मराठी", kn: "ಕನ್ನಡ", ta: "தமிழ்", te: "తెలుగు", bn: "বাংলা", gu: "ગુજરાતી", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ",
};

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

/** One entry on the trail: a voice report, or a run of "Me too" taps grouped together. */
type TrailItem =
  | { kind: "report"; report: Report }
  | { kind: "metoo"; count: number; at: string }
  | { kind: "imported"; reports: Report[] }
  | { kind: "event"; event: string; at: string };

/** Reports and official actions (resolved, reopened, escalated), newest first. */
function buildTrail(reports: Report[], history: { at: string; event: string }[]): TrailItem[] {
  const items: TrailItem[] = [];
  type Entry = { at: string; report?: Report; event?: string };
  const entries: Entry[] = [
    ...reports.map((r) => ({ at: r.createdAt, report: r })),
    ...history.filter((h) => !/^First (voice )?report/.test(h.event) && !/merged/.test(h.event)).map((h) => ({ at: h.at, event: h.event })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  for (const entry of entries) {
    if (entry.event) {
      items.push({ kind: "event", event: entry.event, at: entry.at });
      continue;
    }
    const r = entry.report!;
    const prev = items[items.length - 1];
    if (r.kind === "metoo") {
      if (prev?.kind === "metoo") prev.count += 1;
      else items.push({ kind: "metoo", count: 1, at: r.createdAt });
    } else if (r.kind === "imported") {
      if (prev?.kind === "imported") prev.reports.push(r);
      else items.push({ kind: "imported", reports: [r] });
    } else {
      items.push({ kind: "report", report: r });
    }
  }
  return items;
}

/** The full trail of one problem: every resident's voice, words and photos, newest first. */
export default function IssueTrail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [issue, setIssue] = useState<IssueView | null>(null);
  const [missing, setMissing] = useState(false);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const credits = usePhotoCredits();

  const load = useCallback(async () => {
    const res = await fetch(`/api/issues/${id}`);
    if (!res.ok) return setMissing(true);
    setIssue(await res.json());
  }, [id]);

  useEffect(() => {
    load();
    fetch("/api/config").then((r) => r.json()).then(setConfig).catch(() => null);
  }, [load]);

  async function meToo() {
    await fetch(`/api/issues/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "metoo" }),
    });
    load();
  }

  if (missing) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 text-center">
        <p className="text-[20px] font-bold">This complaint was not found.</p>
        <Link href="/map" className="mt-3 inline-block font-bold text-oxide underline">
          Back to the map
        </Link>
      </div>
    );
  }
  if (!issue) {
    return (
      <div className="flex justify-center py-16">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-oxide border-t-transparent" />
      </div>
    );
  }

  const s = STATUS[issue.status];
  const photos = [...issue.reports].reverse().flatMap((r) => r.photos ?? []);
  const trail = buildTrail(issue.reports, issue.history);
  const newest = trail.find((t): t is Extract<TrailItem, { kind: "report" }> => t.kind === "report");
  const firstReportId = newest?.report.id ?? null;

  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-12">
      <Link href={`/map?focus=${issue.id}`} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink-soft hover:text-oxide">
        <Icon name="arrow" className="h-4 w-4 rotate-180" /> नक्शा · Map
      </Link>

      <header className="mt-3 rounded-xl border border-rule bg-paper p-4">
        <span className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-bold ${s.badge}`}>{s.label}</span>
        <h1 className="mt-2 flex items-start gap-2 text-[26px] leading-tight font-extrabold">
          <CategoryIcon category={issue.category} className="mt-1.5 h-6 w-6 shrink-0 text-oxide" />
          {issue.summary}
        </h1>
        <p className="mt-1 text-[15px] text-ink-soft">
          {issue.locationText} · {CATEGORIES[issue.category].label} · <span className="tnum">{issue.code}</span>
        </p>
        <p className="text-[14px] text-ink-faint">{issue.department}</p>

        <div className="mt-4 flex items-end gap-3">
          <span className="display-num text-[56px] leading-[0.9] text-oxide">{issue.peopleAffected}</span>
          <span className="pb-1 text-[16px] leading-tight font-semibold">
            लोग प्रभावित
            <span className="block text-[13px] font-medium text-ink-soft">people affected</span>
          </span>
          <span className="ml-auto pb-1 text-right text-[13px] text-ink-soft">
            <span className="tnum block font-bold text-ink">{issue.reliability}/100</span>reliability
          </span>
        </div>
        <PeopleDots count={issue.peopleAffected} className="mt-2.5" />
        <JourneyKolam className="mt-4" step={stepForStatus(issue.status)} closed={issue.status === "fixed"} height={34} title={s.label} />

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              config &&
              speak(config, `${issue.locationText} में ${issue.summary}। ${issue.peopleAffected} लोग प्रभावित हैं। स्थिति: ${s.hindi}।`, "hi")
            }
            className="flex h-12 items-center justify-center gap-2 rounded-lg border-2 border-indigo text-[16px] font-bold text-indigo hover:bg-indigo-soft"
          >
            <Icon name="speaker" className="h-5 w-5" /> सुनें · Listen
          </button>
          {issue.status !== "fixed" && (
            <button
              type="button"
              onClick={meToo}
              className="flex h-12 items-center justify-center gap-2 rounded-lg bg-turmeric text-[16px] font-bold text-indigo hover:brightness-105"
            >
              <Icon name="hand" className="h-5 w-5" /> मेरे साथ भी · Me too
            </button>
          )}
        </div>
      </header>

      {photos.length > 0 && (
        <section className="mt-6" aria-labelledby="photos-title">
          <h2 id="photos-title" className="text-[16px] font-extrabold text-oxide">
            फ़ोटो <span className="font-semibold text-ink-faint">· Photos from residents ({photos.length}), newest first</span>
          </h2>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
            {photos.map((url, i) => (
              <button key={`${url}-${i}`} type="button" onClick={() => setViewing(url)} className="shrink-0 overflow-hidden rounded-lg border-2 border-rule" title={creditLine(credits[url]) ?? undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="Photo of the problem" className="h-28 w-36 object-cover" />
              </button>
            ))}
          </div>
          {photos.some((u) => credits[u]) && (
            <p className="text-[12px] text-ink-faint">Demo photos are representative, from Wikimedia Commons; tap one for its credit.</p>
          )}
        </section>
      )}

      <section className="mt-6" aria-labelledby="trail-title">
        <h2 id="trail-title" className="text-[16px] font-extrabold text-oxide">
          ब्योरा <span className="font-semibold text-ink-faint">· Trail, newest first. Names and numbers are never shown.</span>
        </h2>
        <ol className="relative mt-3 space-y-3 border-l-2 border-rule pl-5">
          {trail.map((item, i) => (
            <li key={item.kind === "report" ? item.report.id : `${item.kind}-${i}`} className="relative">
              <span
                className={`absolute top-3 -left-[27px] h-3.5 w-3.5 rounded-full border-2 border-lime ${item.kind === "report" && item.report.id === firstReportId ? "bg-oxide" : "bg-rule"}`}
              />
              {item.kind === "event" ? (
                <p className="flex items-start gap-2 rounded-lg bg-indigo-soft px-3 py-2 text-[15px] font-semibold text-indigo">
                  <Icon name={/nahi|Reopened|Escalat/i.test(item.event) ? "refresh" : /fixed|Verified/i.test(item.event) ? "check" : "doc"} className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>
                    {item.event}
                    <span className="ml-2 text-[13px] font-medium text-ink-faint">{timeAgo(item.at)}</span>
                  </span>
                </p>
              ) : item.kind === "imported" ? (
                <ImportedCard reports={item.reports} />
              ) : item.kind === "metoo" ? (
                <p className="flex items-center gap-2 py-1 text-[15px] text-ink-soft">
                  <Icon name="hand" className="h-5 w-5 text-turmeric-ink" />
                  <b className="font-semibold text-ink">{item.count}</b> {item.count > 1 ? "people" : "person"} said “Me too”
                  <span className="text-[13px] text-ink-faint">· {timeAgo(item.at)}</span>
                </p>
              ) : (
                <ReportCard report={item.report} latest={item.report.id === firstReportId} onPhoto={setViewing} />
              )}
            </li>
          ))}
        </ol>
      </section>

      {viewing && (
        <button type="button" onClick={() => setViewing(null)} className="fixed inset-0 z-[2000] flex items-center justify-center bg-ink/85 p-4" aria-label="Close photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="flex max-h-full flex-col items-center gap-2">
            <img src={viewing} alt="Photo of the problem" className="max-h-[85vh] max-w-full rounded-lg" />
            {credits[viewing] && (
              <span className="rounded bg-ink/70 px-2 py-1 text-[13px] text-rice">
                {creditLine(credits[viewing])} · {credits[viewing].title}
              </span>
            )}
          </span>
        </button>
      )}
    </div>
  );
}

function ReportCard({ report, latest, onPhoto }: { report: Report; latest: boolean; onPhoto: (url: string) => void }) {
  return (
    <article className={`rounded-xl border bg-paper p-3.5 ${latest ? "border-2 border-oxide" : "border-rule"}`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        {latest && <span className="rounded-full bg-oxide px-2 py-0.5 font-bold text-rice">Latest · सबसे नया</span>}
        <span className="font-semibold text-ink-soft">{timeAgo(report.createdAt)}</span>
        <span className="text-ink-faint">· {LANG_NAME[report.language] ?? report.language}</span>
        <span className="tnum ml-auto text-ink-faint">score {report.score}</span>
      </div>
      {report.transcript && <p className="mt-2 text-[17px] leading-snug text-ink">“{report.transcript}”</p>}
      {report.audio && (
        <div className="mt-2.5 flex items-center gap-2">
          <Icon name="wave" className="h-5 w-5 shrink-0 text-indigo" />
          <audio controls preload="none" src={report.audio} className="h-10 w-full">
            <track kind="captions" />
          </audio>
        </div>
      )}
      {report.photos && report.photos.length > 0 && (
        <div className="mt-2.5 flex gap-2">
          {report.photos.map((url) => (
            <button key={url} type="button" onClick={() => onPhoto(url)} className="overflow-hidden rounded-md border border-rule">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="Photo of the problem" className="h-20 w-20 object-cover" />
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

/** A run of complaints merged in from another system, summarised by how they reached it. */
function ImportedCard({ reports }: { reports: Report[] }) {
  const source = reports[0].source;
  const channels = Object.entries(
    reports.reduce<Record<string, number>>((acc, r) => {
      const c = r.source?.channel ?? "Not recorded";
      acc[c] = (acc[c] ?? 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const reopened = reports.filter((r) => r.source?.status === "ReOpen").length;
  const newest = reports[0];
  const oldest = reports[reports.length - 1];
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <article className="rounded-xl border border-leaf/40 bg-leaf-soft/40 p-3.5">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="rounded-full bg-leaf px-2 py-0.5 font-bold text-rice">{source?.name ?? "Outside source"}</span>
        <span className="font-semibold text-ink-soft">
          {day(oldest.createdAt)}
          {reports.length > 1 ? ` – ${day(newest.createdAt)}` : ""}
        </span>
      </div>
      <p className="mt-2 text-[17px] leading-snug text-ink">
        <b>{reports.length}</b> complaint{reports.length > 1 ? "s" : ""} filed with BBMP for this problem in {source?.ward ?? "this ward"}
        {reopened ? `, ${reopened} reopened after being closed` : ""}.
      </p>
      <ul className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
        {channels.slice(0, 6).map(([c, n]) => (
          <li key={c} className="rounded-full border border-rule bg-paper px-2 py-0.5 text-ink-soft">
            {c} <b className="tnum text-ink">{n}</b>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-ink-faint">
        BBMP complaint no. {reports.slice(0, 4).map((r) => r.source?.externalId).join(", ")}
        {reports.length > 4 ? ` and ${reports.length - 4} more` : ""}. Real public data; no names or numbers are stored.
      </p>
    </article>
  );
}
