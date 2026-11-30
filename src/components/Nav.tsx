"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const LINKS: { href: string; label: string; local: string; icon: IconName }[] = [
  { href: "/", label: "Report", local: "बोलें", icon: "mic" },
  { href: "/map", label: "Map", local: "नक्शा", icon: "map" },
  { href: "/officer", label: "Officer", local: "अधिकारी", icon: "office" },
  { href: "/leaderboard", label: "Leaders", local: "जवाबदेही", icon: "trophy" },
];

/** A small kolam mark: three dots and the loop around them. */
function Mark() {
  return (
    <svg viewBox="0 0 40 24" className="h-6 w-10" aria-hidden>
      <path d="M8 6 A6.3 6 0 0 0 8 18 C15 18 13 6 20 6 C27 6 25 18 32 18 A6.3 6 0 0 0 32 6 C25 6 27 18 20 18 C13 18 15 6 8 6" fill="none" stroke="var(--color-turmeric)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="8" cy="12" r="2" fill="var(--color-rice)" />
      <circle cx="20" cy="12" r="2" fill="var(--color-rice)" />
      <circle cx="32" cy="12" r="2" fill="var(--color-rice)" />
    </svg>
  );
}

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-[1000] bg-oxide text-rice">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Awaaz home">
          <Mark />
          <span className="text-[22px] font-extrabold leading-none tracking-tight">
            आवाज़ <span className="font-bold opacity-90">Awaaz</span>
          </span>
        </Link>
        <nav aria-label="Main" className="flex gap-0.5">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center rounded-md px-2.5 py-1 leading-none transition-colors sm:flex-row sm:gap-1.5 sm:py-2 ${
                  active ? "bg-rice text-oxide" : "text-rice/85 hover:bg-oxide-deep hover:text-rice"
                }`}
              >
                <Icon name={l.icon} className="hidden h-4 w-4 sm:block" />
                <span className="text-[14px] font-bold">{l.local}</span>
                <span className="text-[11px] font-medium opacity-80 sm:text-[13px]">{l.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
