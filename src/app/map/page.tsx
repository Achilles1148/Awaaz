"use client";

import "leaflet/dist/leaflet.css";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon, { CategoryIcon } from "@/components/Icon";
import { JourneyKolam, PeopleDots, stepForStatus } from "@/components/Kolam";
import { CATEGORIES } from "@/lib/categories";
import { CITY } from "@/lib/geo";
import { STATUS } from "@/lib/status";
import type { AppConfig, Category, IssueView } from "@/lib/types";
import { creditLine, usePhotoCredits } from "@/lib/credits";
import { speak } from "@/lib/voice";

function radiusFor(people: number) {
  return 4 + Math.sqrt(people) * 2.6;
}

const MIN_PEOPLE = [1, 3, 10] as const;

export default function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef<Map<string, CircleMarker>>(new Map());
  const [issues, setIssues] = useState<IssueView[]>([]);
  const [selected, setSelected] = useState<IssueView | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const credits = usePhotoCredits();
  const [bumped, setBumped] = useState<string | null>(null);
  const [minPeople, setMinPeople] = useState<number>(1);
  const [category, setCategory] = useState<Category | "all">("all");
  // Thousands of real complaints: show the bigger problems by default, and always every Awaaz report.
  const visible = issues.filter(
    (i) => (category === "all" || i.category === category) && (i.peopleAffected >= minPeople || i.awaazCount > 0 || i.id === selected?.id),
  );

  const load = useCallback(async () => {
    const data = (await fetch("/api/issues").then((r) => r.json())) as IssueView[];
    setIssues(data);
    setSelected((s) => (s ? data.find((i) => i.id === s.id) ?? null : s));
    return data;
  }, []);

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then(setConfig).catch(() => null);
  }, []);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current || map.current) return;
      map.current = L.map(el.current, { zoomControl: true, preferCanvas: true }).setView([CITY.lat, CITY.lng], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map.current);
      const data = await load();
      const focus = new URLSearchParams(window.location.search).get("focus");
      const target = data.find((i) => i.id === focus);
      if (target) {
        setSelected(target);
        map.current.setView([target.lat, target.lng], 15);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Draw a circle per issue: size = people affected, colour = status, the chosen one ringed.
  useEffect(() => {
    (async () => {
      const L = await import("leaflet");
      if (!map.current) return;
      markers.current.forEach((m) => m.remove());
      markers.current.clear();
      for (const issue of visible) {
        const color = STATUS[issue.status].color;
        const isSel = selected?.id === issue.id;
        const marker = L.circleMarker([issue.lat, issue.lng], {
          radius: radiusFor(issue.peopleAffected),
          color: isSel ? "#2a1a14" : color,
          weight: isSel ? 3.5 : 2,
          fillColor: color,
          fillOpacity: isSel ? 0.7 : 0.45,
        })
          .bindTooltip(`${issue.peopleAffected} people · ${issue.locationText}`)
          .on("click", () => setSelected(issue))
          .addTo(map.current);
        markers.current.set(issue.id, marker);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issues, selected?.id, minPeople, category]);

  async function meToo(issue: IssueView) {
    await fetch(`/api/issues/${issue.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "metoo" }),
    });
    setBumped(issue.id);
    setTimeout(() => setBumped(null), 1400);
    load();
  }

  function listen(issue: IssueView) {
    if (!config) return;
    const s = STATUS[issue.status];
    const text = `${issue.locationText} में ${issue.summary}${issue.duration ? `, ${issue.duration}` : ""}। ${issue.peopleAffected} लोग प्रभावित हैं। स्थिति: ${s.hindi}।`;
    speak(config, text, "hi");
  }

  function choose(i: IssueView) {
    setSelected(i);
    map.current?.setView([i.lat, i.lng], 15);
    el.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const open = issues.filter((i) => i.status !== "fixed");
  const total = open.reduce((s, i) => s + i.peopleAffected, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-[30px] leading-tight font-extrabold tracking-tight">
            असर का नक्शा <span className="font-bold text-ink-soft">· Impact map, {CITY.name}</span>
          </h1>
          <p className="mt-1 text-[16px] text-ink-soft">
            <span className="mr-1.5 rounded bg-leaf-soft px-1.5 py-0.5 text-[12px] font-bold text-leaf">Demo data · Bengaluru</span>
            <b className="tnum font-bold text-oxide">{total}</b> people affected by <b className="tnum font-bold text-ink">{open.length}</b> open problems.
            Bigger circle, more people.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-semibold text-ink-soft" aria-label="Legend">
          {Object.values(STATUS).map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full" style={{ background: s.color }} /> {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px]">
        <span className="font-semibold text-ink-soft">Show problems reported by</span>
        <div className="flex rounded-lg border-2 border-oxide p-0.5" role="group" aria-label="Minimum people">
          {MIN_PEOPLE.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={minPeople === n}
              onClick={() => setMinPeople(n)}
              className={`rounded-md px-3 py-1 font-bold ${minPeople === n ? "bg-oxide text-rice" : "text-oxide hover:bg-oxide/5"}`}
            >
              {n}+ people
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 font-semibold text-ink-soft">
          Type
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | "all")}
            className="rounded-lg border-2 border-rule bg-paper px-2 py-1 font-semibold text-ink focus:border-oxide"
          >
            <option value="all">All</option>
            {(Object.keys(CATEGORIES) as Category[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORIES[c].label}
              </option>
            ))}
          </select>
        </label>
        <span className="text-ink-faint">{visible.length.toLocaleString("en-IN")} of {issues.length.toLocaleString("en-IN")} problems on the map</span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div ref={el} className="relative z-0 h-[52dvh] min-h-[320px] w-full scroll-mt-16 overflow-hidden rounded-xl border-2 border-oxide lg:sticky lg:top-[4.5rem] lg:h-[calc(100dvh-10.5rem)]" />

        <div className="min-w-0">
          {selected ? (
            <section className="rounded-xl border border-rule bg-paper" aria-labelledby="sel-title">
              {selected.coverPhoto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.coverPhoto} alt="Latest photo of the problem" className="h-44 w-full rounded-t-xl object-cover" />
              )}
              {selected.coverPhoto && credits[selected.coverPhoto] && (
                <p className="px-4 pt-1 text-[11px] text-ink-faint">{creditLine(credits[selected.coverPhoto])}</p>
              )}
              <div className="p-4">
                <span className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-bold ${STATUS[selected.status].badge}`}>{STATUS[selected.status].label}</span>
                <h2 id="sel-title" className="mt-2 flex items-start gap-2 text-[22px] leading-tight font-extrabold">
                  <CategoryIcon category={selected.category} className="mt-1 h-5 w-5 shrink-0 text-oxide" />
                  {selected.summary}
                </h2>
                <p className="mt-1 text-[14px] text-ink-soft">
                  {selected.locationText} · {selected.duration || "duration not given"} · <span className="tnum">{selected.code}</span>
                </p>

                <div className="mt-4 flex items-end gap-3">
                  <span className={`display-num text-[56px] leading-[0.9] text-oxide transition-transform duration-500 ease-out ${bumped === selected.id ? "scale-110" : ""}`}>
                    {selected.peopleAffected}
                  </span>
                  <span className="pb-1 text-[16px] leading-tight font-semibold">
                    लोग प्रभावित
                    <span className="block text-[13px] font-medium text-ink-soft">people affected</span>
                  </span>
                </div>
                <PeopleDots count={selected.peopleAffected} you={bumped === selected.id} className="mt-2.5" />
                <p className="mt-2 text-[13px] text-ink-soft">
                  {[
                    ...Object.entries(selected.sourceCounts).map(([name, n]) => `${n} on ${name}`),
                    selected.awaazCount ? `${selected.awaazCount} on Awaaz` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {selected.ward && " · circle at ward centre"}
                </p>

                <dl className="mt-4 grid grid-cols-2 divide-x divide-rule border-y border-rule text-center">
                  <div className="py-2">
                    <dt className="text-[12px] font-semibold text-ink-faint">Reliability</dt>
                    <dd className="tnum text-[20px] font-bold">{selected.reliability}<span className="text-[13px] font-medium text-ink-faint">/100</span></dd>
                  </div>
                  <div className="py-2">
                    <dt className="text-[12px] font-semibold text-ink-faint">Pending</dt>
                    <dd className="tnum text-[20px] font-bold">{selected.ageDays} <span className="text-[13px] font-medium text-ink-faint">days</span></dd>
                  </div>
                </dl>

                <JourneyKolam className="mt-4" step={stepForStatus(selected.status)} closed={selected.status === "fixed"} height={34} title={STATUS[selected.status].label} />
                <Link
                  href={`/issue/${selected.id}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-bold text-indigo underline decoration-indigo/40 hover:decoration-indigo"
                >
                  पूरा ब्योरा · Full trail
                  {(selected.photoCount > 0 || selected.voiceCount > 0) && (
                    <span className="font-medium text-ink-soft no-underline">
                      ({[selected.photoCount && `${selected.photoCount} photos`, selected.voiceCount && `${selected.voiceCount} voice notes`].filter(Boolean).join(", ")})
                    </span>
                  )}
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-rule p-3">
                <button
                  type="button"
                  onClick={() => listen(selected)}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg border-2 border-indigo text-[16px] font-bold text-indigo hover:bg-indigo-soft"
                >
                  <Icon name="speaker" className="h-5 w-5" />
                  सुनें · Listen
                </button>
                {selected.status !== "fixed" ? (
                  <button
                    type="button"
                    onClick={() => meToo(selected)}
                    className="flex h-12 items-center justify-center gap-2 rounded-lg bg-turmeric text-[16px] font-bold text-indigo hover:brightness-105"
                  >
                    <Icon name="hand" className="h-5 w-5" />
                    मेरे साथ भी · Me too
                  </button>
                ) : (
                  <p className="flex items-center justify-center gap-1.5 rounded-lg bg-leaf-soft text-[15px] font-bold text-leaf">
                    <Icon name="check" className="h-5 w-5" /> Residents confirmed
                  </p>
                )}
              </div>
              {selected.escalationPost && (
                <p className="border-t border-rule bg-turmeric-soft px-4 py-3 text-[14px] text-turmeric-ink">
                  <b>Escalated.</b> Public post drafted for @AwaazIndia: “{selected.escalationPost}”
                </p>
              )}
            </section>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-rule p-4 text-ink-soft">
              <Icon name="pin" className="h-6 w-6 shrink-0 text-oxide" />
              <p className="text-[15px]">
                <b className="font-semibold text-ink">किसी गोले को दबाइए</b> to hear the problem, see how many people it affects, and add your “Me too”.
              </p>
            </div>
          )}

          <h2 className="mt-6 text-[16px] font-extrabold text-oxide">
            सभी समस्याएँ <span className="font-semibold text-ink-faint">· {visible.length > 100 ? `Top 100 of ${visible.length}` : visible.length} shown, most urgent first</span>
          </h2>
          <ul className="mt-2 divide-y divide-rule border-y border-rule">
            {visible.slice(0, 100).map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  aria-pressed={selected?.id === i.id}
                  className={`flex w-full items-center gap-3 px-1 py-3 text-left transition-colors hover:bg-paper ${selected?.id === i.id ? "bg-paper" : ""}`}
                  onClick={() => choose(i)}
                >
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: STATUS[i.status].color }} title={STATUS[i.status].label} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[16px] font-semibold">
                      <CategoryIcon category={i.category} className="h-4 w-4 shrink-0 text-oxide" />
                      <span className="truncate">{i.summary}</span>
                    </span>
                    <span className="block text-[14px] text-ink-soft">
                      {i.locationText} · {CATEGORIES[i.category].label}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="display-num block text-[24px] leading-none">{i.peopleAffected}</span>
                    <span className="text-[11px] font-semibold text-ink-faint">people</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
