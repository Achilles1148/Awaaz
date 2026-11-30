import type { ScoreItem } from "@/lib/types";

/** The reliability score as the sum it is: each part a segment of one 100-point line. */
export default function ScoreCard({ score, breakdown }: { score: number; breakdown: ScoreItem[] }) {
  const tone = score >= 75 ? "text-ink" : score >= 50 ? "text-turmeric-ink" : "text-kumkum";
  const gained = breakdown.filter((b) => b.points > 0);
  return (
    <section className="border-t border-rule pt-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[15px] font-bold text-ink">
          भरोसा स्कोर <span className="font-medium text-ink-soft">· Reliability</span>
        </h3>
        <p className={`display-num text-[34px] leading-none ${tone}`}>
          {score}
          <span className="text-[15px] font-semibold text-ink-faint">/100</span>
        </p>
      </div>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-lime-sunk" aria-hidden>
        {gained.map((b, i) => (
          <span key={b.label} className={i % 2 ? "bg-oxide-soft" : "bg-oxide"} style={{ width: `${b.points}%` }} />
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-[14px]">
        {breakdown.map((b) => (
          <li key={b.label} className="flex justify-between gap-3">
            <span className="text-ink-soft">{b.label}</span>
            <span className={`tnum font-semibold ${b.points < 0 ? "text-kumkum" : b.points === 0 ? "text-ink-faint" : "text-ink"}`}>
              {b.points > 0 ? "+" : ""}
              {b.points}
              {b.max > 0 && <span className="font-normal text-ink-faint"> / {b.max}</span>}
            </span>
          </li>
        ))}
      </ul>
      {score < 50 && (
        <p className="mt-3 rounded-md bg-turmeric-soft px-3 py-2 text-[13px] text-turmeric-ink">
          Your complaint is saved. A low score never blocks it; adding your location makes it stronger.
        </p>
      )}
    </section>
  );
}
