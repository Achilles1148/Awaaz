"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon, { CategoryIcon } from "@/components/Icon";
import { OVERDUE_DAYS, type AuthorityStats, type Leaderboard } from "@/lib/leaderboard-types";
import { STATUS } from "@/lib/status";

/** "38 h" under two days, otherwise "6.8 days". */
function duration(hours: number): { value: string; unit: string } {
  if (hours < 48) return { value: String(Math.round(hours)), unit: "घंटे · hours" };
  return { value: (hours / 24).toFixed(1).replace(/\.0$/, ""), unit: "दिन · days" };
}

function shortName(department: string): string {
  return department.replace(/^Municipal\s+/, "").replace(/\s+Department$/, "");
}

/** Who acts fastest, who has the most open problems, and what has waited too long. */
export default function LeaderboardPage() {
  const [board, setBoard] = useState<Leaderboard | null>(null);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then(setBoard)
      .catch(() => null);
  }, []);

  if (!board) {
    return (
      <div className="flex justify-center py-16">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-oxide border-t-transparent" />
      </div>
    );
  }

  const acted = board.authorities.filter((a) => a.avgHoursToAct !== null).sort((a, b) => a.avgHoursToAct! - b.avgHoursToAct!);
  const notActed = board.authorities.filter((a) => a.avgHoursToAct === null && a.open > 0).sort((a, b) => b.open - a.open);
  const byOpen = board.authorities.filter((a) => a.open > 0).sort((a, b) => b.open - a.open || b.peopleWaiting - a.peopleWaiting);
  const slowest = Math.max(...acted.map((a) => a.avgHoursToAct!), 1);
  const mostOpen = Math.max(...byOpen.map((a) => a.open), 1);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-12">
      <h1 className="text-[30px] leading-tight font-extrabold tracking-tight">
        जवाबदेही <span className="font-bold text-ink-soft">· Authority leaderboard</span>
      </h1>
      <p className="mt-1 text-[15px] text-ink-soft">
        <span className="mr-1.5 rounded bg-turmeric-soft px-1.5 py-0.5 text-[12px] font-bold text-turmeric-ink">Demo data · Bengaluru</span>
        Speed is measured from the first complaint to the officer’s first action. A fix only counts as done when residents say “haan, ho gaya”.
      </p>

      <dl className="mt-5 grid grid-cols-2 border-y border-rule sm:grid-cols-4">
        {[
          { label: "खुली शिकायतें", en: "Open problems", value: board.totals.open, tone: "text-kumkum" },
          { label: `${OVERDUE_DAYS}+ दिन लंबित`, en: `Overdue, ${OVERDUE_DAYS}+ days`, value: board.totals.overdue, tone: "text-kumkum" },
          { label: "पक्का ठीक", en: "Verified fixed", value: board.totals.verifiedFixed, tone: "text-leaf" },
          { label: "“काम नहीं हुआ”", en: "Reopened by residents", value: board.totals.reopened, tone: "text-ink" },
        ].map((s, i) => (
          <div key={s.en} className={`px-3 py-3.5 ${i % 2 ? "border-l border-rule" : ""} ${i >= 2 ? "border-t border-rule sm:border-t-0" : ""} sm:border-l sm:first:border-l-0`}>
            <dd className={`display-num tnum text-[40px] leading-none ${s.tone}`}>{s.value}</dd>
            <dt className="mt-1 text-[14px] font-semibold text-ink">
              {s.label}
              <span className="block text-[12px] font-medium text-ink-faint">{s.en}</span>
            </dt>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Fastest to act */}
        <section aria-labelledby="fastest">
          <SectionHead id="fastest" icon="trophy" local="सबसे तेज़ कार्रवाई" en="Fastest to act" />
          <ol className="divide-y divide-rule border-y border-rule">
            {acted.map((a, i) => {
              const d = duration(a.avgHoursToAct!);
              return (
                <li key={a.department} className="grid grid-cols-[44px_1fr_auto] items-center gap-x-3 py-3.5">
                  <Rank n={i + 1} />
                  <div className="min-w-0">
                    <Authority a={a} />
                    <div className="mt-2 h-2 rounded-full bg-lime-sunk" aria-hidden>
                      <div className="h-2 rounded-full bg-oxide-soft" style={{ width: `${Math.max(8, 100 - (a.avgHoursToAct! / slowest) * 85)}%` }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-bold">
                      {a.verifiedFixed > 0 && <span className="rounded-full bg-leaf-soft px-2 py-0.5 text-leaf">✓ {a.verifiedFixed} पक्का ठीक · verified</span>}
                      {a.reopened > 0 && (
                        <span className="rounded-full bg-kumkum-soft px-2 py-0.5 text-kumkum">
                          ↺ {a.reopened}× “काम नहीं हुआ” · reopened
                        </span>
                      )}
                      {a.fastestHours !== null && a.acted > 1 && (
                        <span className="rounded-full border border-rule px-2 py-0.5 font-semibold text-ink-soft">
                          fastest {duration(a.fastestHours).value} {duration(a.fastestHours).unit.split(" · ")[1]}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="display-num tnum block text-[40px] leading-none text-ink">{d.value}</span>
                    <span className="text-[12px] font-semibold text-ink-faint">{d.unit}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          {notActed.length > 0 && (
            <div className="mt-4">
              <h3 className="text-[13px] font-bold text-kumkum">
                अभी तक कोई कार्रवाई नहीं <span className="font-semibold text-ink-faint">· No action yet</span>
              </h3>
              <ul className="mt-1.5 divide-y divide-rule border-y border-rule">
                {notActed.map((a) => (
                  <li key={a.department} className="flex items-center justify-between gap-3 py-2.5">
                    <Authority a={a} compact />
                    <span className="shrink-0 text-[14px] text-ink-soft">
                      waiting <b className="tnum text-kumkum">{a.oldestOpenDays}</b> days
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Most open problems */}
        <section aria-labelledby="most-open">
          <SectionHead id="most-open" icon="alert" local="सबसे ज़्यादा खुली शिकायतें" en="Most open problems" />
          <ol className="divide-y divide-rule border-y border-rule">
            {byOpen.map((a, i) => (
              <li key={a.department} className="grid grid-cols-[44px_1fr_auto] items-center gap-x-3 py-3.5">
                <Rank n={i + 1} tone="kumkum" />
                <div className="min-w-0">
                  <Authority a={a} />
                  <div className="mt-2 h-2 rounded-full bg-lime-sunk" aria-hidden>
                    <div className="h-2 rounded-full bg-kumkum" style={{ width: `${(a.open / mostOpen) * 100}%` }} />
                  </div>
                  <p className="mt-1.5 text-[13px] text-ink-soft">
                    <b className="tnum text-ink">{a.peopleWaiting}</b> लोग इंतज़ार में · people waiting · oldest{" "}
                    <b className={`tnum ${a.oldestOpenDays > OVERDUE_DAYS ? "text-kumkum" : "text-ink"}`}>{a.oldestOpenDays}</b> days
                  </p>
                </div>
                <div className="text-right">
                  <span className="display-num tnum block text-[40px] leading-none text-kumkum">{a.open}</span>
                  <span className="text-[12px] font-semibold text-ink-faint">खुली · open</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Overdue */}
      <section aria-labelledby="overdue" className="mt-10">
        <SectionHead id="overdue" icon="clock" local={`${OVERDUE_DAYS} दिन से ज़्यादा लंबित`} en={`Unresolved for more than ${OVERDUE_DAYS} days`} />
        {board.overdue.length === 0 ? (
          <p className="border-y border-rule py-4 text-[15px] text-ink-soft">Nothing has waited more than {OVERDUE_DAYS} days.</p>
        ) : (
          <ul className="divide-y divide-rule border-y border-rule">
            {board.overdue.map((o) => (
              <li key={o.id}>
                <Link href={`/issue/${o.id}`} className="grid grid-cols-[72px_1fr_auto] items-center gap-x-4 py-3.5 hover:bg-lime-sunk/60">
                  <div className="text-center">
                    <span className="display-num tnum block text-[40px] leading-none text-kumkum">{o.days}</span>
                    <span className="text-[12px] font-semibold text-ink-faint">दिन · days</span>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-start gap-2 text-[16px] leading-snug font-bold text-ink">
                      <CategoryIcon category={o.category} className="mt-0.5 h-5 w-5 shrink-0 text-oxide" />
                      {o.summary}
                    </p>
                    <p className="mt-0.5 text-[14px] text-ink-soft">
                      {o.locationText} · {shortName(o.department)} · <b className="tnum text-ink">{o.people}</b> people
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${STATUS[o.status].badge}`}>{STATUS[o.status].label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SectionHead({ id, icon, local, en }: { id: string; icon: "trophy" | "alert" | "clock"; local: string; en: string }) {
  return (
    <h2 id={id} className="mb-2 flex items-center gap-2 text-[16px] font-extrabold text-oxide">
      <Icon name={icon} className="h-5 w-5" />
      {local}
      <span className="font-semibold text-ink-faint">· {en}</span>
    </h2>
  );
}

function Rank({ n, tone = "oxide" }: { n: number; tone?: "oxide" | "kumkum" }) {
  const first = n === 1;
  const fill = tone === "kumkum" ? "bg-kumkum text-rice" : "bg-oxide text-rice";
  return (
    <span
      className={`display-num tnum flex h-11 w-11 items-center justify-center rounded-full text-[26px] leading-none ${first ? fill : "border-2 border-rule text-ink-soft"}`}
    >
      {n}
    </span>
  );
}

function Authority({ a, compact = false }: { a: AuthorityStats; compact?: boolean }) {
  return (
    <p className={`flex min-w-0 items-center gap-2 font-bold text-ink ${compact ? "text-[15px]" : "text-[16px]"}`}>
      <CategoryIcon category={a.category} className="h-5 w-5 shrink-0 text-oxide" />
      <span className="truncate">{shortName(a.department)}</span>
    </p>
  );
}
