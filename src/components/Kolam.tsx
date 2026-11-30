"use client";

import { useEffect, useRef, useState } from "react";
import type { IssueStatus } from "@/lib/types";

/**
 * The journey kolam: five dots (Speak, Check, Registered, Department, Fixed) and one
 * unbroken line woven around them. The outward pass draws as the complaint moves;
 * the return pass only draws when the citizen confirms the fix, closing the loop.
 */

const STEPS = 5;

/** Where an existing issue sits on the journey: 2 registered, 3 with the department, 4 officer says fixed. */
export function stepForStatus(status: IssueStatus): number {
  if (status === "fixed" || status === "resolved_pending") return 4;
  return 3;
}

function geometry(width: number, height: number) {
  const pad = height * 0.42;
  const s = (width - pad * 2) / (STEPS - 1);
  const cy = height / 2;
  const h = Math.min(height * 0.36, s * 0.42);
  const xs = Array.from({ length: STEPS }, (_, i) => pad + i * s);
  return { s, cy, h, xs };
}

/** One sine-like pass through the dots, starting above dot 0 (dir = -1) or below it (dir = 1). */
function pass(xs: number[], cy: number, h: number, s: number, dir: 1 | -1, upTo: number): string {
  const y = (i: number) => cy + dir * (i % 2 === 0 ? -h : h);
  let d = `M${xs[0]} ${y(0)}`;
  for (let i = 1; i <= upTo; i++) {
    d += ` C${xs[i - 1] + s * 0.38} ${y(i - 1)} ${xs[i] - s * 0.38} ${y(i)} ${xs[i]} ${y(i)}`;
  }
  return d;
}

export function JourneyKolam({
  step,
  closed = false,
  width = 354,
  height = 60,
  onDark = false,
  labels,
  className = "",
  title,
}: {
  /** 0 to 4: the furthest dot the complaint has reached. */
  step: number;
  /** True once the citizen has confirmed the fix. */
  closed?: boolean;
  width?: number;
  height?: number;
  onDark?: boolean;
  labels?: { main: string; sub?: string }[];
  className?: string;
  title?: string;
}) {
  const { s, cy, h, xs } = geometry(width, height);
  const last = xs[STEPS - 1];
  const lineColor = onDark ? "var(--color-turmeric)" : "var(--color-oxide)";
  const ghostColor = onDark ? "var(--color-rice)" : "var(--color-ink-faint)";
  const dotOn = onDark ? "var(--color-rice)" : "var(--color-oxide)";
  const closeColor = onDark ? "var(--color-rice)" : "var(--color-leaf)";

  // Animate the outward pass when the step advances, and the return pass when the loop closes.
  const prev = useRef<{ step: number; closed: boolean } | null>(null);
  const [anim, setAnim] = useState<{ draw: boolean; close: boolean }>({ draw: true, close: false });
  useEffect(() => {
    const p = prev.current;
    setAnim({ draw: !p || step > p.step, close: !!p && closed && !p.closed });
    prev.current = { step, closed };
  }, [step, closed]);

  const outward = pass(xs, cy, h, s, 1, Math.max(0, step));
  const full = pass(xs, cy, h, s, 1, STEPS - 1);
  const ret = pass(xs, cy, h, s, -1, STEPS - 1);
  // Caps join the two passes around the first and last dots.
  const yEnd = (dir: 1 | -1) => cy + dir * ((STEPS - 1) % 2 === 0 ? -h : h);
  const startCap = `M${xs[0]} ${cy - h} A${h * 1.05} ${h} 0 0 0 ${xs[0]} ${cy + h}`;
  const endCap = `M${last} ${yEnd(1)} A${h * 1.05} ${h} 0 0 1 ${last} ${yEnd(-1)}`;
  const sw = Math.max(2, height / 22);

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={title} className="block overflow-visible">
        {/* the whole kolam, faint, so the path ahead is always visible */}
        <g fill="none" stroke={ghostColor} strokeOpacity={onDark ? 0.3 : 0.35} strokeWidth={sw * 0.6} strokeLinecap="round" strokeDasharray={`${sw * 0.6} ${sw * 2.6}`}>
          <path d={full} />
          <path d={ret} />
          <path d={startCap} />
          <path d={endCap} />
        </g>
        {/* outward pass: how far the complaint has travelled */}
        <g fill="none" stroke={closed ? closeColor : lineColor} strokeWidth={sw} strokeLinecap="round">
          <path d={startCap} pathLength={1} className={anim.draw ? "kolam-draw" : ""} />
          {step > 0 && <path d={outward} pathLength={1} className={anim.draw ? "kolam-draw" : ""} />}
        </g>
        {/* return pass: only when the citizen says it is fixed */}
        {closed && (
          <g fill="none" stroke={closeColor} strokeWidth={sw} strokeLinecap="round">
            <path d={endCap} pathLength={1} className={anim.close ? "kolam-close" : ""} />
            <path d={ret} pathLength={1} className={anim.close ? "kolam-close" : ""} />
          </g>
        )}
        {xs.map((x, i) => (
          <circle key={i} cx={x} cy={cy} r={Math.max(2.5, height / 13)} fill={i <= step || closed ? dotOn : ghostColor} fillOpacity={i <= step || closed ? 1 : 0.45} />
        ))}
        {!closed && step < STEPS && (
          <circle cx={xs[step]} cy={cy} r={Math.max(5, height / 7)} fill="none" stroke={lineColor} strokeWidth={sw * 0.8} />
        )}
      </svg>
      {labels && (
        <ol className="mt-1 grid grid-cols-5 text-center">
          {labels.map((l, i) => {
            const state = closed || i < step ? "done" : i === step ? "now" : "next";
            return (
              <li
                key={i}
                aria-current={state === "now" ? "step" : undefined}
                className={`leading-tight ${
                  onDark
                    ? state === "now"
                      ? "text-turmeric"
                      : state === "done"
                        ? "text-rice"
                        : "text-rice/85"
                    : state === "now"
                      ? "text-oxide"
                      : state === "done"
                        ? "text-ink"
                        : "text-ink-faint"
                }`}
              >
                <span className={`block text-[15px] ${state === "now" ? "font-bold" : "font-semibold"}`}>{l.main}</span>
                {l.sub && <span className="block text-[12px] font-medium">{l.sub}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** People affected, one dot each; the newest voice (yours) in turmeric. */
export function PeopleDots({ count, you = false, max = 30, className = "" }: { count: number; you?: boolean; max?: number; className?: string }) {
  const shown = Math.min(count, max);
  return (
    <span className={`inline-flex flex-wrap items-center gap-[5px] ${className}`} aria-hidden>
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className={`h-[9px] w-[9px] rounded-full ${you && i === shown - 1 ? "bg-turmeric ring-2 ring-turmeric/40" : "bg-oxide"}`} />
      ))}
      {count > max && <span className="tnum text-xs font-semibold text-ink-soft">+{count - max}</span>}
    </span>
  );
}
