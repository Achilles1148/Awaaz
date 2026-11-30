"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { phrases } from "@/lib/phrases";
import { STATUS } from "@/lib/status";
import type { AppConfig, IssueView, Lang, Report } from "@/lib/types";
import { en as EN, ui } from "@/lib/ui";
import { speak } from "@/lib/voice";
import Icon, { CategoryIcon } from "./Icon";
import { JourneyKolam, PeopleDots, stepForStatus } from "./Kolam";

export const MY_REPORTS_KEY = "awaaz-my-reports";

export function rememberReport(code: string) {
  try {
    const codes: string[] = JSON.parse(localStorage.getItem(MY_REPORTS_KEY) || "[]");
    localStorage.setItem(MY_REPORTS_KEY, JSON.stringify([code, ...codes.filter((c) => c !== code)].slice(0, 20)));
  } catch {
    // storage can be unavailable in private mode; tracking is a convenience only
  }
}

type Found = { issue: IssueView; report: Report };

/** The citizen's own complaints, including the "Was it really fixed?" check that closes the kolam. */
export default function MyReports({ config, lang, refreshKey }: { config: AppConfig | null; lang: Lang; refreshKey: number }) {
  const [items, setItems] = useState<Found[]>([]);
  const t = ui(lang);
  const bilingual = t !== EN;

  const load = useCallback(async () => {
    let codes: string[] = [];
    try {
      codes = JSON.parse(localStorage.getItem(MY_REPORTS_KEY) || "[]");
    } catch {
      codes = [];
    }
    const found = await Promise.all(
      codes.map((c) => fetch(`/api/reports/${c}`).then((r) => (r.ok ? (r.json() as Promise<Found>) : null)).catch(() => null)),
    );
    setItems(found.filter((f): f is Found => !!f));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function answer(issueId: string, fixed: boolean) {
    await fetch(`/api/issues/${issueId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: fixed ? "confirm_fixed" : "confirm_not_fixed" }),
    });
    if (config) speak(config, fixed ? phrases(lang).thanksFixed : phrases(lang).reopened, lang);
    load();
  }

  if (!items.length) return null;
  const latest = items[0];
  const waiting = items.filter((f) => f.issue.status === "resolved_pending").length;

  return (
    <section className="contents" aria-labelledby="mine-title">
      {/* Docked at the bottom of the screen until you scroll to the list, where it becomes its heading. */}
      <a
        href="#mine-list"
        className="sticky bottom-0 z-10 -mx-4 mt-10 block border-t-2 border-oxide bg-lime-sunk px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <h2 id="mine-title" className="flex items-baseline justify-between gap-2 text-[15px] font-extrabold text-oxide">
          <span>
            {t.mine}
            {bilingual && <span className="ml-1.5 text-[13px] font-semibold text-ink-faint">· {EN.mine}</span>}
          </span>
          <span className="tnum text-[13px] font-semibold text-ink-soft">
            {waiting > 0 ? <span className="mr-2 rounded-full bg-indigo px-2 py-0.5 text-rice">{waiting} to confirm</span> : null}
            {items.length}
          </span>
        </h2>
        <div className="mt-1 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="display-num text-[30px] leading-none text-ink">{latest.report.code}</p>
            <p className="mt-1 hidden truncate text-[14px] text-ink-soft sm:block">
              {latest.issue.summary} · {latest.issue.locationText}
            </p>
          </div>
          <span className="shrink-0 text-right">
            <span className="display-num block text-[26px] leading-none text-oxide">{latest.issue.peopleAffected}</span>
            <span className="text-[12px] font-semibold text-ink-faint">{t.people}</span>
          </span>
        </div>
        <PeopleDots count={latest.issue.peopleAffected} you className="mt-2" />
      </a>
      <ul id="mine-list" className="mt-2 mb-8 scroll-mt-16 divide-y divide-rule">
        {items.map(({ issue, report }) => {
          const s = issue.status === "resolved_pending" ? { ...STATUS.resolved_pending, label: "Awaiting your confirmation" } : STATUS[issue.status];
          const closed = issue.status === "fixed";
          return (
            <li key={report.code} className="py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="display-num text-[30px] leading-none text-ink">{report.code}</p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[16px] font-semibold text-ink">
                    <CategoryIcon category={issue.category} className="h-4 w-4 shrink-0 text-oxide" />
                    <span className="truncate">{issue.summary}</span>
                  </p>
                  <p className="text-[14px] text-ink-soft">
                    {issue.locationText} · <span className="tnum">{issue.peopleAffected}</span> {t.people} ·{" "}
                    <Link href={`/issue/${issue.id}`} className="font-semibold text-indigo underline decoration-indigo/40">
                      {t.viewTrail}
                    </Link>
                  </p>
                  <PeopleDots count={issue.peopleAffected} className="mt-1.5" />
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${s.badge}`}>{s.label}</span>
              </div>
              <JourneyKolam
                className="mt-3"
                step={stepForStatus(issue.status)}
                closed={closed}
                height={34}
                title={closed ? "Loop closed: you confirmed it is fixed" : `${s.label}`}
              />

              {issue.status === "resolved_pending" && (
                <div className="mt-3 rounded-lg bg-indigo p-3.5 text-rice">
                  <button
                    type="button"
                    className="flex items-start gap-2 text-left text-[16px] leading-snug font-semibold"
                    onClick={() => config && speak(config, phrases(lang).askFixed, lang)}
                  >
                    <Icon name="speaker" className="mt-0.5 h-5 w-5 shrink-0 text-turmeric" />
                    <span>
                      {t.fixedQ}
                      {bilingual && <span className="mt-0.5 block text-[13px] font-normal text-rice/80">{EN.fixedQ}</span>}
                    </span>
                  </button>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => answer(issue.id, true)}
                      className="flex h-12 items-center justify-center gap-1.5 rounded-md bg-leaf text-[16px] font-bold text-rice hover:brightness-110"
                    >
                      <Icon name="check" className="h-5 w-5" strokeWidth={2.6} />
                      {t.fixedYes}
                    </button>
                    <button
                      type="button"
                      onClick={() => answer(issue.id, false)}
                      className="flex h-12 items-center justify-center gap-1.5 rounded-md bg-kumkum text-[16px] font-bold text-rice hover:brightness-110"
                    >
                      <Icon name="cross" className="h-5 w-5" strokeWidth={2.6} />
                      {t.fixedNo}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
